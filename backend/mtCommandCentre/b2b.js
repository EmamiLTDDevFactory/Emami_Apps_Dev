/*
   Retailer PO (EDI / bot / manual staging) -> SAP sales order: the line rules of ZCL_MT_B2B_SO_ENGINE, in one place.

   The ABAP class in embedded-apps/mt-command-centre/sap/abap is the engine that runs in production (night job and the
   app's "Run now" both call it, so they can never disagree). This module is the same rule set in JavaScript: it drives
   the demo data until SAP is connected, documents the rules for review, and is unit-tested so the ABAP can be checked
   against it line by line. Source documents: "Sales Order Logic.txt" + ZB2B.docx (ZB2B_SALES_AUTO spec), with the
   corrections agreed on 2026-12-20 (see docs/design/B2B_SO_LOGIC.md).

   Per line, in this order (the first failing check decides the line):
     1 MAPPING   material blank (no ZSD_MT_RD_MASTER row)          -> not on the order, queue MAPPING
     2 EXCLUDED  ZXL1 exclusion (KOTG001 / KOTG502)                 -> on the order, rejected (M1)
     3 STATUS    MVKE-VMSTA sales status                            -> on the order, rejected (M2)
     4 MRP       (customer MRP check on) stock at the PO MRP?       -> none: rejected (M3), queue STOCK
                 stock at the PO MRP but no valid material / PO MRP record -> create ZMRP in A840 (PO + material)
                 check off: any batch in stock; the item carries the MRP of the first FEFO batch (VBAP-ZZMRP)
     5 FRESH     FEFO batches at that MRP, remaining shelf life at ARRIVAL >= ZMT_CUST-ZFRSHN
                 none fresh: rejected (M4), queue STOCK; less than ordered: kept, warning (SAP ATP confirms the rest later)
     6 PRICE     ZSLP (= ZP12) vs ZCMT (PO net value / qty, GST removed when the PO value includes it), per piece:
                 mode E (default) Emami price is final; Z ZSLP must equal ZCMT; T |ZSLP - ZCMT| <= tolerance per piece
                 within T: ZDO5 = (ZSLP - ZCMT) x qty when positive (ZDO5 is negative-only in ZEM053);
                 outside Z / T: rejected (12), queue PRICE; the remark names the side (PO above Emami = vendor cost
                 price mismatch in the PO line, PO below = Emami sales price mismatch in the SO line)
*/
const DAY = 86400000;

/** Rejection reasons (VBAP-ABGRU, CHAR 2). 12 = the user's "012"; M1-M4 are new TVAG entries to be created by SD. */
const REASONS = {
    PRICE: { code: '12', text: 'Price difference beyond tolerance' },
    EXCLUDED: { code: 'M1', text: 'Material excluded for the customer' },
    STATUS: { code: 'M2', text: 'Material blocked for sales' },
    MRP: { code: 'M3', text: 'MRP not available in stock' },
    FRESH: { code: 'M4', text: 'Fresh stock not available' },
};
const QUEUES = { MAPPING: 'Article not mapped', PRICE: 'Price exceptions', STOCK: 'MRP / stock exceptions', BLOCKED: 'Excluded or blocked' };
const PRICE_MODES = { E: 'Emami price is final', Z: 'Zero tolerance (prices must match)', T: 'Tolerance per piece' };
const DEFAULT_RULE = { mrpCheck: true, priceMode: 'E', tolPerPc: 0.3, poInclGst: false };
const GST_PCT = 18;

const r2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
const dayMs = (d) => Date.parse(`${String(d).slice(0, 10)}T00:00:00Z`);
const isoDay = (t) => new Date(t).toISOString().slice(0, 10);

/**
 * Remaining shelf life % on the day the goods reach the retailer DC:
 *   (expiry - arrival) / (expiry - manufacture) x 100,  arrival = today + transit days.
 * Replaces the formula in ZSD_MODERN_TRADE_ECOMM_BTCH_DT, which since 23-09-2026 passes expiry -> today to
 * HR_99S_INTERVAL_BETWEEN_DATES (negative for unexpired batches) and so lets every batch through.
 * Returns null when a date is missing (the batch is then not eligible: shelf life unknown).
 */
function remainingPct(mfgDate, expiryDate, arrival) {
    if (!mfgDate || !expiryDate) return null;
    const total = dayMs(expiryDate) - dayMs(mfgDate);
    if (!(total > 0)) return null;
    return Math.round(((dayMs(expiryDate) - dayMs(arrival)) / total) * 1000) / 10;
}

/** Customer rule: ZMT_B2B_RULE row valid today, else the default (MRP check on, Emami price final). */
function ruleFor(rules, soldTo, channel, today) {
    const hit = (rules || []).find((r) => r.soldTo === soldTo && (!r.channel || r.channel === channel) && (!r.validFrom || r.validFrom <= today) && (!r.validTo || r.validTo >= today));
    return hit ? { ...DEFAULT_RULE, ...hit, source: 'rule' } : { ...DEFAULT_RULE, source: 'default' };
}

/**
 * One PO line.
 * line: { poItem, material, qty (PC), mrp, netValue (PO line value), article, ean }
 * ctx:  { today, rule, cust: { freshness, transitDays }, excluded, salesStatus, batches: [{ batch, storageLocation, mrp,
 *         mfgDate, expiryDate, freeQty (PC) }], materialMrp (A926), poMrpRecord (A840 value or null), zslpPerPc }
 */
function evaluateLine(line, ctx) {
    const checks = [];
    const warnings = [];
    const out = { poItem: line.poItem, checks, warnings, outcome: 'ON_ORDER', reason: null, queue: null, createMrpRecord: false, fefo: [], freshQty: 0, price: null };
    const fail = (id, label, detail, reason, queue, onOrder = true) => {
        checks.push({ id, label, ok: false, detail });
        out.outcome = onOrder ? 'REJECTED' : 'NOT_ON_ORDER';
        out.reason = reason || null;
        out.queue = queue || null;
        return out;
    };
    const pass = (id, label, detail) => checks.push({ id, label, ok: true, detail });
    const qty = Number(line.qty) || 0;
    const rule = ctx.rule || DEFAULT_RULE;

    if (!line.material) return fail('MAPPING', 'Article mapped to an SAP material', `Article ${line.article || line.ean || '?'} has no row in the RD master (ZSD_MT_RD_MASTER)`, null, 'MAPPING', false);
    pass('MAPPING', 'Article mapped to an SAP material', line.material);
    if (!(qty > 0)) return fail('QTY', 'Quantity', 'Quantity is zero', null, 'MAPPING', false);

    if (ctx.excluded) return fail('EXCLUDED', 'Material not excluded for the customer', 'Exclusion ZXL1 is valid today', REASONS.EXCLUDED, 'BLOCKED');
    pass('EXCLUDED', 'Material not excluded for the customer', 'No ZXL1 exclusion');
    if (ctx.salesStatus) return fail('STATUS', 'Material open for sales', `Sales status: ${ctx.salesStatus}`, REASONS.STATUS, 'BLOCKED');
    pass('STATUS', 'Material open for sales', 'No sales status');

    // ---- MRP + freshness on the batches of the item plant
    const arrival = isoDay(dayMs(ctx.today) + (Number(ctx.cust?.transitDays) || 0) * DAY);
    const minFresh = Number(String(ctx.cust?.freshness ?? '').trim()) || 0; // ZFRSHN is CHAR 3 in ZMT_CUST
    const poMrp = r2(line.mrp);
    const withLife = (ctx.batches || []).map((b) => ({ ...b, remainingPct: remainingPct(b.mfgDate, b.expiryDate, arrival) }));
    let atMrp = withLife;
    if (rule.mrpCheck && poMrp > 0) {
        atMrp = withLife.filter((b) => r2(b.mrp) === poMrp);
        if (!atMrp.length) {
            const mrps = [...new Set(withLife.map((b) => r2(b.mrp)))].sort((a, b) => a - b);
            return fail('MRP', 'Stock at the PO MRP', `PO MRP ${poMrp}; stock in this plant has MRP ${mrps.join(', ') || 'none'}`, REASONS.MRP, 'STOCK');
        }
        const known = r2(ctx.materialMrp) === poMrp || r2(ctx.poMrpRecord) === poMrp;
        out.createMrpRecord = !known;
        pass('MRP', 'Stock at the PO MRP', known ? `MRP ${poMrp} valid in SAP` : `MRP ${poMrp} in stock; ZMRP record for this PO will be created (A840)`);
    } else pass('MRP', 'Stock at the PO MRP', rule.mrpCheck ? 'PO has no MRP - not checked' : 'MRP check is off for this customer');

    const fresh = atMrp.filter((b) => b.remainingPct !== null && b.remainingPct > 0 && b.remainingPct >= minFresh && b.freeQty > 0)
        .sort((a, b) => a.remainingPct - b.remainingPct || String(a.expiryDate).localeCompare(String(b.expiryDate)));
    out.fefo = fresh.map((b) => ({ batch: b.batch, storageLocation: b.storageLocation, mrp: r2(b.mrp), mfgDate: b.mfgDate, expiryDate: b.expiryDate, remainingPct: b.remainingPct, freeQty: b.freeQty }));
    out.freshQty = fresh.reduce((a, b) => a + b.freeQty, 0);
    if (!fresh.length) {
        out.createMrpRecord = false; // no ZMRP for a PO line that cannot be supplied
        const best = atMrp.filter((b) => b.remainingPct !== null).sort((a, b) => b.remainingPct - a.remainingPct)[0];
        return fail('FRESH', 'Fresh stock (shelf life at arrival)', `Needs ${minFresh}% shelf life on ${arrival}; best batch at this MRP has ${best ? `${best.remainingPct}%` : 'no shelf-life data'}`, REASONS.FRESH, 'STOCK');
    }
    if (out.freshQty < qty) warnings.push(`Only ${out.freshQty} of ${qty} PC are fresh enough today - SAP confirms the rest when stock arrives`);
    // ---- supply protection (S/4 aATP style): leave the protection of higher-priority customer groups untouched
    const sp = ctx.protect ? ctx.protect(Math.min(out.freshQty, qty)) : null;
    if (sp && sp.object) {
        const who = sp.holders.map((h) => `${h.name} ${h.qty}`).join(', ');
        out.protection = { mode: sp.mode, group: sp.group, held: sp.held, confirmable: sp.wouldConfirm, bucket: sp.bucket, holders: sp.holders };
        if (sp.held > 0 && sp.enforce) warnings.push(`Supply protection: ${sp.held} PC kept for ${who}; ${sp.wouldConfirm} PC can be confirmed now`);
        else if (sp.held > 0) warnings.push(`Supply protection (log only): would keep ${sp.held} PC for ${who}`);
    }
    // MRP the order item carries (VBAP-ZZMRP, batch determination picks only it): the PO MRP when it was checked,
    // otherwise the MRP of the first FEFO batch - never a PO MRP nobody checked against stock
    out.itemMrp = rule.mrpCheck && poMrp > 0 ? poMrp : r2(fresh[0].mrp);
    pass('FRESH', 'Fresh stock (shelf life at arrival)', `${out.freshQty} PC in ${fresh.length} batch${fresh.length > 1 ? 'es' : ''} with ${minFresh}%+ on ${arrival} (FEFO: ${fresh[0].batch} first)`);

    // ---- price (ZEM053: ZSLP step 970, ZCMT 971 manual, ZMDF 973, ZDO5 108 manual fixed amount, negative only)
    const zslp = r2(ctx.zslpPerPc);
    const value = Number(line.netValue) || 0;
    const zcmt = value > 0 ? r2((rule.poInclGst ? value / (1 + GST_PCT / 100) : value) / qty) : null;
    const diff = zcmt === null ? null : r2(zslp - zcmt);
    const tol = rule.priceMode === 'Z' ? 0 : r2(rule.tolPerPc);
    out.price = { mode: rule.priceMode, zslp, zcmt, diff, tol, zcmtAmount: zcmt === null ? null : r2(zcmt * qty), zmdfAmount: diff === null ? null : r2(diff * qty), zdo5Amount: 0 };
    if (rule.priceMode === 'E' || zcmt === null) {
        pass('PRICE', 'Price', zcmt === null ? 'PO has no price - Emami price used' : `Emami price ${zslp}/PC is final (PO ${zcmt}/PC)`);
    } else if (Math.abs(diff) <= tol + 0.0001) {
        if (diff > 0) out.price.zdo5Amount = r2(diff * qty);
        pass('PRICE', 'Price', diff === 0 ? `Emami ${zslp}/PC = PO ${zcmt}/PC` : diff > 0 ? `PO ${zcmt}/PC is ${diff} below Emami ${zslp}/PC - within ${tol}; ZDO5 ${out.price.zdo5Amount} applied` : `PO ${zcmt}/PC is above Emami ${zslp}/PC - within ${tol}; Emami price kept`);
    } else {
        // the two directions as SD names them (ZB2B.docx): PO above Emami = vendor cost price mismatch in the PO line;
        // PO below Emami = Emami sales price mismatch in the SO line
        const side = diff < 0 ? 'Vendor cost price mismatch in PO line (PO price above Emami price)' : 'Emami sales price mismatch in SO line (PO price below Emami price)';
        out.price.side = diff < 0 ? 'PO_ABOVE' : 'PO_BELOW';
        return fail('PRICE', 'Price', `${side}: Emami ${zslp}/PC vs PO ${zcmt}/PC, difference ${Math.abs(diff)}/PC is beyond ${rule.priceMode === 'Z' ? 'zero tolerance' : `the ${tol}/PC tolerance`}`, REASONS.PRICE, 'PRICE');
    }
    return out;
}

/** PO status as written back to ZB2B_PO_HEADER: S all lines on the order, O some rejected / left out, E no order. */
function headerStatus(results) {
    const on = results.filter((r) => r.outcome !== 'NOT_ON_ORDER');
    if (!on.length) return 'E';
    return results.every((r) => r.outcome === 'ON_ORDER') ? 'S' : 'O';
}

/**
 * Substitutes for a line rejected for MRP / freshness: same CRS first, then CRS codes authorised in ZSD_CRS_AUTH.
 * candidates: [{ material, text, crs, level ('SAME_CRS' | 'ALT_CRS'), batches: [...] }]; same MRP and fresh enough required.
 */
function substitutes(line, ctx, candidates) {
    const out = [];
    for (const c of candidates) {
        if (c.material === line.material) continue;
        const r = evaluateLine({ ...line, material: c.material }, { ...ctx, excluded: c.excluded, salesStatus: c.salesStatus, batches: c.batches, materialMrp: c.materialMrp, zslpPerPc: c.zslpPerPc ?? ctx.zslpPerPc, rule: { ...ctx.rule, priceMode: 'E' } });
        if (r.outcome !== 'ON_ORDER') continue;
        out.push({ material: c.material, text: c.text, crs: c.crs, level: c.level, freshQty: r.freshQty, enough: r.freshQty >= Number(line.qty), batch: r.fefo[0]?.batch || '', mrp: r.fefo[0]?.mrp ?? null, remainingPct: r.fefo[0]?.remainingPct ?? null });
    }
    return out.sort((a, b) => (a.level === b.level ? 0 : a.level === 'SAME_CRS' ? -1 : 1) || Number(b.enough) - Number(a.enough) || b.freshQty - a.freshQty);
}

/**
 * Results written by the ABAP engine (ZMT_B2B_RES-RESULT_JSON, B2B_RUN answers) in the shape of evaluateLine():
 * ABAP has no null, so an empty reason / queue and a price without a PO value (zcmtGiven blank) become null here.
 */
function normResult(r) {
    if (!r || typeof r !== 'object') return r || null;
    const out = { ...r, checks: r.checks || [], warnings: r.warnings || [], fefo: r.fefo || [], reason: r.reason && r.reason.code ? r.reason : null, queue: r.queue || null, createMrpRecord: !!r.createMrpRecord };
    if (r.price) {
        const given = r.price.zcmtGiven === undefined ? r.price.zcmt !== null : !!r.price.zcmtGiven;
        out.price = { ...r.price, zcmt: given ? r.price.zcmt : null, diff: given ? r.price.diff : null, zcmtAmount: given ? r.price.zcmtAmount : null, zmdfAmount: given ? r.price.zmdfAmount : null };
        delete out.price.zcmtGiven;
    }
    return out;
}

/** Validate a customer rule from the settings screen. */
function cleanRule(r) {
    const soldTo = String(r?.soldTo || '').trim();
    if (!/^\d{1,10}$/.test(soldTo)) throw Object.assign(new Error('Customer code must be digits.'), { status: 400 });
    const priceMode = String(r?.priceMode || 'E').toUpperCase();
    if (!PRICE_MODES[priceMode]) throw Object.assign(new Error('Price mode must be E, Z or T.'), { status: 400 });
    const tolPerPc = r2(r?.tolPerPc ?? 0);
    if (tolPerPc < 0 || tolPerPc > 50) throw Object.assign(new Error('Tolerance must be between 0 and 50 rupees per piece.'), { status: 400 });
    const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
    const fresh = Number(r?.freshness);
    const transit = Number(r?.transitDays);
    const channel = String(r?.channel || '').trim();
    if (channel && !/^\d{2}$/.test(channel)) throw Object.assign(new Error('Channel must be 2 digits.'), { status: 400 });
    return { soldTo, channel, mrpCheck: r?.mrpCheck !== false, priceMode, tolPerPc: priceMode === 'T' ? tolPerPc : 0, poInclGst: r?.poInclGst === true,
        validFrom: date(r?.validFrom), validTo: date(r?.validTo) || '9999-12-31',
        freshness: Number.isFinite(fresh) && fresh >= 0 && fresh <= 100 ? Math.round(fresh) : null, transitDays: Number.isFinite(transit) && transit >= 0 && transit <= 30 ? Math.round(transit) : null };
}

module.exports = { normResult, evaluateLine, headerStatus, substitutes, remainingPct, ruleFor, cleanRule, REASONS, QUEUES, PRICE_MODES, DEFAULT_RULE, GST_PCT };
