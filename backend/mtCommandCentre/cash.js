/*
   Cash application and deductions for Modern Trade (retailers pay many invoices in one transfer, net of TDS, scheme,
   shortage, damage and listing deductions, with a remittance advice that arrives separately).

   matchReceipt(receipt, openItems, others) -> candidate invoices + score + case type + band, explained:
     score   invoice reference 35 | payer identified 20 | amount 25 (exact) / 20 (within bank charges) / 15 (explained by
             advice deductions) / 8 (<5 %) | UTR / advice 15 (advice) / 5 (UTR only) | timing 5 (within 45 days of due)
     band    AUTO_ELIGIBLE  score >= 90, nothing critical / high, difference 0
             REVIEW         score >= 70, nothing critical
             INVESTIGATE    everything else
   Candidates: EXACT single invoice, ADVICE bundle, COMBINATION (subset of up to 14 open items of the payer summing to the
   amount, kept only when unique), FUZZY top 3 within 10 %. The app proposes; finance approves (four-eyes) and the FI
   posting reference is recorded - the app does not post in FI.
*/
const { toDate } = require('./po');

const BANK_CHARGE_TOLERANCE = 500;
const round2 = (x) => Math.round(x * 100) / 100;
const normName = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\b(PVT|PRIVATE|LTD|LIMITED|THE|AND)\b/g, ' ').replace(/\s+/g, ' ').trim();
const DAY = 86400000;

const CASES = {
    EXACT: { label: 'Exact match', sla: 24, severity: 'LOW' },
    ONE_TO_MANY: { label: 'One payment, several invoices (advice)', sla: 24, severity: 'LOW' },
    COMBINATION: { label: 'One payment, combination of invoices', sla: 24, severity: 'MEDIUM' },
    BANK_CHARGES: { label: 'Short by bank charges', sla: 24, severity: 'LOW' },
    PARTIAL: { label: 'Part payment', sla: 48, severity: 'MEDIUM' },
    OVERPAYMENT: { label: 'Over-payment', sla: 48, severity: 'MEDIUM' },
    TDS: { label: 'TDS deducted', sla: 48, severity: 'LOW' },
    SHORT_PAY_SCHEME: { label: 'Scheme / promotion deduction', sla: 72, severity: 'MEDIUM' },
    SHORT_PAY_SHORTAGE: { label: 'Shortage / damage deduction', sla: 72, severity: 'HIGH' },
    UNIDENTIFIED: { label: 'Unidentified payer or invoice', sla: 24, severity: 'HIGH' },
    DUPLICATE: { label: 'Possible duplicate receipt', sla: 4, severity: 'CRITICAL', hardBlock: true },
};
const CLAIM_REASONS = {
    SCHEME: { label: 'Scheme / promotion', evidence: ['Scheme circular', 'Retailer claim note', 'Sell-out / display proof'] },
    PRICE: { label: 'Rate difference', evidence: ['Price list in force', 'Retailer PO price', 'Invoice copy'] },
    SHORTAGE: { label: 'Quantity shortage (GRN)', evidence: ['GRN copy', 'POD / LR', 'ASN'] },
    DAMAGE: { label: 'Damage / expiry', evidence: ['Damage report with photos', 'GRN remarks', 'Batch / expiry'] },
    TRADE_TERMS: { label: 'Listing / display / trade terms', evidence: ['Agreement clause', 'Retailer debit note'] },
    FILL_RATE_PENALTY: { label: 'Fill-rate / OTIF penalty', evidence: ['Retailer debit note', 'PO, delivery and GRN dates', 'Penalty clause in the agreement'] },
    QC_REJECT: { label: 'QC reject at the DC', evidence: ['QC reject note', 'Batch and expiry details', 'Photos'] },
    OTHER: { label: 'Other', evidence: ['Retailer debit note'] },
};

function subsetSum(items, target, maxHits = 2) {
    const n = items.length;
    const hits = [];
    const cents = items.map((i) => Math.round(i.amount * 100));
    const goal = Math.round(target * 100);
    const walk = (k, sum, pick) => {
        if (hits.length >= maxHits) return;
        if (sum === goal && pick.length >= 2) { hits.push([...pick]); return; }
        if (k >= n || sum > goal) return;
        pick.push(k); walk(k + 1, sum + cents[k], pick); pick.pop();
        walk(k + 1, sum, pick);
    };
    walk(0, 0, []);
    return hits.map((h) => h.map((k) => items[k]));
}

/**
 * receipt: { id, amount, valueDate, remitter, narrative, utr, bankTxnId, account, advice?: { invoices:[], deductions:[{code, amount}] } }
 * openItems: [{ billingDoc, reference, customer, customerName, amount, dueDate, documentDate }]
 * others: earlier receipts (duplicate / instalment checks); aliases: { normalisedName: customer }
 */
function matchReceipt(receipt, openItems, { others = [], aliases = {} } = {}) {
    const flags = [];
    const amount = round2(Number(receipt.amount) || 0);
    const text = `${receipt.narrative || ''} ${receipt.remitter || ''}`.toUpperCase();
    if (others.some((o) => o.id !== receipt.id && ((receipt.bankTxnId && o.bankTxnId === receipt.bankTxnId && o.account === receipt.account) || (receipt.utr && o.utr === receipt.utr)))) {
        flags.push({ code: 'DUPLICATE', severity: 'CRITICAL', text: 'Same bank transaction / UTR as an earlier receipt' });
    }
    // payer
    let payer = null; let payerHow = '';
    const nm = normName(receipt.remitter);
    for (const [alias, cust] of Object.entries(aliases)) if (alias && nm.includes(alias)) { payer = cust; payerHow = 'alias'; break; }
    const adviceInv = (receipt.advice?.invoices || []).map(String);
    if (!payer && adviceInv.length) { const oi = openItems.find((o) => o.billingDoc === adviceInv[0] || o.reference === adviceInv[0]); if (oi) { payer = oi.customer; payerHow = 'advice'; } }
    const refsInText = openItems.filter((o) => o.billingDoc && text.includes(String(o.billingDoc)));
    if (!payer && refsInText.length) { payer = refsInText[0].customer; payerHow = 'narrative'; }
    if (!payer) for (const o of openItems) { const n = normName(o.customerName); if (n && nm && (nm.includes(n) || n.includes(nm))) { payer = o.customer; payerHow = 'name'; break; } }
    const pool = payer ? openItems.filter((o) => o.customer === payer) : openItems;
    // candidates
    const cands = [];
    const exact = pool.filter((o) => Math.abs(o.amount - amount) < 0.01);
    if (exact.length === 1) cands.push({ kind: 'EXACT', items: exact });
    if (adviceInv.length) {
        const items = adviceInv.map((no) => pool.find((o) => o.billingDoc === no || o.reference === no)).filter(Boolean);
        if (items.length) cands.push({ kind: 'ADVICE', items });
    }
    if (payer && !exact.length && pool.length <= 14 && pool.length >= 2) {
        const hits = subsetSum(pool, amount);
        if (hits.length === 1) cands.push({ kind: 'COMBINATION', items: hits[0] });
        else if (hits.length > 1) flags.push({ code: 'AMBIGUOUS_COMBINATION', severity: 'MEDIUM', text: 'More than one set of invoices adds up to the amount' });
    }
    if (!cands.length) {
        pool.filter((o) => Math.abs(o.amount - amount) / Math.max(1, o.amount) <= 0.1).sort((a, b) => Math.abs(a.amount - amount) - Math.abs(b.amount - amount)).slice(0, 3)
            .forEach((o) => cands.push({ kind: 'FUZZY', items: [o] }));
    }
    const deductions = receipt.advice?.deductions || [];
    const dedTotal = round2(deductions.reduce((a, d) => a + (Number(d.amount) || 0), 0));
    const scored = cands.map((c) => {
        const invTotal = round2(c.items.reduce((a, o) => a + o.amount, 0));
        const diff = round2(invTotal - amount);
        const allRef = c.items.every((o) => text.includes(String(o.billingDoc)) || adviceInv.includes(String(o.billingDoc)) || adviceInv.includes(String(o.reference)));
        const amt = Math.abs(diff) < 0.01 ? 25 : Math.abs(diff) <= BANK_CHARGE_TOLERANCE && diff > 0 ? 20 : dedTotal && Math.abs(diff - dedTotal) < 1 ? 15 : Math.abs(diff) / Math.max(1, invTotal) < 0.05 ? 8 : 0;
        const timing = c.items.every((o) => !o.dueDate || Math.abs(Date.parse(receipt.valueDate || Date.now()) - Date.parse(o.dueDate)) <= 45 * DAY) ? 5 : 0;
        const parts = { invoiceRef: allRef ? 35 : 0, payer: payer ? 20 : 0, amount: amt, utrAdvice: receipt.advice ? 15 : receipt.utr ? 5 : 0, timing };
        return { ...c, invTotal, diff, parts, score: Object.values(parts).reduce((a, b) => a + b, 0) };
    }).sort((a, b) => b.score - a.score);
    const best = scored[0] || null;
    if (!payer) flags.push({ code: 'UNIDENTIFIED', severity: 'HIGH', text: 'Payer could not be identified' });
    // case type
    let caseType;
    const dedCodes = deductions.map((d) => String(d.code || '').toUpperCase());
    if (flags.some((f) => f.code === 'DUPLICATE')) caseType = 'DUPLICATE';
    else if (!payer || !best) caseType = 'UNIDENTIFIED';
    else if (dedCodes.includes('SHORTAGE') || dedCodes.includes('DAMAGE')) caseType = 'SHORT_PAY_SHORTAGE';
    else if (dedCodes.includes('SCHEME')) caseType = 'SHORT_PAY_SCHEME';
    else if (dedCodes.includes('TDS')) caseType = 'TDS';
    else if (best.diff < -0.009) caseType = 'OVERPAYMENT';
    else if (best.diff > 0.009 && best.diff <= BANK_CHARGE_TOLERANCE) caseType = 'BANK_CHARGES';
    else if (best.diff > 0.009) caseType = 'PARTIAL';
    else if (best.kind === 'COMBINATION') caseType = 'COMBINATION';
    else if (best.items.length > 1) caseType = 'ONE_TO_MANY';
    else caseType = 'EXACT';
    const score = best?.score || 0;
    const critical = flags.some((f) => f.severity === 'CRITICAL');
    const high = flags.some((f) => f.severity === 'HIGH');
    const band = score >= 90 && !critical && !high && best && Math.abs(best.diff) < 0.01 ? 'AUTO_ELIGIBLE' : score >= 70 && !critical ? 'REVIEW' : 'INVESTIGATE';
    return {
        payer, payerHow, caseType, caseLabel: CASES[caseType].label, severity: CASES[caseType].severity, slaHours: CASES[caseType].sla, hardBlock: !!CASES[caseType].hardBlock,
        band, score, flags,
        best: best && { kind: best.kind, invoices: best.items.map((o) => o.billingDoc), invoiceTotal: best.invTotal, difference: best.diff, parts: best.parts },
        alternatives: scored.slice(1, 4).map((c) => ({ kind: c.kind, invoices: c.items.map((o) => o.billingDoc), invoiceTotal: c.invTotal, difference: c.diff, score: c.score })),
        exposure: caseType === 'UNIDENTIFIED' || caseType === 'DUPLICATE' ? amount : Math.abs(best?.diff || 0),
    };
}

class BadInput extends Error { constructor(m) { super(m); this.status = 400; } }
const str = (v, n) => String(v ?? '').trim().slice(0, n);

/** Rows of an uploaded bank statement (already parsed to JSON in the browser) -> receipts. */
function parseReceipts(rows) {
    if (!Array.isArray(rows) || !rows.length) throw new BadInput('No rows in the statement.');
    if (rows.length > 2000) throw new BadInput('At most 2,000 rows per upload.');
    return rows.map((r, i) => {
        const amount = Number(String(r.amount ?? r.Amount ?? r.Credit ?? '').replace(/[, ]/g, ''));
        if (!Number.isFinite(amount) || amount <= 0 || amount > 1e11) throw new BadInput(`Row ${i + 1}: amount must be a positive number`);
        const rawDate = r.valueDate ?? r['Value Date'] ?? r['Value Dt'] ?? r['Txn Date'] ?? r.Date;
        const vd = toDate(rawDate);
        if (rawDate && !vd) throw new BadInput(`Row ${i + 1}: value date not understood (${str(rawDate, 20)})`);
        const advInv = str(r.adviceInvoices ?? r['Advice Invoices'], 600).split(/[,;\s]+/).filter((x) => /^\d{6,10}$/.test(x)).slice(0, 50);
        const deductions = [];
        for (const k of ['TDS', 'SCHEME', 'SHORTAGE', 'DAMAGE', 'LISTING']) {
            const v = Number(String(r[`deduction${k}`] ?? r[k] ?? '').replace(/[, ]/g, ''));
            if (Number.isFinite(v) && v > 0) deductions.push({ code: k, amount: round2(v) });
        }
        return {
            amount: round2(amount), valueDate: vd || new Date().toISOString().slice(0, 10), remitter: str(r.remitter ?? r.Remitter ?? r.Party, 120),
            narrative: str(r.narrative ?? r.Narration ?? r.Description, 300), utr: str(r.utr ?? r.UTR, 30).toUpperCase(), bankTxnId: str(r.bankTxnId ?? r['Txn Id'], 40),
            account: str(r.account ?? r.Account, 20), advice: advInv.length || deductions.length ? { invoices: advInv, deductions } : null,
        };
    });
}

function validateClaim(c, openItems) {
    const reason = String(c?.reason || '');
    if (!CLAIM_REASONS[reason]) throw new BadInput('Choose a claim reason.');
    const amount = round2(Number(c.amount));
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1e9) throw new BadInput('Claim amount must be above 0.');
    const customer = str(c.customer, 10);
    if (!/^[0-9A-Z]{1,10}$/i.test(customer)) throw new BadInput('Customer number.');
    const customerRef = str(c.customerRef, 40);
    if (customerRef.length < 3) throw new BadInput('Give the retailer debit note / claim reference.');
    const invoices = (Array.isArray(c.invoices) ? c.invoices : []).map(String).filter((x) => /^\d{1,10}$/.test(x)).slice(0, 50);
    const flags = [];
    const invOpen = invoices.map((no) => openItems.find((o) => o.billingDoc === no));
    if (invoices.length && invOpen.some((x) => !x)) flags.push('REF_NOT_OPEN');
    if (amount >= 500000) flags.push('HIGH_VALUE');
    const invTotal = invOpen.filter(Boolean).reduce((a, o) => a + o.amount, 0);
    if (invoices.length && invTotal && amount > invTotal) flags.push('EXCEEDS_INVOICE');
    return { reason, reasonLabel: CLAIM_REASONS[reason].label, amount, customer, customerRef, invoices, note: str(c.note, 500), customerPo: str(c.customerPo, 35), flags,
        evidence: CLAIM_REASONS[reason].evidence.map((e) => ({ name: e, provided: false })) };
}

module.exports = { matchReceipt, parseReceipts, validateClaim, CASES, CLAIM_REASONS, normName, BadInput, BANK_CHARGE_TOLERANCE };
