/*
   Demo content for the app's own objects, so every screen shows something real-looking on day one, while SAP data
   is the mock (no SAP connected) - or when MTCC_DEMO_SEED=on. Runs once per store (setting 'seeded'); never when SAP
   is connected unless asked. Segments + a variant (S/4 style), bank receipts matched against the open items,
   claims and an ASN. Everything carries demo: true and the screen labels it.
*/
const sap = require('./sap');
const CASH = require('./cash');
const DOCS = require('./docs');

const SYSTEM = 'demo@mt-command-centre';

async function seed(store) {
    const want = (process.env.MTCC_DEMO_SEED || '').toLowerCase();
    if (want === 'off' || (!sap.isMock() && want !== 'on')) return false;
    await seedStockRules(store);
    if (await store.settings.get('seeded')) return false;
    await store.settings.set('seeded', { at: new Date().toISOString() }, SYSTEM);
    const id = async (p, c) => `${p}-${await store.nextNo(c, 1001)}`;

    const segs = [
        { name: 'Key accounts - promotions', description: 'Promotion orders of key-account chains: protect them first', groups: [[{ field: 'customerGroup', op: 'in', values: ['Z1'] }, { field: 'promotion', op: 'isTrue', values: [] }]], sort: [{ field: 'requestedDate', dir: 'asc' }] },
        { name: 'Key accounts', description: 'National MT chains', groups: [[{ field: 'customerGroup', op: 'in', values: ['Z1'] }]], sort: [{ field: 'requestedDate', dir: 'asc' }, { field: 'orderAgeDays', dir: 'desc' }] },
        { name: 'eCommerce & quick commerce', description: 'Platforms with tight inbound slots', groups: [[{ field: 'customerGroup', op: 'in', values: ['Z4'] }]], sort: [{ field: 'appointmentAt', dir: 'asc' }] },
        { name: 'Regional chains', description: 'Regional MT chains', groups: [[{ field: 'customerGroup', op: 'in', values: ['Z2'] }]], sort: [{ field: 'score', dir: 'desc' }] },
        { name: 'Cash & carry', description: 'Wholesale - fill from what is left', groups: [[{ field: 'customerGroup', op: 'in', values: ['Z3'] }]], sort: [{ field: 'createdOn', dir: 'asc' }] },
    ];
    const segIds = [];
    for (const s of segs) { const sid = await id('SEG', 'segment'); await store.entities.create('segment', sid, { ...s, status: 'ACTIVE', demo: true }, SYSTEM); segIds.push(sid); }
    await store.entities.create('variant', await id('VAR', 'variant'), {
        name: 'MT daily plan', description: 'Key accounts win, platforms gain, regional redistribute, cash & carry fill', status: 'ACTIVE', demo: true,
        steps: [{ segmentId: segIds[0], strategy: 'WIN' }, { segmentId: segIds[1], strategy: 'GAIN' }, { segmentId: segIds[2], strategy: 'GAIN' }, { segmentId: segIds[3], strategy: 'REDISTRIBUTE' }, { segmentId: segIds[4], strategy: 'FILL' }],
        settings: { maxReductionPct: 100, fairnessCapPct: 20, highValueImpact: 200000, protectAppointmentHours: 24, freezeExpiredPo: true },
    }, SYSTEM);

    // receipts: built from the open items so every case type shows up
    const oi = await sap.list('openItems');
    const aliases = { 'RETAILER A HYPERMARKETS': '300010', 'RETAILER B SUPERMARTS': '300020', 'RETAILER C RETAIL': '300030', 'WHOLESALE D CASH CARRY': '300040' };
    await store.settings.set('aliases', aliases, SYSTEM);
    const by = (c) => oi.filter((o) => o.customer === c);
    const rec = [];
    const add = (r) => rec.push({ valueDate: new Date().toISOString().slice(0, 10), account: '50200012345678', ...r });
    const a = by('300010'); const b = by('300020'); const c = by('300030'); const d = by('300040');
    if (a[0]) add({ amount: a[0].amount, remitter: 'MT RETAILER A HYPERMARKETS LTD', narrative: `NEFT INV ${a[0].billingDoc}`, utr: 'UTIBN26121900001' });
    if (a[1] && a[2]) add({ amount: Math.round((a[1].amount + a[2].amount) * 100) / 100, remitter: 'MT RETAILER A HYPERMARKETS LTD', narrative: 'RTGS PAYMENT', utr: 'UTIBR26121900002', advice: { invoices: [a[1].billingDoc, a[2].billingDoc], deductions: [] } });
    if (b[0]) add({ amount: Math.round((b[0].amount - 180) * 100) / 100, remitter: 'MT RETAILER B SUPERMARTS', narrative: `NEFT ${b[0].billingDoc}`, utr: 'HDFCN26121900003' });
    if (b[1]) add({ amount: Math.round(b[1].amount * 0.98 * 100) / 100, remitter: 'MT RETAILER B SUPERMARTS', narrative: 'NEFT NET OF TDS', utr: 'HDFCN26121900004', advice: { invoices: [b[1].billingDoc], deductions: [{ code: 'TDS', amount: Math.round(b[1].amount * 0.02 * 100) / 100 }] } });
    if (c[0]) add({ amount: Math.round((c[0].amount - 12500) * 100) / 100, remitter: 'MT RETAILER C RETAIL PVT', narrative: 'PAYMENT LESS SHORTAGE', utr: 'ICICN26121900005', advice: { invoices: [c[0].billingDoc], deductions: [{ code: 'SHORTAGE', amount: 12500 }] } });
    if (d[0]) add({ amount: Math.round(d[0].amount * 0.6 * 100) / 100, remitter: 'MT WHOLESALE D CASH & CARRY', narrative: 'PART PAYMENT', utr: 'SBINN26121900006' });
    add({ amount: 84650, remitter: 'UNKNOWN TRADERS', narrative: 'IMPS TRANSFER', utr: 'KKBKN26121900007' });
    if (a[0]) add({ amount: a[0].amount, remitter: 'MT RETAILER A HYPERMARKETS LTD', narrative: `NEFT INV ${a[0].billingDoc}`, utr: 'UTIBN26121900001' });
    const done = [];
    for (const r of rec) {
        const rid = await id('PAY', 'receipt');
        const receipt = { ...r, id: rid };
        const match = CASH.matchReceipt(receipt, oi, { others: done, aliases });
        done.push(receipt);
        await store.entities.create('case', rid, { status: 'NEW', receipt, amount: r.amount, match, demo: true, slaDueAt: new Date(Date.now() + (match.slaHours - 30) * 3600000).toISOString(),
            history: [{ at: new Date().toISOString(), by: SYSTEM, what: `Matched: ${match.caseLabel} (score ${match.score})` }] }, SYSTEM);
    }

    // claims
    const claims = [
        { reason: 'SCHEME', amount: 48500, customer: '300010', customerRef: 'DN/RA/26/0412', invoices: a[0] ? [a[0].billingDoc] : [], note: 'Diwali buy-2-get-1 support' },
        { reason: 'SHORTAGE', amount: 12500, customer: '300030', customerRef: 'GRN-SH-88231', invoices: c[0] ? [c[0].billingDoc] : [], note: '5 cases short at DC Dankuni' },
        { reason: 'TRADE_TERMS', amount: 250000, customer: '300020', customerRef: 'LIST-FEE-Q3', invoices: [], note: 'Listing fee new SKUs' },
    ];
    for (const cl of claims) {
        const v = CASH.validateClaim(cl, oi);
        await store.entities.create('claim', await id('CLM', 'claim'), { ...v, status: 'OPEN', owner: SYSTEM, demo: true, history: [{ at: new Date().toISOString(), by: SYSTEM, what: 'Recorded' }] }, SYSTEM);
    }

    // one ASN on a goods-issued delivery
    const dl = (await sap.list('deliveries')).find((x) => x.goodsIssued);
    if (dl) {
        const asn = DOCS.buildAsn(dl, { appointmentAt: new Date(Date.now() + 20 * 3600000).toISOString(), vehicleNo: 'MH04AB1234', transporter: 'Demo Logistics', lrNo: 'LR778812' });
        await store.entities.create('asn', await id('ASN', 'asn'), { ...asn, status: 'SENT', demo: true }, SYSTEM);
    }
    return true;
}

/** Starter stock pick rules (industry practice for MT): separate flag so stores seeded earlier get them too. */
async function seedStockRules(store) {
    if (await store.settings.get('seeded-stockrules')) return;
    await store.settings.set('seeded-stockrules', { at: new Date().toISOString() }, SYSTEM);
    const SR = require('./stockrules');
    const rules = [
        { name: 'Key accounts: at least 75% shelf life, never an older batch', priority: 10, scope: [[{ field: 'customerGroup', op: 'in', values: ['Z1'] }]],
            requirements: [{ field: 'batchStatus', op: 'in', values: ['UNRESTRICTED'] }, { field: 'remainingShelfLifePct', op: 'gte', values: [75] }],
            sortMode: 'FEFO', split: { maxBatches: 2, allowPartial: true }, options: { noOlderThanLastShipped: true }, description: 'National chains reject at GRN below 75% remaining life and when a batch is older than the one they received last.' },
        { name: 'eCommerce: at least 180 days to expiry', priority: 20, scope: [[{ field: 'customerGroup', op: 'in', values: ['Z4'] }]],
            requirements: [{ field: 'batchStatus', op: 'in', values: ['UNRESTRICTED'] }, { field: 'remainingShelfLifeDays', op: 'gte', values: [180] }], sortMode: 'FEFO', split: { maxBatches: 3, allowPartial: true } },
        { name: 'Modern Trade: at least 60% shelf life', priority: 50, scope: [[{ field: 'distChannel', op: 'in', values: ['30'] }]],
            requirements: [{ field: 'batchStatus', op: 'in', values: ['UNRESTRICTED'] }, { field: 'remainingShelfLifePct', op: 'gte', values: [60] }], sortMode: 'FEFO', split: { maxBatches: 3, allowPartial: true } },
        { name: 'Everyone: nothing with less than 90 days to expiry', priority: 900, scope: [],
            requirements: [{ field: 'batchStatus', op: 'in', values: ['UNRESTRICTED'] }, { field: 'remainingShelfLifeDays', op: 'gte', values: [90] }], sortMode: 'FEFO', split: { maxBatches: 5, allowPartial: true } },
    ];
    for (const r of rules) await store.entities.create('stockrule', `SPR-${await store.nextNo('stockrule', 1001)}`, { ...SR.validateRule(r), status: 'ACTIVE', demo: true }, SYSTEM);
}

let pending = null;
/** Once per process: seed if the store is empty and demo data is in use. Never throws into a request. */
function ensureSeed(store) {
    if (!pending) pending = seed(store).catch((e) => { console.error('[mt-command-centre] demo seed', e.message); pending = null; return false; });
    return pending;
}

module.exports = { seed, ensureSeed, SYSTEM };
