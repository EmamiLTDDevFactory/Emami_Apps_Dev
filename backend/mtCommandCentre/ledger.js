'use strict';
/**
 * Customer ledger in T format (statement of account), the way finance reads FBL5N / F.27 in India:
 *   Dr side - "To" opening balance b/d (if the customer owed us), invoices, debit notes, refunds
 *   Cr side - "By" opening balance b/d (if we owed the customer), receipts, credit notes, returns credits, cancellations
 *   the side with the smaller total carries the closing balance c/d, so both sides add up to the same total.
 * Input lines are FI line items of the customer account: amount > 0 debit, < 0 credit (BSID + BSAD, SHKZG S / H).
 */

const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS = 3 * 366;

/** Indian financial year (1 April - 31 March) that contains the day. */
function fyStart(day) {
    const [y, m] = day.split('-').map(Number);
    return `${m >= 4 ? y : y - 1}-04-01`;
}

/** Period from the query: from / to as yyyy-mm-dd; default = this financial year to date. Throws a 400-style error. */
function period(from, to, today) {
    const t = ISO.test(String(to || '')) ? String(to) : today;
    const f = ISO.test(String(from || '')) ? String(from) : fyStart(t);
    const bad = (m) => Object.assign(new Error(m), { status: 400 });
    if (Number.isNaN(Date.parse(f)) || Number.isNaN(Date.parse(t))) throw bad('Dates: yyyy-mm-dd.');
    if (f > t) throw bad('The start date is after the end date.');
    if ((Date.parse(t) - Date.parse(f)) / 86400000 > MAX_DAYS) throw bad('Choose at most 3 years.');
    return { from: f, to: t };
}

/** { opening, lines[] } -> T-format statement with running balance, totals and closing balance. */
function shape({ customer, customerName, currency = 'INR', opening = 0, lines = [] }, { from, to }) {
    const sorted = [...lines].sort((a, b) => String(a.postingDate).localeCompare(String(b.postingDate)) || (b.amount > 0) - (a.amount > 0) || String(a.document).localeCompare(String(b.document)));
    let bal = r2(opening);
    const rows = sorted.map((l) => {
        bal = r2(bal + Number(l.amount || 0));
        const debit = l.amount > 0 ? r2(l.amount) : 0;
        const credit = l.amount < 0 ? r2(-l.amount) : 0;
        return { ...l, debit, credit, balance: bal };
    });
    const debits = r2(rows.reduce((a, l) => a + l.debit, 0));
    const credits = r2(rows.reduce((a, l) => a + l.credit, 0));
    const closing = r2(opening + debits - credits);
    const drSide = r2((opening > 0 ? opening : 0) + debits + (closing < 0 ? -closing : 0));
    const crSide = r2((opening < 0 ? -opening : 0) + credits + (closing > 0 ? closing : 0));
    const openInvoices = rows.filter((l) => l.open && l.amount > 0);
    return {
        customer, customerName, currency, from, to,
        opening: r2(opening), debits, credits, closing,
        // T sides add up by construction; the check is shown so a reader can trust the figures
        totals: { dr: drSide, cr: crSide, balanced: Math.abs(drSide - crSide) < 0.01 },
        debit: rows.filter((l) => l.debit),
        credit: rows.filter((l) => l.credit),
        statement: rows,
        summary: { invoices: rows.filter((l) => l.debit && l.docType === 'RV').length, receipts: r2(rows.filter((l) => l.docType === 'DZ').reduce((a, l) => a + l.credit, 0)),
            openInPeriod: r2(openInvoices.reduce((a, l) => a + l.amount, 0)), openCount: openInvoices.length },
    };
}

module.exports = { period, shape, fyStart };
