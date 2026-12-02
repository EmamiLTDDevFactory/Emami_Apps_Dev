/*
   Daily Variance check mail - pure logic (no SAP, no DB): which process-order receipts cross the threshold, what drives each one
   (the ZMM_COST breakup: consumed components against their MBEW price), and the mail (subject + HTML, every text escaped).

   Same rules as the Costing Cockpit's Variance check (embedded-apps/bom-cost-explorer/src/lib/povar/view.ts):
     PoVarSet DiffPct / CkDiffPct = (standard - actual) / standard x 100   -> NEGATIVE = costlier than standard
     VarVal / CkVarVal            = actual - standard (INR)                -> POSITIVE = costlier
     a row counts against a standard only when SAP valued it (standard and actual per piece both non-zero)
     Std / pc          = CkPc: the latest RELEASED cost estimate (CK13N, status FR); SAP's fallback to an unreleased estimate is not used
     Current standard  = StdPc: the CMAP, MBEW STPRS when price control S, VERPR when V
   The component breakup is listed on material code.
   Money in exact decimals through costWatchCore's Dec (scaled BigInt).
*/
const { Dec, toBig } = require('./costWatchCore');

const ZERO = 0n;
const tx = (v) => String(v ?? '').trim();
const strip = (v) => tx(v).replace(/^0+(?=\d)/, '');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const B = (v) => { try { return toBig(tx(v) || '0'); } catch { return 0n; } };
const nz = (v) => B(v) !== 0n;

const CAT = { R: 'Raw material', P: 'Packing material', F: 'Perfume', W: 'WIP / bulk', O: 'Other' };
const DIR_TEXT = { both: 'either way', costlier: 'costlier than standard', cheaper: 'cheaper than standard' };
const BASIS_TEXT = { mbew: 'current standard (CMAP)', ck: 'Std / pc (latest released costing)', either: 'Std / pc (latest released costing) or current standard (CMAP)' };

/* ---------- OData ---------- */
const str = (v) => `'${String(v).replace(/'/g, "''")}'`;
const odataDate = (d) => `datetime'${d}T00:00:00'`;
function ordersFilter(plants, day, dateType = 'C') {
    const p = [...new Set((plants || []).map((x) => tx(x).toUpperCase()).filter((x) => /^[A-Z0-9]{4}$/.test(x)))];
    if (!p.length) throw new Error('No plant.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error('Bad date.');
    const plantPart = p.length === 1 ? `Werks eq ${str(p[0])}` : `(${p.map((x) => `Werks eq ${str(x)}`).join(' or ')})`;
    return `${plantPart} and DateFrom eq ${odataDate(day)} and DateTo eq ${odataDate(day)} and DateType eq ${str(dateType === 'P' ? 'P' : 'C')}`;
}
function breakupFilter(aufnr) {
    const a = strip(aufnr);
    if (!/^\d{1,12}$/.test(a)) throw new Error('Bad process order.');
    return `Aufnr eq ${str(a)} and Grain eq 'C'`;
}

/* ---------- flags (mirror of the app) ---------- */
const hasStd = (r) => nz(r.StdPc) && nz(r.ActPc);
const ckReleased = (r) => { const s = tx(r.CkStatus).toUpperCase(); return !s || s === 'FR'; };
const hasCk = (r) => nz(r.CkPc) && nz(r.ActPc) && ckReleased(r);
const pctBig = (pct) => toBig(String(pct));
function over(diff, pct, dir) {
    if (Dec.abs(diff) < pctBig(pct)) return false;
    return dir === 'both' || (dir === 'costlier' ? diff < 0n : diff > 0n);
}
function crosses(r, pct, dir = 'both', basis = 'either') {
    const m = basis !== 'ck' && hasStd(r) && over(B(r.DiffPct), pct, dir);
    const c = basis !== 'mbew' && hasCk(r) && over(B(r.CkDiffPct), pct, dir);
    return m || c;
}
/** receipts (Grain O) over the threshold, biggest absolute variance (MBEW or CK13N, the larger) first */
function flaggedReceipts(rows, rule) {
    const receipts = rows.filter((r) => tx(r.Grain) === 'O');
    const flagged = receipts.filter((r) => crosses(r, rule.threshold, rule.direction, rule.basis));
    const size = (r) => { const a = Dec.abs(B(r.VarVal)), b = Dec.abs(B(r.CkVarVal)); return a > b ? a : b; };
    flagged.sort((a, b) => (size(b) > size(a) ? 1 : size(b) < size(a) ? -1 : strip(a.Aufnr).localeCompare(strip(b.Aufnr))));
    return { receipts, flagged, messages: rows.filter((r) => tx(r.Grain) === 'M').map((r) => tx(r.Msg)).filter(Boolean) };
}

/* ---------- formatting ---------- */
/** Dec.str truncates; this rounds half away from zero to dp decimals first (12-decimal scaled BigInt) */
const fix = (big, dp) => { const h = 5n * 10n ** BigInt(12 - dp - 1); return Dec.str(big < 0n ? big - h : big + h, dp); };
const inr = (big, dp = 2) => {
    const s = fix(big, dp);
    const neg = s.startsWith('-'); const [i, f] = (neg ? s.slice(1) : s).split('.');
    const last3 = i.slice(-3), rest = i.slice(0, -3);
    const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3;
    return `${neg ? '-' : ''}${grouped}${f ? `.${f}` : ''}`;
};
const qty = (v, dp = 3) => inr(B(v), dp).replace(/\.?0+$/, '') || '0';
/** "7.3% costlier" / "2.1% cheaper" from a ZMM_PCOST Diff % (negative = costlier) */
function diffWords(diffPct) {
    const d = B(diffPct);
    if (d === 0n) return 'at standard';
    return `${fix(Dec.abs(d), 1)}% ${d < 0n ? 'costlier' : 'cheaper'}`;
}
const day = (v) => {
    const s = tx(v);
    const m = /\/Date\((-?\d+)/.exec(s);
    if (m) return new Date(Number(m[1])).toISOString().slice(0, 10);
    return s.slice(0, 10);
};

/* ---------- what drives one order ---------- */
/** the order's components (Grain C) against their MBEW price, biggest absolute variance first */
function analyseBreakup(rows) {
    const comps = rows.filter((r) => tx(r.Grain) === 'C');
    const valued = comps.filter(hasStd);
    const sum = valued.reduce((t, r) => t + B(r.VarVal), ZERO);
    const sorted = [...valued].sort((a, b) => { const x = Dec.abs(B(b.VarVal)), y = Dec.abs(B(a.VarVal)); return x > y ? 1 : x < y ? -1 : 0; });
    const header = rows.find((r) => tx(r.Grain) === 'H') || null;
    return { comps: sorted, noStd: comps.filter((r) => !hasStd(r)), compVar: sum, header, wip: rows.filter((r) => tx(r.Grain) === 'W') };
}

/** plain sentences for the reader: how far off the order is, its cost split, and which components explain it */
function explain(o, b) {
    const lines = [];
    const q = `${qty(o.Menge)} ${tx(o.Meins)}`.trim();
    if (hasCk(o)) lines.push(`Actual cost Rs ${inr(B(o.ActPc), 4)} per piece against the Std / pc (latest released costing) Rs ${inr(B(o.CkPc), 4)}: ${diffWords(o.CkDiffPct)} (${B(o.CkVarVal) >= 0n ? '+' : ''}Rs ${inr(B(o.CkVarVal))} on ${q}).`);
    else lines.push(tx(o.CkPc) && !ckReleased(o) ? `The finished good has no released cost estimate (newest estimate status ${tx(o.CkStatus)}), so there is no Std / pc.` : 'SAP has no released cost estimate for this finished good in the plant, so there is no Std / pc.');
    if (hasStd(o)) lines.push(`Against the current standard (CMAP, ${tx(o.Vprsv) === 'V' ? 'moving average price' : 'standard price'}) Rs ${inr(B(o.StdPc), 4)} per piece: ${diffWords(o.DiffPct)} (${B(o.VarVal) >= 0n ? '+' : ''}Rs ${inr(B(o.VarVal))}).`);
    else lines.push('SAP has no current standard (CMAP) for this finished good in the plant.');
    const total = B(o.Total);
    if (total !== 0n) {
        const parts = [['RM', o.Rm], ['PM', o.Pm], ['Perfume', o.Perf], ['Other', o.Oth], ['Conversion', o.Conv]]
            .map(([k, v]) => [k, B(v)]).filter(([, v]) => v !== 0n)
            .map(([k, v]) => `${k} ${fix(Dec.div(v * 100n, total), 0)}%`);
        if (parts.length) lines.push(`Actual cost Rs ${inr(total)} is made of ${parts.join(', ')}.`);
    }
    if (!b) return lines;
    if (b.error) { lines.push(`The component breakup (ZMM_COST) could not be read: ${b.error}`); return lines; }
    const up = b.comps.filter((r) => B(r.VarVal) > 0n).slice(0, 3);
    const down = b.comps.filter((r) => B(r.VarVal) < 0n).slice(0, 2);
    const desc = (r) => `${strip(r.Matnr)} ${tx(r.Maktx)} (${CAT[tx(r.Cat)] || tx(r.Cat) || 'component'}): ${qty(r.Menge)} ${tx(r.Meins)} at Rs ${inr(B(r.ActPc), 4)} against its current standard Rs ${inr(B(r.StdPc), 4)}, ${diffWords(r.DiffPct)} = ${B(r.VarVal) >= 0n ? '+' : ''}Rs ${inr(B(r.VarVal))}`;
    if (up.length) lines.push(`Main reasons (components consumed above their current standard rate): ${up.map(desc).join('; ')}.`);
    if (down.length) lines.push(`Partly offset by: ${down.map(desc).join('; ')}.`);
    if (!up.length && !down.length) lines.push('The consumed components are at their standard rates; the difference comes from the finished good\'s own standard (price update, quantity or conversion).');
    if (b.comps.length) lines.push(`All components together are ${b.compVar >= 0n ? '+' : ''}Rs ${inr(b.compVar)} against their current standard (CMAP) rates.`);
    if (b.noStd.length) lines.push(`${b.noStd.length} component(s) have no current standard (CMAP) rate and could not be compared: ${b.noStd.slice(0, 5).map((r) => strip(r.Matnr)).join(', ')}${b.noStd.length > 5 ? ' ...' : ''}.`);
    return lines;
}

/* ---------- mail ---------- */
const TD = 'border:1px solid #d0d7e2;padding:4px 7px;font:12px Arial,sans-serif;vertical-align:top';
const TH = `${TD};background:#eef2f8;font-weight:bold;text-align:left`;
const R = ';text-align:right;white-space:nowrap';
const table = (head, rows, right = []) => `<table style="border-collapse:collapse;margin:4px 0 10px">`
    + `<tr>${head.map((h, i) => `<th style="${TH}${right.includes(i) ? R : ''}">${esc(h)}</th>`).join('')}</tr>`
    + rows.map((r) => `<tr>${r.map((c, i) => `<td style="${TD}${right.includes(i) ? R : ''}">${c}</td>`).join('')}</tr>`).join('') + '</table>';
const tone = (diffPct) => (B(diffPct) < 0n ? 'color:#b42318' : B(diffPct) > 0n ? 'color:#067647' : '');

function subject(rule, dayIso, n) {
    return `Variance check ${dayIso.split('-').reverse().join('.')} - ${n ? `${n} process order receipt(s) over ${rule.threshold}%` : `no process order over ${rule.threshold}%`} (${(rule.plants || []).join(', ')})`;
}

/**
 * @param rule   { name, plants[], threshold, direction, basis }
 * @param data   { day, system, receipts[], flagged[], messages[], breakups: Map<aufnr, analyseBreakup()|{error}>, limited: number }
 */
function mailHtml(rule, data) {
    const d = data.day.split('-').reverse().join('.');
    const f = data.flagged;
    const intro = `<p style="font:13px Arial,sans-serif">Dear all,</p>`
        + `<p style="font:13px Arial,sans-serif">Process order cost check of <b>${esc(d)}</b> (ZMM_PCOST, receipts created / changed on that day) for plant(s) <b>${esc((rule.plants || []).join(', '))}</b>: `
        + `${data.receipts.length} receipt(s) checked, <b>${f.length}</b> more than <b>${esc(rule.threshold)}%</b> ${esc(DIR_TEXT[rule.direction] || DIR_TEXT.both)} against the ${esc(BASIS_TEXT[rule.basis] || BASIS_TEXT.either)}.</p>`;
    if (!f.length) {
        return `<div>${intro}<p style="font:13px Arial,sans-serif">No process order crossed the threshold. Nothing to review today.</p>${data.messages.length ? `<p style="font:12px Arial,sans-serif;color:#667085">SAP notes: ${esc(data.messages.slice(0, 5).join(' | '))}</p>` : ''}${footer(rule, data)}</div>`;
    }
    const sum = f.reduce((t, r) => t + (hasStd(r) ? B(r.VarVal) : 0n), 0n);
    const sumCk = f.reduce((t, r) => t + (hasCk(r) ? B(r.CkVarVal) : 0n), 0n);
    const summary = `<p style="font:bold 14px Arial,sans-serif;margin:16px 0 4px">Summary</p>`
        + `<p style="font:12px Arial,sans-serif;margin:0 0 6px;color:#475467">Std / pc = latest released cost estimate (CK13N); current standard = CMAP (MBEW standard price for price control S, moving average price for V). Diff % = (standard - actual) / standard, as ZMM_PCOST: <span style="color:#b42318">red = costlier</span>, <span style="color:#067647">green = cheaper</span> than standard. Variance in Rs = actual - standard.</p>`
        + table(['#', 'Process order', 'Plant', 'Finished good', 'Qty', 'Actual / pc', 'Std / pc (released costing)', 'Diff %', 'Variance Rs', 'Current std / pc (CMAP)', 'Diff %', 'Variance Rs'],
            f.map((r, i) => [String(i + 1), `<b>${esc(strip(r.Aufnr))}</b>`, esc(r.Werks), `${esc(strip(r.Matnr))}<br><span style="color:#667085">${esc(r.Maktx)}</span>`, `${esc(qty(r.Menge))} ${esc(r.Meins)}`,
                esc(inr(B(r.ActPc), 4)), hasCk(r) ? esc(inr(B(r.CkPc), 4)) : 'n/a', hasCk(r) ? `<span style="${tone(r.CkDiffPct)}">${esc(fix(B(r.CkDiffPct), 2))}</span>` : 'n/a', hasCk(r) ? esc(inr(B(r.CkVarVal))) : 'n/a',
                hasStd(r) ? esc(inr(B(r.StdPc), 4)) : 'n/a', hasStd(r) ? `<span style="${tone(r.DiffPct)}">${esc(fix(B(r.DiffPct), 2))}</span>` : 'n/a', hasStd(r) ? esc(inr(B(r.VarVal))) : 'n/a']), [4, 5, 6, 7, 8, 9, 10, 11])
        + `<p style="font:12px Arial,sans-serif">Total variance of these receipts: <b>Rs ${esc(inr(sumCk))}</b> against the Std / pc (released costing), <b>Rs ${esc(inr(sum))}</b> against the current standard (CMAP).</p>`;
    const details = f.slice(0, data.limit || f.length).map((r, i) => {
        const b = data.breakups.get(strip(r.Aufnr));
        const why = explain(r, b).map((l) => `<li style="margin:2px 0">${esc(l)}</li>`).join('');
        const head = table(['Process order', 'Plant', 'Finished good', 'Batch', 'Material doc.', 'Posting date', 'Quantity', 'Price control'],
            [[`<b>${esc(strip(r.Aufnr))}</b>`, esc(r.Werks), `${esc(strip(r.Matnr))} ${esc(r.Maktx)}`, esc(r.Charg), esc(strip(r.Mblnr)), esc(day(r.Budat)), `${esc(qty(r.Menge))} ${esc(r.Meins)}`, esc(r.Vprsv)]])
            + table(['RM', 'PM', 'Perfume', 'Other', 'Conversion', 'Total actual', 'Actual / pc', 'Std / pc (released costing)', 'Diff %', 'Current std / pc (CMAP)', 'Diff %'],
                [[inr(B(r.Rm)), inr(B(r.Pm)), inr(B(r.Perf)), inr(B(r.Oth)), inr(B(r.Conv)), `<b>${esc(inr(B(r.Total)))}</b>`, esc(inr(B(r.ActPc), 4)), hasCk(r) ? esc(inr(B(r.CkPc), 4)) : 'n/a',
                    hasCk(r) ? `<span style="${tone(r.CkDiffPct)}">${esc(fix(B(r.CkDiffPct), 2))}</span>` : 'n/a', hasStd(r) ? esc(inr(B(r.StdPc), 4)) : 'n/a', hasStd(r) ? `<span style="${tone(r.DiffPct)}">${esc(fix(B(r.DiffPct), 2))}</span>` : 'n/a'].map((c) => (c.startsWith('<') ? c : esc(c)))], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
        let comps = '';
        if (b && !b.error && b.comps.length) {
            const top = [...b.comps].sort((x, y) => strip(x.Matnr).localeCompare(strip(y.Matnr), 'en', { numeric: true })).slice(0, 40);
            comps = `<p style="font:bold 12px Arial,sans-serif;margin:8px 0 2px">Cost breakup (ZMM_COST, components against their current standard (CMAP), on material code${b.comps.length > 40 ? `, first 40 of ${b.comps.length}` : ''})</p>`
                + table(['Component', 'Description', 'Type', 'Consumed', 'Actual rate', 'Current std rate (CMAP)', 'Diff %', 'Variance Rs', 'Note'],
                    top.map((c) => [esc(strip(c.Matnr)), esc(c.Maktx), esc(CAT[tx(c.Cat)] || c.Cat), `${esc(qty(c.Menge))} ${esc(c.Meins)}`, esc(inr(B(c.ActPc), 4)), esc(inr(B(c.StdPc), 4)),
                        `<span style="${tone(c.DiffPct)}">${esc(fix(B(c.DiffPct), 2))}</span>`, `<b>${esc(inr(B(c.VarVal)))}</b>`, esc([tx(c.Flag), tx(c.Msg)].filter(Boolean).join(' - '))]), [3, 4, 5, 6, 7]);
        }
        return `<div style="margin:18px 0 8px;padding-top:8px;border-top:2px solid #d0d7e2">`
            + `<p style="font:bold 14px Arial,sans-serif;margin:0 0 4px">${i + 1}. Process order ${esc(strip(r.Aufnr))} - ${esc(strip(r.Matnr))} ${esc(r.Maktx)} (${esc(r.Werks)}): <span style="${tone(hasStd(r) ? r.DiffPct : r.CkDiffPct)}">${esc(diffWords(hasStd(r) ? r.DiffPct : r.CkDiffPct))}</span></p>`
            + head + `<p style="font:bold 12px Arial,sans-serif;margin:8px 0 2px">Why</p><ul style="font:12px Arial,sans-serif;margin:0 0 6px 18px;padding:0">${why}</ul>` + comps + '</div>';
    }).join('');
    const more = data.limit && f.length > data.limit ? `<p style="font:12px Arial,sans-serif">Details above for the ${data.limit} biggest; the other ${f.length - data.limit} are in the summary. Open the Variance check in the Costing Cockpit for all of them.</p>` : '';
    return `<div>${intro}${summary}${details}${more}${footer(rule, data)}</div>`;
}
function footer(rule, data) {
    return `<p style="font:11px Arial,sans-serif;color:#667085;margin-top:18px">Automatic mail "${esc(rule.name)}" of the Costing Cockpit Variance check (SAP ${esc(data.system)}), sent every day at 09:00. `
        + `Figures from SAP ZMM_PCOST / ZMM_COST (PoVarSet). The recipients are maintained in the Variance check > Daily mail pane. Please do not reply to this address.</p>`;
}

/** yesterday in India (YYYY-MM-DD) */
function istYesterday(now = new Date()) {
    const today = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const d = new Date(`${today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 1);
    return d.toISOString().slice(0, 10);
}

const EMAIL_RE = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[A-Za-z]{2,}$/;
function emails(v) {
    const list = (Array.isArray(v) ? v : String(v || '').split(/[\s,;]+/)).map((x) => String(x).trim().toLowerCase()).filter(Boolean);
    return { ok: [...new Set(list.filter((x) => EMAIL_RE.test(x)))], bad: list.filter((x) => !EMAIL_RE.test(x)) };
}

module.exports = { ordersFilter, breakupFilter, crosses, hasStd, hasCk, ckReleased, flaggedReceipts, analyseBreakup, explain, mailHtml, subject, istYesterday, emails, inr, diffWords, esc };
