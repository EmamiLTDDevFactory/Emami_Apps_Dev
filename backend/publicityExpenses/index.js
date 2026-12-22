/*
   Publicity Expenses (embedded-apps/publicity-expenses): ATL / BTL advertisement expenses MIS on the SAP CDS views
   ZC_ATLBTL_EXP_SUMMARY / ZC_ATLBTL_EXP_DETAIL. Mounted at /api/me/publicity-expenses (rides the existing nginx /api/me
   rule). SAP is only read.

   Selection on every data route: fy + periods (any set, "8", "1-8" or "4-6,9"; see selection.js) + companies (comma
   list, empty = all). Figures are the selected periods added up, CY against the same periods of PY; P01..Pn = YTD.
   The older form period=n still works and means YTD up to n. Rules in force for the latest selected period apply.

   Everyone with the app (Manage Access role User or Admin):
     GET  /me                                  { email, role, admin }
     GET  /config                              header groups (overrides applied), classes, media buckets, dimensions
     GET  /summary   ?fy&periods[&companies][&exclusions=off]   summary rows (exclusions + budget applied) + meta
     POST /detail    { fy, periods, companies, keys[], gls[], sites[], groups[], exclusions }   drill-down of any
                     report figure (one row or a sub-total): posting lines (G/L x cost centre) with the amount of every
                     selected period, and skuGroups = the ZNET_SALE_MASTER rows of their SKU groups (one cached read of
                     the master). GET with key / gl / site, or skus: true, also puts the SKUs on each line (older clients).
     GET  /trend     ?fy&periods[&companies][&exclusions=off]   CY / PY per period 1..latest selected, by header group
     GET  /breakdown ?fy&periods[&companies][&exclusions=off]   detail totals by site, segment, type, rule, cost centre
   Admin only (role Admin):
     GET    /exclusions ?fy&periods                  rules + what each removes in the selection
     GET    /exclusions/candidates ?dimension&fy&periods[&companies]   values found in the CDS results, with names and amounts
     POST   /exclusions/preview                       impact of a rule before saving
     POST   /exclusions  PUT /exclusions/:id  DELETE /exclusions/:id
     POST   /exclusions/bulk                          Excel upload of rules ({ rows, dryRun })
     GET    /budget ?fy                               source, active OB / RB versions, version history
     GET    /budget/template ?fy&kind&period          lines to prefill the Excel template
     POST   /budget/upload                            { fy, kind, unit, rows (each may carry fy), fileName, note, dryRun }
     GET    /budget/versions/:id/lines                lines of one version (download)
     POST   /budget/versions/:id/activate             make an earlier version active again (rollback)
     POST   /budget/deactivate                        { fy, kind }: no active upload -> back to the default source
     GET    /settings/mapping ?fy&period  PUT /settings/mapping
     GET    /audit
   Exclusions apply to every screen and every user (the meta says what was excluded); ?exclusions=off shows the report
   without them, for checking. Raw SAP answers are cached 10 minutes per fiscal year / period (or one read of P12 per
   fiscal year when the views carry each period alone, CYP01Amount..; see periodRows), all companies in one
   read (the company filter is applied here, so switching companies does not read SAP again; ?refresh=1 skips the
   cache); rules, budget and mapping are read on every request, so a change shows at once.

   Protection (guard.js): security headers on every answer, per-IP flood ceiling, per-user rate limits and in-flight cap
   (429 + Retry-After), at most 6 SAP reads at once for the whole app (queue, 503 when full), compressed JSON, SAP's own
   error text kept in the server log.
*/
const express = require('express');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const { JWT_SECRET } = require('../sessionAuth');
const sap = require('./sap');
const mock = require('./mock');
const { headerGroup, medium, publicConfig, isUnmapped, validateMapping } = require('./config');
const { applyMockBudget, applyMockPyBudget, envBudgetSource, validateUpload, applyUploadedBudget, effectiveBudget, basisOf, fyCell, PY_FIELDS } = require('./budget');
const R = require('./rules');
const S = require('./selection');
const BS = require('./budgetSimple');
const G = require('./guard');
const { getStore } = require('./store');
const { createNsv } = require('./nsv');
const A = require('./access');
const U = require('./users');

const APP_ID = 'publicity-expenses';
const TTL = 10 * 60 * 1000;
const MASTER_TTL = 60 * 60 * 1000; // ZNET_SALE_MASTER: master data, read at most once an hour (Refresh reads it again)
const router = express.Router();

function source() {
    const forced = (process.env.PUBEXP_SOURCE || '').trim().toLowerCase();
    if (forced === 'mock' || forced === 'sap') return forced;
    return sap.isConfigured() ? 'sap' : 'mock';
}

// ---------------------------------------------------------------- access

function verifiedEmail(req) {
    const m = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
    if (!m || !JWT_SECRET) return '';
    try {
        const p = jwt.verify(m[1].trim(), JWT_SECRET, { algorithms: ['HS256'] });
        return p && !p.purpose ? String(p.email || '').trim().toLowerCase() : '';
    } catch { return ''; }
}

async function requireUser(req, res, next) {
    const email = verifiedEmail(req);
    if (!email) return res.status(401).json({ success: false, error: 'Your Emami Apps session has expired or is missing. Please sign in again.' });
    try {
        const [grant, user] = await Promise.all([
            pool.query('SELECT role FROM emami_apps.authorized_user_apps WHERE email = $1 AND app_id = $2', [email, APP_ID]),
            pool.query('SELECT is_active FROM emami_apps.authorized_users WHERE email = $1', [email]),
        ]);
        if (!grant.rows.length || user.rows[0]?.is_active === false) {
            return res.status(403).json({ success: false, error: 'You do not have access to Marketing Spend Analysis. Ask an Emami Apps admin for it in Admin Center.' });
        }
        req.email = email;
        req.role = grant.rows[0].role === 'Admin' ? 'Admin' : 'User';
        // Brand access (access.js): admins see everything; a user's scope is read on every request, so a change applies at
        // once. If it cannot be read the request fails (closed) rather than show every brand or the provisional spend.
        req.scope = null;
        if (req.role !== 'Admin') {
            try { req.scope = (await store().settings.get(A.SETTING))?.users?.[email] ?? null; } catch (e) {
                console.error('[publicity-expenses] brand access unavailable', e.message);
                return res.status(503).json({ success: false, error: 'Your brand access could not be checked just now. Please try again in a minute.' });
            }
            if (req.scope?.all) req.scope = null; // never written now; kept safe for any older entry
        }
        req.inScope = A.predicate(req.scope);
        // Excluded G/L accounts (provisional spend) belong to a brand scope: only users with chosen brands have them.
        req.glOut = A.glSet(req.scope);
        next();
    } catch (e) {
        console.error('[publicity-expenses] access check', e.message);
        res.status(500).json({ success: false, error: 'Could not verify your access.' });
    }
}

function requireAdmin(req, res, next) {
    if (req.role !== 'Admin') return res.status(403).json({ success: false, error: 'Only a Marketing Spend Analysis admin can change settings (Manage Access role Admin).' });
    next();
}

// ---------------------------------------------------------------- input

class BadInput extends Error { constructor(m) { super(m); this.status = 400; } }
/** Database ids are Postgres integers: a larger number never reaches the database (it would fail there with a 500). */
const MAX_ID = 2147483647;
const okFy = (n) => Number.isInteger(n) && n >= 2000 && n <= 2099;
const KEY_RE = /^[A-Za-z0-9 _\-/&.()]{1,30}$/;
const GROUP_RE = /^[A-Za-z0-9 _\-/&.()]{1,60}$/;
const MAX_KEYS = 5000;
const MAX_LINES = 25000;
/** A query value or a JSON array -> trimmed, non-empty strings ("a,b" works too). */
const list = (v) => (Array.isArray(v) ? v : String(v ?? '').split(',')).map((s) => String(s ?? '').trim()).filter(Boolean);
const uniq = (xs) => [...new Set(xs)];
/** G/L account without leading zeros: SAP sends 507926, the mock (and older data) 0000507926 - compared in this form. */
const glNo = (g) => String(g ?? '').trim().replace(/^0+(?=\d)/, '');

/** Selection from a query string or a JSON body. cell = also the drill-down filters (keys, G/L, sites, header groups). */
function params(q, { cell = false } = {}) {
    const fy = String(q.fy || '');
    if (!/^20\d{2}$/.test(fy)) throw new BadInput('Fiscal year must be a year like 2026.');
    let periods;
    if (q.periods !== undefined && q.periods !== '') {
        try { periods = S.parsePeriods(q.periods); } catch (e) { throw new BadInput(e.message); }
    } else {
        // Older clients send period=n, meaning YTD up to n.
        const period = Number(q.period);
        if (!Number.isInteger(period) || period < 1 || period > 12) throw new BadInput('Period must be 1 to 12.');
        periods = Array.from({ length: period }, (_, i) => i + 1);
    }
    if (!periods.length) throw new BadInput('Pick at least one period.');
    const companies = uniq(list(q.companies ?? q.company).map((c) => c.toUpperCase())).sort();
    if (companies.length > 50 || companies.some((c) => !/^[A-Z0-9]{4}$/.test(c))) throw new BadInput('Company codes must be 4 letters or digits.');
    const out = { fy, periods, period: periods[periods.length - 1], companies, refresh: String(q.refresh ?? '') === '1', exclusions: q.exclusions !== 'off' };
    if (cell) {
        const keys = uniq(list(q.keys ?? q.key));
        if (keys.length > MAX_KEYS || keys.some((k) => !KEY_RE.test(k))) throw new BadInput('Reporting key is missing or not valid.');
        const gls = uniq(list(q.gls ?? q.gl));
        if (gls.length > 2000 || gls.some((g) => !/^\d{1,10}$/.test(g))) throw new BadInput('G/L account must be digits.');
        const sites = uniq(list(q.sites ?? q.site).map((s) => s.toUpperCase()));
        if (sites.some((s) => s !== 'HO' && s !== 'UN')) throw new BadInput('Site must be HO or UN.');
        const groups = uniq(list(q.groups));
        if (groups.length > 100 || groups.some((g) => !GROUP_RE.test(g))) throw new BadInput('Report header group is not valid.');
        Object.assign(out, { keys, gls: uniq(gls.map(glNo)), sites, groups });
    }
    return out;
}

// ---------------------------------------------------------------- raw SAP / mock data (cached)

const cache = new Map();
function cached(key, refresh, load, ttl = TTL) {
    const hit = cache.get(key);
    // A refresh reuses a read made in the last 15 s (one Refresh click fans out to several periods of the same year read).
    if (hit && Date.now() - hit.at < (refresh ? 15000 : ttl)) return hit.promise;
    const promise = load();
    cache.set(key, { at: Date.now(), promise });
    promise.catch(() => cache.delete(key));
    if (cache.size > 400) cache.delete(cache.keys().next().value);
    return promise;
}

const byCompany = (rows, companies) => (companies?.length ? rows.filter((r) => companies.includes(r.CompanyCode)) : rows);

/*
   One read per fiscal year (SAP change 2026-11-26): the views carry each period alone, CYP01Amount..CYP12Amount and
   PYP01Amount..PYP12Amount. One read of period 12 then gives every period of the year: YTD(n) = P01 + .. + Pn (SAP's
   YTD adds periods 1..n only), period n = Pn, and the AMDP keeps every row with postings anywhere in the year in every
   period's answer, so the rows are the same as a read of that period. Without the fields (views not changed yet,
   PUBEXP_SAP_MONTHS=off, or the budget read from SAP: budget YTD exists per period only) every period is read as before.
   Whether the views carry the fields is learned from the answers themselves (per source and kind, the last answer
   decides), so the old views never cost an extra read and a change in SAP is picked up without a restart.
*/
const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const months = {}; // `${source}|${kind}` -> true / false (unknown until the first answer)
const monthsAt = {}; // when that was learned
const MONTH_FIELDS = MONTHS.flatMap((m) => [`CYP${m}Amount`, `PYP${m}Amount`]);
/** Learn from an answer whether the views carry the month fields (not from a $select answer that left them out). */
function learnMonths(kind, rows) {
    if (!rows.length || rows.withoutMonths) return;
    const k = `${source()}|${kind}`;
    months[k] = hasMonths(rows); monthsAt[k] = Date.now();
}
const hasMonths = (rows) => rows.length > 0 && 'CYP01Amount' in rows[0];
const monthsOn = (kind) => process.env.PUBEXP_SAP_MONTHS !== 'off' && !(kind === 's' && envBudgetSource() === 'sap') && months[`${source()}|${kind}`] === true;
const round2 = (x) => Math.round(x * 100) / 100;

/** Rows of period n worked out from the year rows (a period-12 answer carrying the month fields). */
function periodOf(yearRows, n) {
    const p = MONTHS.slice(0, n);
    const at = (r, f) => Number(r[f]) || 0;
    return yearRows.map((r) => {
        const cy = round2(p.reduce((s, m) => s + at(r, `CYP${m}Amount`), 0));
        const py = round2(p.reduce((s, m) => s + at(r, `PYP${m}Amount`), 0));
        return {
            ...r, P_FiscalPeriod: String(n).padStart(3, '0'), CYYTDAmount: cy, PYYTDAmount: py,
            CYPeriodAmount: at(r, `CYP${MONTHS[n - 1]}Amount`), PYPeriodAmount: at(r, `PYP${MONTHS[n - 1]}Amount`),
            CYvsPYVariance: round2(cy - py), CYvsRBYTDDeviation: round2(cy - at(r, 'RBYTDAmount')),
        };
    });
}

/** All rows of one period (all companies, no filter): from the cached year read when SAP gives the month fields. */
async function periodRows(kind, fy, period, refresh, read) {
    if (monthsOn(kind)) {
        const year = await cached(`${kind}Y|${source()}|${fy}`, refresh, async () => { readStats.year++; return read(12); });
        learnMonths(kind, year);
        if (hasMonths(year)) return period === 12 ? year : periodOf(year, period);
        if (period === 12) return year;
    }
    readStats.period++;
    const rows = await read(period);
    learnMonths(kind, rows);
    return rows;
}
const readStats = { year: 0, period: 0 };

/** Summary rows of ONE fiscal period (YTD + period amounts, as SAP returns them); all companies read once, filtered here. */
function rawSummary({ fy, period, companies, refresh }) {
    const src = source();
    const read = (q) => (src === 'sap' ? G.sapSlot(() => sap.fetchSummary(fy, q, {})) : mock.summary(fy, q, {}));
    return cached(`s|${src}|${fy}|${period}`, refresh, () => periodRows('s', fy, period, refresh, read))
        .then((rows) => byCompany(rows, companies));
}

/*
   Detail reads ask SAP only for the fields the app uses ($select): on NWP a period answers ~4 MB instead of ~12 MB and
   ~30 % faster. The first read (and one an hour while the views have no month fields) reads every field, to learn
   whether the month fields are there. If SAP refuses the $select, every field is read for an hour (PUBEXP_SAP_SELECT=off:
   always every field).
*/
const DETAIL_SELECT = ['CompanyCode', 'ReportingKey', 'GLAccount', 'GLAccountName', 'Site', 'ReportHeader', 'ReportHeaderSequence', 'FSVItem', 'CostCenter',
    'CostCenterName', 'CostCenterType', 'ProfitCenter', 'CostCenterProfitCenter', 'MappingRule', 'LookupField', 'DerivedCostCenterNo', 'ProductHierarchy', 'SalesBrand', 'SkuGroupKey',
    'ProductGroup', 'SerialNo', 'ItemCategory', 'T1', 'ProductRange', 'T2', 'ProductType', 'T3', 'Product', 'MISHeading', 'VisibleInMIS', 'Currency', ...sap.AMOUNTS];
const HOUR = 60 * 60 * 1000;
let selectFailedAt = 0;
function detailSelect() {
    if (process.env.PUBEXP_SAP_SELECT === 'off' || Date.now() - selectFailedAt < HOUR) return null;
    const k = 'sap|d';
    if (months[k] === undefined) return null;
    if (months[k] === false && Date.now() - (monthsAt[k] || 0) > HOUR) return null;
    return months[k] ? [...DETAIL_SELECT, ...MONTH_FIELDS] : DETAIL_SELECT;
}
async function sapDetail(fy, period) {
    const select = detailSelect();
    if (select) {
        try {
            const rows = await G.sapSlot(() => sap.fetchDetail(fy, period, {}, { select }));
            if (!select.includes('CYP01Amount')) rows.withoutMonths = true;
            return rows;
        } catch (e) {
            if (e instanceof G.Busy) throw e;
            console.error('[publicity-expenses] detail read with $select failed - every field for an hour:', e.message);
            selectFailedAt = Date.now();
        }
    }
    return G.sapSlot(() => sap.fetchDetail(fy, period, {}));
}

/**
 * Detail rows of ONE fiscal period. `where` (report rows, sites) goes to SAP in direct mode when it is short and the
 * views have no month fields; otherwise the whole period is read once (cached; from the year read) and filtered here. The G/L list is always
 * filtered here, without leading zeros on either side (SAP sends 507926; a padded 0000507926 never matched it).
 * Company filter always here. SKUs come from the SKU master (skuGroups), never per line.
 */
function rawDetail({ fy, period, companies, refresh }, where = {}) {
    const src = source();
    const ck = `d|${src}|${fy}|${period}|${JSON.stringify(where)}`;
    const { GLAccount: glList, ...rest } = where;
    const gls = glList?.length ? new Set(glList.map(glNo)) : null;
    const keep = (r) => !gls || gls.has(glNo(r.GLAccount));
    const long = Object.values(rest).some((v) => Array.isArray(v) && v.length > 25);
    let promise;
    if (!Object.keys(where).length) {
        const read = (q) => (src === 'sap' ? sapDetail(fy, q) : mock.detail(fy, q, {}));
        promise = cached(ck, refresh, () => periodRows('d', fy, period, refresh, read));
    } else if (src !== 'sap' || sap.isGateway() || long || !Object.keys(rest).length || monthsOn('d')) {
        // Filtered here from the whole period (itself from the year read when SAP gives the month fields).
        promise = cached(ck, refresh, async () => (await rawDetail({ fy, period, refresh }, {})).filter((r) => sap.matches(r, rest) && keep(r)));
    } else {
        // Direct SAP connection, short filter, no month fields: the filter goes to SAP.
        promise = cached(ck, refresh, async () => (await G.sapSlot(() => sap.fetchDetail(fy, period, rest))).filter(keep));
    }
    return promise.then((rows) => byCompany(rows, companies));
}

/** What a drill-down shows of a SKU (ZNET_SALE_MASTER row). SkuGroupCode = ZSKUGRCODECRS. */
const SKU_FIELDS = ['SkuGroupCode', 'Material', 'SKUSize', 'BaseUnit', 'Product', 'ProductType', 'ProductRange', 'ItemCategory', 'Season'];
/**
 * ZNET_SALE_MASTER by SKU group key (first 9 characters of ZSKUGRCODECRS): one read of the whole master (~1,600 rows),
 * cached an hour. The drill-down joins its lines on SkuGroupKey - the association to_NetSaleMaster, without one SAP
 * call per line.
 */
function skuGroupsAll(refresh) {
    const src = source();
    return cached(`m|${src}`, refresh, async () => {
        const rows = src === 'sap' ? await G.sapSlot(() => sap.fetchSkuMaster()) : mock.skuMaster();
        const m = new Map();
        for (const r of rows) {
            const k = String(r.SkuGroupKey || String(r.SkuGroupCode || '').slice(0, 9)).trim();
            if (!k) continue;
            const o = {};
            for (const f of SKU_FIELDS) if (r[f] !== undefined && r[f] !== null && r[f] !== '') o[f] = typeof r[f] === 'string' ? r[f].trim() : r[f];
            (m.get(k) || m.set(k, []).get(k)).push(o);
        }
        for (const list of m.values()) list.sort((a, b) => String(a.SkuGroupCode ?? '').localeCompare(String(b.SkuGroupCode ?? '')) || String(a.Material ?? '').localeCompare(String(b.Material ?? '')));
        return m;
    }, MASTER_TTL);
}

/** Read each needed period at most 3 at a time. */
async function readPeriods(periods, load) {
    const got = await mapLimit(periods, 3, async (q) => [q, await load(q)]);
    return new Map(got);
}

/** Summary rows of the selection (see selection.js): the selected periods added up, in as few SAP reads as possible. */
async function selectionSummary(p) {
    const terms = S.termsOf(p.periods, { ytdOnly: envBudgetSource() === 'sap' });
    const reads = await readPeriods(uniq(terms.map((t) => t.period)), (q) => rawSummary({ ...p, period: q }));
    return S.combine(terms.map((t) => ({ term: t, rows: reads.get(t.period) })), S.summaryKey, p.period);
}

/** Detail rows of the selection, added up per posting line. */
async function selectionDetail(p, where = {}) {
    const terms = S.termsOf(p.periods);
    const reads = await readPeriods(uniq(terms.map((t) => t.period)), (q) => rawDetail({ ...p, period: q }, where));
    return S.combine(terms.map((t) => ({ term: t, rows: reads.get(t.period) })), S.lineKey, p.period);
}

// ---------------------------------------------------------------- settings in force

const store = () => getStore();
/*
   The report never fails because the settings store does (e.g. the database refuses CREATE SCHEMA): reads fall back to
   no rules / default mapping / default budget and say so in the log; admin saves still report the error.
*/
let storeWarned = 0;
async function safe(what, fn, fallback) {
    try { return await fn(); } catch (e) {
        if (Date.now() - storeWarned > 60_000) { console.error(`[publicity-expenses] settings store unavailable (${what}):`, e.message); storeWarned = Date.now(); }
        return fallback;
    }
}
async function mappingNow() { return (await safe('mapping', () => store().settings.get('mapping'), null)) || { groups: {}, aliases: {}, glMedia: {} }; }
async function rulesNow() { return safe('rules', () => store().rules.list(), []); }
const activeBudget = (fy) => safe('budget', () => store().budget.active(Number(fy)), {});

/** Copies of the rows with header group, spend class, media bucket, unmapped flag. */
function enrich(rows, mapping) {
    return rows.map((src) => {
        const r = { ...src };
        const g = headerGroup(r.ReportHeader, mapping);
        r.HeaderGroup = g.id; r.HeaderLabel = g.label; r.SpendClass = g.cls; r.InMIS = g.mis;
        r.Medium = medium(r.GLAccount, r.GLAccountName, g, mapping);
        r.Unmapped = isUnmapped(r.ProductGroup);
        return r;
    });
}

const r2 = (x) => Math.round(x * 100) / 100;

/**
 * The report rows of the selection: SAP rows, exclusions (rules in force at asOf, default the latest selected period),
 * budget. Returns { rows, excluded, rules (in force), budget: { source, versions } }.
 */
async function reportRows(p, { asOf, mapping, rules, budget = true } = {}) {
    mapping = mapping || await mappingNow();
    const rows0 = enrich(await selectionSummary(p), mapping);
    let rows = rows0; let excluded = null; let inForce = [];
    if (p.exclusions) {
        const all = rules || await rulesNow();
        inForce = R.activeRules(all, asOf?.fy ?? p.fy, asOf?.period ?? p.period);
        if (inForce.length) {
            const detail = inForce.some((r) => r.level === 'detail') ? await selectionDetail(p) : null;
            const out = R.applyToSummary(rows0, inForce, detail);
            rows = out.rows; excluded = out.excluded;
        }
    }
    let b = { source: envBudgetSource(), versions: {}, pySource: 'mock', pyVersions: {} };
    let actives = { cy: null, py: null }; // active uploads of the year and the year before (null = SAP / mock budget)
    if (budget) {
        // The selected year's budget, and the year before's (n-1, same periods) for the PY budget columns.
        const [active, activePy] = await Promise.all([activeBudget(p.fy), activeBudget(Number(p.fy) - 1)]);
        const versionsOf = (a) => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, { id: v.version.id, version: v.version.version, uploadedBy: v.version.uploadedBy, uploadedAt: v.version.uploadedAt, total: v.version.total }]));
        if (Object.keys(active).length) {
            rows = applyUploadedBudget(rows, active, p.periods, mapping);
            b = { ...b, source: 'upload', versions: versionsOf(active) };
            actives.cy = active;
        } else if (b.source === 'mock') applyMockBudget(rows, p.fy, p.periods);
        if (Object.keys(activePy).length) {
            rows = applyUploadedBudget(rows, activePy, p.periods, mapping, 'py');
            b = { ...b, pySource: 'upload', pyVersions: versionsOf(activePy) };
            actives.py = activePy;
        } else if (b.source !== 'mock') applyMockPyBudget(rows, p.fy, p.periods); // dummy until year n-1 is uploaded (mock already set it)
        // Budget-only rows of other companies leave with the company filter (a line without company stays).
        if (p.companies.length) rows = rows.filter((r) => !r.IsBudget || !r.CompanyCode || p.companies.includes(r.CompanyCode));
    }
    // The budget in force, like versioning: the year's RB once it has one, else its OB (user decision 2026-12-22). Every
    // screen reads the RB fields; decided on the whole year (before any product scope), the same for every user.
    const basis = { cy: basisOf(actives.cy, rows, 'RBAnnualAmount'), py: basisOf(actives.py, rows, 'PYRBAnnualAmount') };
    effectiveBudget(rows, basis);
    // After the budget: a row carrying budget (SAP / mock budget) keeps it with its actuals at zero.
    const glOut = cutGls(rows, p.glOut);
    rows = glOut.rows;
    return { rows, excluded, rules: inForce, budget: { ...b, basis }, mapping, rawCount: rows0.length, glRemoved: glOut.removed };
}

/**
 * The user's excluded G/L accounts (access.js; provisional spend) out of spend rows. A row that also carries budget (budget
 * read from SAP) stays with its actual amounts set to zero, so the budget is not lost. Returns { rows, removed }.
 */
const ACTUALS = ['CYYTDAmount', 'PYYTDAmount', 'CYPeriodAmount', 'PYPeriodAmount', 'CYvsPYVariance', ...MONTH_FIELDS];
function cutGls(rows, glOut) {
    if (!glOut?.size) return { rows, removed: [] };
    const kept = []; const removed = [];
    for (const r of rows) {
        if (r.IsBudget || !glOut.has(glNo(r.GLAccount))) { kept.push(r); continue; }
        removed.push(r);
        if (r.OBYTDAmount || r.RBYTDAmount || r.OBAnnualAmount || r.RBAnnualAmount) {
            const z = { ...r }; for (const f of ACTUALS) if (f in z) z[f] = 0;
            z.CYvsRBYTDDeviation = r2(-(Number(z.RBYTDAmount) || 0)); kept.push(z);
        }
    }
    return { rows: kept, removed };
}
const glKeep = (glOut) => (glOut?.size ? (r) => !glOut.has(glNo(r.GLAccount)) : null);

function exclusionMeta(excluded, inForce) {
    if (!inForce.length) return { rules: 0, cy: 0, py: 0, lines: 0, byRule: [] };
    return {
        rules: inForce.length, cy: excluded?.cy ?? 0, py: excluded?.py ?? 0, cyP: excluded?.cyP ?? 0, lines: excluded?.lines ?? 0,
        byRule: inForce.map((r) => ({ id: r.id, dimension: r.dimension, reason: r.reason, ...(excluded?.byRule?.[r.id] ?? { cy: 0, py: 0, lines: 0 }) })),
    };
}

function totalBy(rows, keyOf, extra) {
    const m = new Map();
    for (const r of rows) {
        const k = keyOf(r);
        const t = m.get(k) || { key: k, cy: 0, py: 0, rows: 0, ...(extra ? extra(r) : {}) };
        t.cy += r.CYYTDAmount; t.py += r.PYYTDAmount; t.rows += 1;
        m.set(k, t);
    }
    return [...m.values()].map((t) => ({ ...t, cy: r2(t.cy), py: r2(t.py) })).sort((a, b) => b.cy - a.cy);
}

async function mapLimit(items, limit, fn) {
    const out = new Array(items.length);
    let i = 0;
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (i < items.length) { const k = i++; out[k] = await fn(items[k]); }
    }));
    return out;
}

/**
 * A drill-down reads the whole-period detail of the selected periods (6-8 s a period on NWP the first time, then
 * cached). Once the report is read, start those reads in the background - same cache, same SAP limit - so a click on
 * a figure finds them ready. Errors are left to the drill-down itself.
 */
function warmDetail(p) {
    if (source() !== 'sap' || process.env.PUBEXP_WARM_DETAIL === 'off') return;
    const periods = uniq([...p.periods, ...S.termsOf(p.periods).map((t) => t.period)]);
    mapLimit(periods, 2, (q) => rawDetail({ fy: p.fy, period: q, refresh: p.refresh })).catch(() => {});
}

// ---------------------------------------------------------------- routes

// Order: headers on every answer -> flood ceiling per IP -> session + Manage Access -> per-user limits (see guard.js).
router.use(G.securityHeaders);
router.use(G.methodAllowList);
router.use(G.ipLimit);
router.use(requireUser);
router.use(G.inFlight);
router.use(...G.userLimits);

/** What the browser is told about a failure: our own messages as they are; SAP's own error text only in the server log. */
function publicError(e, status) {
    if (status === 500) return 'Something went wrong while reading the expenses.';
    if (e instanceof sap.SapError && /^SAP refused/.test(e.message)) return 'SAP refused the request. Please try again later; if it persists, contact IT.';
    if (e instanceof sap.SapError && /^SAP error/.test(e.message)) return 'SAP returned an error. Please try again; if it persists, contact IT (the details are in the server log).';
    return e.message;
}

const handle = (name, fn) => async (req, res) => {
    const t0 = Date.now();
    try {
        const body = await fn(req);
        console.log(`[publicity-expenses] ${req.email} ${name} ${body.rows ? body.rows.length : ''} ${Date.now() - t0}ms`);
        await G.sendJson(req, res, 200, { success: true, ...body });
    } catch (e) {
        const status = e.status || 500;
        if (status >= 500) console.error(`[publicity-expenses] ${name}`, e.message);
        if (status === 503 && e instanceof G.Busy) res.set('Retry-After', '30');
        await G.sendJson(req, res, status, { success: false, error: publicError(e, status) }).catch(() => {});
    }
};
const audit = (req, action, detail) => store().audit.add(req.email, action, detail);

const meta = (p, extra = {}) => ({
    source: source(), system: source() === 'sap' ? sap.systemLabel() : 'Mock data', fy: p.fy, period: p.period, periods: p.periods,
    companies: p.companies, exclusionsOn: p.exclusions, fetchedAt: new Date().toISOString(), ...extra,
});

// Read counters and SAP switches are for admins only (operational detail an ordinary user does not need).
router.get('/health', handle('health', async (req) => ({
    ok: true, source: source(), budget: envBudgetSource(), system: source() === 'sap' ? sap.systemLabel() : 'Mock data',
    ...(req.role === 'Admin' ? { sapReads: G.sapStats(), monthFields: { ...months }, detailSelect: !!detailSelect(), reads: { ...readStats }, nsv: N.stats() } : {}),
})));
router.get('/me', handle('me', async (req) => ({ email: req.email, role: req.role, admin: req.role === 'Admin', scope: req.scope ? (({ updatedBy, updatedAt, ...x }) => x)(A.scopeOut(req.scope)) : null, excludeGls: req.glOut ? [...req.glOut] : [] })));
router.get('/config', handle('config', async () => ({ config: { ...publicConfig(await mappingNow()), dimensions: Object.entries(R.DIMENSIONS).map(([id, d]) => ({ id, label: d.label, level: d.level })) } })));

/** Selection of a data route with the user's excluded G/L accounts (access.js). */
const userParams = (req, q, opts) => ({ ...params(q, opts), glOut: req.glOut });

router.get('/summary', handle('summary', async (req) => {
    const p = userParams(req, req.query);
    const out = await reportRows(p);
    warmDetail(p);
    const latest = await rawSummary({ fy: p.fy, period: p.period }); // cached by now
    // Company codes with data in the latest selected period (all companies), for the company filter.
    const companiesInData = uniq(latest.map((r) => r.CompanyCode).filter(Boolean)).sort();
    // Brand access: only the rows of the user's brands leave the server; company-wide exclusion amounts are not shown.
    const rows = req.inScope ? out.rows.filter(req.inScope) : out.rows;
    const excl = exclusionMeta(out.excluded, out.rules);
    // Company totals (every brand, after exclusions; company filter applied) - the denominators of shares such as a brand's
    // share of A&P. The same for every user, whatever their brand access; aggregate figures only.
    const company = { lr: { cy: 0, py: 0 }, brand: { cy: 0, py: 0 }, mis: { cy: 0, py: 0 }, brandMis: { cy: 0, py: 0 } };
    for (const r of out.rows) {
        if (r.IsBudget) continue;
        company.lr.cy += r.CYYTDAmount; company.lr.py += r.PYYTDAmount;
        if (r.SerialNo) { company.brand.cy += r.CYYTDAmount; company.brand.py += r.PYYTDAmount; }
        if (r.InMIS) { company.mis.cy += r.CYYTDAmount; company.mis.py += r.PYYTDAmount; if (r.SerialNo) { company.brandMis.cy += r.CYYTDAmount; company.brandMis.py += r.PYYTDAmount; } }
    }
    for (const t of Object.values(company)) { t.cy = r2(t.cy); t.py = r2(t.py); }
    // What the user's excluded G/L accounts took out (their own brands only).
    const removed = req.inScope ? out.glRemoved.filter(req.inScope) : out.glRemoved;
    const glExcluded = req.glOut ? { gls: [...req.glOut], cy: r2(removed.reduce((a, r) => a + (Number(r.CYYTDAmount) || 0), 0)), py: r2(removed.reduce((a, r) => a + (Number(r.PYYTDAmount) || 0), 0)), rows: removed.length } : null;
    return { rows: rows.map(summaryRow), meta: meta(p, { sourceRows: out.rawCount, companiesInData, budget: out.budget.source, budgetVersions: out.budget.versions, pyBudget: out.budget.pySource, pyBudgetVersions: out.budget.pyVersions, budgetBasis: out.budget.basis, exclusions: req.inScope ? { ...excl, cy: 0, py: 0, cyP: 0, lines: 0, byRule: [], scoped: true } : excl, scoped: !!req.inScope, company, glExcluded }) };
}));

/** What the report needs of a summary row (the CDS sends ~40 more technical fields; they never reach the browser). */
const SUMMARY_FIELDS = ['CompanyCode', 'ReportingKey', 'GLAccount', 'Site', 'GLAccountName', 'ReportHeader', 'ReportHeaderSequence', 'FSVItem', 'ProductGroup', 'SerialNo',
    'ItemCategory', 'T1', 'ProductRange', 'T2', 'ProductType', 'T3', 'Product', 'MISHeading', 'VisibleInMIS', 'Currency', 'HeaderGroup', 'HeaderLabel', 'SpendClass',
    'InMIS', 'Medium', 'Unmapped', 'IsBudget', ...sap.AMOUNTS];
const summaryRow = (r) => {
    const o = {};
    for (const f of SUMMARY_FIELDS) if (r[f] !== undefined) o[f] = r[f];
    for (const f of PY_FIELDS) o[f] = Number(r[f]) || 0; // PY budget (year n-1, same periods); 0 where there is none
    return o;
};

/** What a drill-down line sends to the browser: the posting-line fields, the selection totals, one amount per selected period. */
const DRILL_FIELDS = ['CompanyCode', 'ReportingKey', 'GLAccount', 'GLAccountName', 'Site', 'HeaderGroup', 'HeaderLabel', 'CostCenter', 'CostCenterName', 'CostCenterType',
    'ProfitCenter', 'CostCenterProfitCenter', 'MappingRule', 'LookupField', 'DerivedCostCenterNo', 'ProductHierarchy', 'SalesBrand', 'SkuGroupKey', 'ProductGroup', 'ItemCategory', 'ProductRange', 'ProductType',
    'MISHeading', 'Product', 'CYYTDAmount', 'PYYTDAmount', 'CYPeriodAmount', 'PYPeriodAmount', 'cy', 'py', 'to_NetSaleMaster', 'ExcludedBy'];
const drillRow = (r) => { const o = {}; for (const f of DRILL_FIELDS) if (r[f] !== undefined && r[f] !== '') o[f] = r[f]; return o; };

/*
   Drill-down of any report figure: one report row (key) or a sub-total (keys of its rows), optionally one G/L, sites,
   header groups. Lines = G/L x cost centre x segment with the selection total (read like the summary, so it equals
   the report figure) and the amount of each selected period (cy[i] / py[i] for periods[i]) - the basis to check against
   SAP (FAGLB03 / KSB1). The SKUs of every line (ZNET_SALE_MASTER: ZSKUGRCODECRS, product, type, range, category) come
   once per SKU group in skuGroups { SkuGroupKey: [...] } from the cached master - no SAP call per line, any drill-down.
   Older clients asking skus: true (or GET) also get them on each line (to_NetSaleMaster). If the master cannot be read,
   the lines still come, with skuError.
*/
async function drill(req) {
    const src = req.method === 'POST' ? (req.body || {}) : req.query;
    const p = userParams(req, src, { cell: true });
    const mapping = await mappingNow();
    const where = { ...(p.keys.length ? { ReportingKey: p.keys } : {}), ...(p.gls.length ? { GLAccount: p.gls } : {}), ...(p.sites.length ? { Site: p.sites } : {}) };
    const terms = S.termsOf(p.periods);
    const perLine = req.method === 'GET' || src.skus === true || src.skus === 'true';
    const masterP = skuGroupsAll(p.refresh).then((m) => ({ m }), (e) => {
        console.error('[publicity-expenses] SKU master', e.message);
        return { error: e instanceof G.Busy ? e.message : 'The SKU master (ZNET_SALE_MASTER) could not be read just now - the posting lines are complete; try again for the SKU columns.' };
    });
    const reads = await readPeriods(uniq([...p.periods, ...terms.map((t) => t.period)]).sort((a, b) => a - b), (q) => rawDetail({ ...p, period: q }, where));
    const combined = S.combine(terms.map((t) => ({ term: t, rows: reads.get(t.period) })), S.lineKey, p.period);
    const index = new Map(combined.map((r) => [S.lineKey(r), Object.assign(r, { cy: p.periods.map(() => 0), py: p.periods.map(() => 0) })]));
    p.periods.forEach((q, i) => {
        for (const d of reads.get(q)) {
            let o = index.get(S.lineKey(d));
            if (!o) { o = { ...d, CYYTDAmount: 0, PYYTDAmount: 0, cy: p.periods.map(() => 0), py: p.periods.map(() => 0) }; index.set(S.lineKey(d), o); combined.push(o); }
            o.cy[i] = r2(o.cy[i] + (Number(d.CYPeriodAmount) || 0)); o.py[i] = r2(o.py[i] + (Number(d.PYPeriodAmount) || 0));
        }
    });
    let rows = enrich(combined, mapping);
    const keepGl = glKeep(p.glOut);
    if (keepGl) rows = rows.filter(keepGl);
    if (p.groups.length) rows = rows.filter((r) => p.groups.includes(r.HeaderGroup));
    let excluded = [];
    if (p.exclusions) {
        const inForce = R.activeRules(await rulesNow(), p.fy, p.period);
        if (inForce.length) ({ rows, excluded } = R.applyToDetail(rows, inForce));
    }
    // Lines that are zero in every selected period and both totals carry nothing to check.
    const live = (r) => Math.abs(r.CYYTDAmount) >= 0.005 || Math.abs(r.PYYTDAmount) >= 0.005 || r.cy.some((v) => Math.abs(v) >= 0.005) || r.py.some((v) => Math.abs(v) >= 0.005);
    rows = rows.filter(live); excluded = excluded.filter(live);
    if (req.inScope) { rows = rows.filter(req.inScope); excluded = excluded.filter(req.inScope); }
    if (rows.length > MAX_LINES) throw new BadInput(`${rows.length} posting lines - too many to show at once. Drill into a smaller part of the report or pick fewer periods.`);
    const master = await masterP;
    const skuGroups = {};
    if (master.m) for (const r of [...rows, ...excluded]) if (r.SkuGroupKey && master.m.has(r.SkuGroupKey)) skuGroups[r.SkuGroupKey] = master.m.get(r.SkuGroupKey);
    const out = (r) => { const o = drillRow(r); if (perLine && master.m) o.to_NetSaleMaster = (r.SkuGroupKey && master.m.get(r.SkuGroupKey)) || []; return o; };
    return {
        rows: rows.map(out), excluded: excluded.map(out), skuGroups, ...(master.error ? { skuError: master.error } : {}),
        periods: p.periods, reads: { terms, text: S.describe(terms) }, meta: meta(p),
    };
}
router.get('/detail', handle('detail', drill));
router.post('/detail', handle('detail', drill));

router.get('/trend', handle('trend', async (req) => {
    const p = userParams(req, req.query);
    const [mapping, rules] = await Promise.all([mappingNow(), rulesNow()]);
    const periods = Array.from({ length: p.period }, (_, i) => i + 1);
    const months = await mapLimit(periods, 3, async (period) => {
        // Rules in force for the latest selected period apply to every month, so the months add up to the figures shown.
        const { rows: all } = await reportRows({ ...p, periods: [period], period }, { asOf: p, mapping, rules, budget: false });
        const rows = req.inScope ? all.filter(req.inScope) : all;
        const byGroup = {};
        let cy = 0; let py = 0;
        for (const r of rows) {
            cy += r.CYPeriodAmount; py += r.PYPeriodAmount;
            const g = (byGroup[r.HeaderGroup] ||= { cy: 0, py: 0 });
            g.cy += r.CYPeriodAmount; g.py += r.PYPeriodAmount;
        }
        for (const g of Object.values(byGroup)) { g.cy = r2(g.cy); g.py = r2(g.py); }
        return { period, cy: r2(cy), py: r2(py), byGroup };
    });
    return { months, periods: p.periods, meta: meta(p) };
}));

router.get('/breakdown', handle('breakdown', async (req) => {
    const p = userParams(req, req.query);
    const mapping = await mappingNow();
    const [detailAll, summaryAll] = await Promise.all([selectionDetail(p), selectionSummary(p)]);
    const keepGl = glKeep(p.glOut);
    const mine = (r) => (!req.inScope || req.inScope(r)) && (!keepGl || keepGl(r));
    const detail0 = detailAll.filter(mine);
    const summary0 = summaryAll.filter(mine);
    let rows = enrich(detail0, mapping);
    const glTotal = r2(summary0.reduce((s, r) => s + r.CYYTDAmount, 0));
    let excludedRows = [];
    const inForce = p.exclusions ? R.activeRules(await rulesNow(), p.fy, p.period) : [];
    if (inForce.length) ({ rows, excluded: excludedRows } = R.applyToDetail(rows, inForce));
    const { rows: summaryRep } = await reportRows(p, { mapping, budget: false });
    const summary = req.inScope ? summaryRep.filter(req.inScope) : summaryRep;
    const detailCy = r2(rows.reduce((s, r) => s + r.CYYTDAmount, 0));
    const summaryCy = r2(summary.reduce((s, r) => s + r.CYYTDAmount, 0));
    const excludedCy = r2(excludedRows.reduce((s, r) => s + r.CYYTDAmount, 0));
    const unmapped = rows.filter((r) => r.Unmapped);
    return {
        bySite: totalBy(rows, (r) => r.Site || '-'),
        byProfitCenter: totalBy(rows, (r) => r.ProfitCenter || '-').slice(0, 25),
        byCostCenterType: totalBy(rows, (r) => r.CostCenterType || '-'),
        byRule: totalBy(rows, (r) => r.MappingRule || '-', (r) => ({ lookup: r.LookupField || '' })),
        byProductGroup: totalBy(rows.filter((r) => !r.SerialNo), (r) => r.ProductGroup || '-'),
        topCostCenters: totalBy(rows, (r) => r.CostCenter || '-', (r) => ({ name: r.CostCenterName || '', site: r.Site || '', type: r.CostCenterType || '' })).slice(0, 25),
        unmapped: { cy: r2(unmapped.reduce((s, r) => s + r.CYYTDAmount, 0)), rows: unmapped.length, byGroup: totalBy(unmapped, (r) => r.ProductGroup) },
        reconciliation: { detailCy, summaryCy, difference: r2(detailCy - summaryCy), glTotal, excludedCy, glCheck: r2(glTotal - summaryCy - excludedCy), costCenters: new Set(rows.map((r) => r.CostCenter)).size, lines: rows.length },
        excludedByRule: totalBy(excludedRows, (r) => String(r.ExcludedBy)),
        meta: meta(p),
    };
}));

// ---------------------------------------------------------------- net sales value (read-only; see nsv.js)

/*
   GET  /nsv          ?fy&periods[&companies][&channels][&salesOrgs]   NSV by reporting key / channel / sales org, months,
                      unallocated bucket (ZC_ATLBTL_NSV). Exclusion rules, budget and mappings are spend settings and do
                      not apply to sales.
   POST /nsv/detail   { fy, periods, companies, keys[], channels[], salesOrgs[], mapStatus[] }   PRODHA lines behind an
                      NSV figure (ZC_ATLBTL_NSV_DETAIL), one amount per selected period.
*/
const N = createNsv({ source, cached });
router.get('/nsv', handle('nsv', async (req) => N.summary(params(req.query), req.query, req.inScope)));
const nsvDrill = async (req) => { const src = req.method === 'POST' ? (req.body || {}) : req.query; return N.detail(params(src), src, req.inScope); };
router.get('/nsv/detail', handle('nsv-detail', nsvDrill));
router.post('/nsv/detail', handle('nsv-detail', nsvDrill));

// ---------------------------------------------------------------- admin: product-wise authorization (access.js, users.js)

/*
   GET /access ?fy&periods   users with the app (Manage Access) and their scope; the products (ZNET_SALE_MASTER-PRODUCT,
                             each with its ITEM_CAT / PRD_RNG / PRD_TYP), brand families and categories found in the spend
                             and sales of the selection (to pick from), with amounts.
   PUT /access { email, scope | null, excludeGls }   set or clear a user's scope (null = all products). Audited.
   POST /access/users { email, firstName, lastName, scope | null, excludeGls }   add a person to the app (role User) and
                             give the scope in one step (users.js: least privilege). Audited.
   POST /access/bulk         the same from the Excel template (below); can add people too.
*/
const appUsers = () => U.appUsers(pool, APP_ID);
router.get('/access', requireAdmin, handle('access', async (req) => {
    const p = params(req.query);
    const [users, saved, spend, nsvAll] = await Promise.all([
        appUsers(),
        store().settings.get(A.SETTING),
        selectionSummary(p),
        N.summary(p, {}).catch(() => null),
    ]);
    const scopes = saved?.users || {};
    const opts = { categories: new Map(), ranges: new Map(), products: new Map(), types: new Map() };
    // A product under more than one family / type (rare) keeps its first one and says how many it has (paths).
    // Values as a saved scope holds them (validateScope collapses inner spaces; SAP has e.g. "CHATURMUKH RASA   10"), so a
    // saved product is ticked in the picker and counted in the coverage.
    const add = (m, raw, extra, spendCy, nsvCy) => {
        const k = String(raw ?? '').trim().replace(/\s+/g, ' ');
        if (!k) return;
        let o = m.get(k);
        if (!o) { o = { value: k, ...extra, spend: 0, nsv: 0, seen: new Set() }; m.set(k, o); }
        if (extra.range) o.seen.add(`${extra.range}|${extra.type}`);
        o.spend += spendCy; o.nsv += nsvCy;
    };
    const feed = (r, s, n) => {
        add(opts.categories, r.ItemCategory, {}, s, n);
        if (r.ProductRange) add(opts.ranges, r.ProductRange, { category: r.ItemCategory || '' }, s, n);
        // Product (ZNET_SALE_MASTER-PRODUCT): the pick; its category, brand family and product type come with it.
        if (r.ProductRange && r.Product) add(opts.products, String(r.Product).trim(), { category: r.ItemCategory || '', range: r.ProductRange, type: r.ProductType || '' }, s, n);
        if (r.ProductRange && r.ProductType) add(opts.types, `${r.ProductRange}${A.SEP}${r.ProductType}`, { range: r.ProductRange, brand: r.ProductType }, s, n);
    };
    const gls = new Map();
    for (const r of spend) {
        feed(r, r.CYYTDAmount, 0);
        const g = glNo(r.GLAccount);
        if (g) { const o = gls.get(g) || { value: g, name: r.GLAccountName || '', header: r.ReportHeader || '', spend: 0, nsv: 0 }; o.spend += Number(r.CYYTDAmount) || 0; gls.set(g, o); }
    }
    for (const k of nsvAll?.keys || []) feed(k, 0, k.cy);
    const out = (m) => [...m.values()].map(({ seen, ...o }) => ({ ...o, ...(seen?.size > 1 ? { paths: seen.size } : {}), spend: r2(o.spend), nsv: r2(o.nsv) })).sort((a, b) => a.value.localeCompare(b.value));
    return {
        users: users.rows.map((u) => {
            const e = scopes[String(u.email).toLowerCase()] ?? null;
            const scope = u.role === 'Admin' ? null : A.scopeOut(e);
            return { email: u.email, role: u.role === 'Admin' ? 'Admin' : 'User', active: u.is_active !== false, scope, excludeGls: scope ? e.excludeGls ?? [] : [] };
        }),
        orphans: Object.keys(scopes).filter((e) => !users.rows.some((u) => String(u.email).toLowerCase() === e)),
        options: { categories: out(opts.categories), ranges: out(opts.ranges), products: out(opts.products), types: out(opts.types), gls: out(gls).sort((a, b) => a.value.localeCompare(b.value, 'en', { numeric: true })) },
        newLoginDomains: U.newLoginDomains(),
    };
}));

/** Scope + excluded G/Ls of a request body -> { scope, excludeGls } (throws BadInput). before = the saved entry. */
function scopeFromBody(body, before) {
    const v = A.validateScope(body?.scope);
    if (v.error) throw new BadInput(v.error);
    let excludeGls = before?.excludeGls ?? [];
    if (body?.excludeGls !== undefined) {
        const g = A.validateGls(body.excludeGls);
        if (g.error) throw new BadInput(g.error);
        excludeGls = g.gls;
    }
    // Excluded G/Ls go with chosen products only (brand team members); all products = spend including the provisions.
    if (!v.scope && body?.excludeGls !== undefined && excludeGls.length) throw new BadInput('Excluded G/L accounts can be set only for a user with chosen products. Pick the products first.');
    return { scope: v.scope, excludeGls };
}

router.put('/access', requireAdmin, handle('access-save', async (req) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!A.validEmail(email)) throw new BadInput('Give a valid e-mail address.');
    const saved = (await store().settings.get(A.SETTING)) || { users: {} };
    const users = { ...(saved.users || {}) };
    const before = users[email] ?? null;
    const { scope, excludeGls } = scopeFromBody(req.body, before);
    if (scope) users[email] = { ...scope, excludeGls, updatedBy: req.email, updatedAt: new Date().toISOString() };
    else delete users[email];
    await store().settings.set(A.SETTING, { users }, req.email);
    await audit(req, 'access.save', { email, before, after: users[email] ?? null });
    const e = users[email] ?? null;
    return { email, scope: A.scopeOut(e), excludeGls: e?.excludeGls ?? [] };
}));

router.post('/access/users', requireAdmin, handle('access-user-add', async (req) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!A.validEmail(email)) throw new BadInput('Give a valid e-mail address.');
    const [users, saved, login] = await Promise.all([appUsers(), store().settings.get(A.SETTING), U.logins(pool, [email])]);
    const hasApp = users.rows.some((u) => String(u.email).toLowerCase() === email);
    if (hasApp) throw new BadInput(`${email} already has Marketing Spend Analysis - use Edit in the list.`);
    const plan = U.planAdd(email, login.get(email), false, { firstName: req.body?.firstName, lastName: req.body?.lastName });
    if (plan.error) throw new BadInput(plan.error);
    const all = { ...(saved?.users || {}) };
    const { scope, excludeGls } = scopeFromBody(req.body, null);
    // The scope is saved before the app is given, so the person never has the app without the restriction meant for them.
    if (scope) all[email] = { ...scope, excludeGls, updatedBy: req.email, updatedAt: new Date().toISOString() };
    else delete all[email];
    await store().settings.set(A.SETTING, { users: all }, req.email);
    await U.grantUsers(pool, APP_ID, [{ email, ...plan }]);
    await audit(req, 'access.user.add', { email, createdLogin: plan.action === 'new-login', role: 'User', after: all[email] ?? null });
    return { email, createdLogin: plan.action === 'new-login', scope: A.scopeOut(all[email]), excludeGls: all[email]?.excludeGls ?? [] };
}));

/*
   POST /access/bulk { rows, dryRun, fileName }   product-wise authorization from the Excel template (Settings ->
   Product access -> Upload). One row per user: email, access ("All products" / "Chosen products"), products, brand
   families, categories, earlier brand grants (product types, "family › type"), excluded G/Ls (with chosen products
   only), note, first / last name (people without a login). A person without the app is added (role User) when the row
   says the access explicitly. All or nothing: any error = nothing saved; the check (dryRun) says per row what would
   change. Users not in the file keep their access; uploading the same file again changes nothing. Audited as
   access.bulk (before / after of every changed user, people added).
*/
const MAX_BULK = 2000;
const cellList = (v) => (Array.isArray(v) ? v : String(v ?? '').split(/[;\n]/)).map((x) => String(x ?? '').trim()).filter(Boolean);
const entryKey = (e) => JSON.stringify([e?.categories ?? [], e?.ranges ?? [], e?.products ?? [], e?.types ?? [], e?.excludeGls ?? [], e?.note ?? '']);
const sameEntry = (a, b) => entryKey(a) === entryKey(b);
router.post('/access/bulk', requireAdmin, handle('access-bulk', async (req) => {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (!rows.length || rows.length > MAX_BULK) throw new BadInput(`Upload 1 to ${MAX_BULK} users.`);
    const fileName = String(req.body?.fileName ?? '').slice(0, 120);
    const emailsIn = [...new Set(rows.map((r) => String(r?.email ?? '').trim().toLowerCase()).filter((e) => A.validEmail(e)))];
    const [users, saved] = await Promise.all([appUsers(), store().settings.get(A.SETTING)]);
    const roleOf = new Map(users.rows.map((u) => [String(u.email).toLowerCase(), u.role === 'Admin' ? 'Admin' : 'User']));
    const loginOf = await U.logins(pool, emailsIn.filter((e) => !roleOf.has(e)));
    const current = { ...(saved?.users || {}) };
    const next = { ...current };
    const errors = []; const results = []; const seen = new Map(); const adds = [];
    rows.forEach((r, i) => {
        const rowNo = Number.isInteger(Number(r?.row)) && Number(r.row) > 0 ? Number(r.row) : i + 2;
        const fail = (message) => errors.push({ row: rowNo, message });
        const email = String(r?.email ?? '').trim().toLowerCase();
        if (!A.validEmail(email)) return fail('Give a valid e-mail address.');
        if (seen.has(email)) return fail(`${email} is also on row ${seen.get(email)} - one row per user.`);
        seen.set(email, rowNo);
        const categories = cellList(r.categories); const ranges = cellList(r.ranges); const products = cellList(r.products);
        const types = cellList(r.types).map((t) => t.replace(/\s*(›|>)\s*/, A.SEP));
        const g = A.validateGls(cellList(r.excludeGls).map((x) => (/^\d+/.exec(x) || [x])[0]));
        if (g.error) return fail(g.error);
        const accessText = String(r?.access ?? '').trim().toLowerCase();
        const chosen = accessText ? /chosen|restrict|some|selected/.test(accessText) : categories.length + ranges.length + products.length + types.length > 0;
        if (accessText && !chosen && !/^all/.test(accessText)) return fail('Access must be "All products" or "Chosen products".');
        const role = roleOf.get(email);
        let add = null;
        if (!role) {
            if (!accessText) return fail(`${email} does not have the app yet: say the Access ("All products" or "Chosen products") to add the person.`);
            const plan = U.planAdd(email, loginOf.get(email), false, { firstName: r.firstName, lastName: r.lastName });
            if (plan.error) return fail(plan.error);
            add = { email, ...plan };
        }
        const before = current[email] ?? null;
        if (role === 'Admin') {
            if (chosen || g.gls.length) return fail(`${email} has the Admin role: always every product, spend including provisions. Change the role in Manage Access first.`);
            results.push({ row: rowNo, email, status: 'unchanged', note: 'Admin - every product' });
            return;
        }
        let status;
        if (!chosen) {
            if (g.gls.length) return fail('Excluded G/L accounts go with chosen products only - set Access to "Chosen products" or clear the G/Ls.');
            status = before && !before.all ? 'cleared' : 'unchanged';
            delete next[email];
        } else {
            const v = A.validateScope({ categories, ranges, products, types, note: r.note });
            if (v.error) return fail(v.error);
            const entry = { ...v.scope, excludeGls: g.gls };
            if (before && !before.all && sameEntry(before, entry)) status = 'unchanged';
            else { status = before && !before.all ? 'changed' : 'new'; next[email] = { ...entry, updatedBy: req.email, updatedAt: new Date().toISOString() }; }
        }
        if (add) { adds.push(add); results.push({ row: rowNo, email, status: 'added', note: add.action === 'new-login' ? 'new Emami Apps login (Viewer) + the app as User' : 'gets the app as User', access: chosen ? 'chosen' : 'all' }); return; }
        results.push({ row: rowNo, email, status });
    });
    const counts = results.reduce((o, x) => { o[x.status] = (o[x.status] || 0) + 1; return o; }, {});
    const changes = results.filter((x) => x.status !== 'unchanged').map((x) => ({ email: x.email, before: current[x.email] ?? null, after: next[x.email] ?? null, added: x.status === 'added' }));
    if (req.body?.dryRun || errors.length || !changes.length) return { errors, results, counts, saved: false };
    // Scopes first, then the app: nobody gets the app without the restriction meant for them.
    await store().settings.set(A.SETTING, { users: next }, req.email);
    const added = await U.grantUsers(pool, APP_ID, adds);
    await audit(req, 'access.bulk', { fileName, rows: rows.length, counts, changes, added });
    return { errors: [], results, counts, saved: true };
}));

// ---------------------------------------------------------------- admin: exclusions

/** Values of a dimension found in the CDS results of the period (CY or PY postings), with names and amounts. */
async function candidates(p, dimension) {
    const d = R.DIMENSIONS[dimension];
    if (!d) throw new BadInput('Unknown dimension.');
    const rows = d.level === 'summary' ? await selectionSummary(p) : await selectionDetail(p);
    const m = new Map();
    for (const r of rows) {
        const v = String(r[d.field] ?? '').trim();
        if (!v) continue;
        const k = R.norm(v);
        let c = m.get(k);
        if (!c) {
            c = { value: v, name: '', info: new Set(), cy: 0, py: 0, lines: 0 };
            if (dimension === 'GL') c.name = r.GLAccountName || '';
            if (dimension === 'COST_CENTER') c.name = r.CostCenterName || '';
            if (dimension === 'MAPPING_RULE') c.name = r.LookupField ? `looked up in ${r.LookupField}` : '';
            m.set(k, c);
        }
        if (dimension === 'GL') c.info.add(r.ReportHeader);
        if (dimension === 'COST_CENTER') { c.info.add(r.Site); if (r.CostCenterType) c.info.add(`type ${r.CostCenterType}`); }
        if (dimension === 'PROFIT_CENTER' || dimension === 'CC_TYPE') c.info.add(r.Site);
        if (dimension === 'PRODUCT_GROUP') c.info.add(r.SerialNo ? 'brand rows' : 'non-brand');
        c.cy += r.CYYTDAmount; c.py += r.PYYTDAmount; c.lines += 1;
    }
    return [...m.values()].map((c) => ({ value: c.value, name: c.name, info: [...c.info].filter(Boolean).join(' · '), cy: r2(c.cy), py: r2(c.py), lines: c.lines }))
        .sort((a, b) => Math.abs(b.cy) - Math.abs(a.cy) || a.value.localeCompare(b.value));
}

/** What one rule would remove from the selected period on its own (ignores other rules), with the biggest lines. */
async function impactAlone(p, rule) {
    const [compiled] = R.activeRules([{ ...rule, id: rule.id || 0, active: true, fromFy: 2000, fromPeriod: 1, toFy: null, toPeriod: null }], p.fy, p.period);
    if (compiled.level === 'summary') {
        const summary = await selectionSummary(p);
        const hit = summary.filter((r) => compiled.match(r[compiled.field]));
        return { cy: r2(hit.reduce((s, r) => s + r.CYYTDAmount, 0)), py: r2(hit.reduce((s, r) => s + r.PYYTDAmount, 0)), lines: hit.length, matched: new Set(hit.map((r) => R.norm(r[compiled.field]))).size };
    }
    const detail = await selectionDetail(p);
    const hit = detail.filter((r) => compiled.match(r[compiled.field]));
    return { cy: r2(hit.reduce((s, r) => s + r.CYYTDAmount, 0)), py: r2(hit.reduce((s, r) => s + r.PYYTDAmount, 0)), lines: hit.length, matched: new Set(hit.map((r) => R.norm(r[compiled.field]))).size };
}

router.get('/exclusions', requireAdmin, handle('exclusions', async (req) => {
    const p = params(req.query);
    const rules = await rulesNow();
    const { excluded, rules: inForce } = await reportRows({ ...p, exclusions: true }, { rules, budget: false });
    const summaryTotal = r2((await selectionSummary(p)).reduce((s, r) => s + r.CYYTDAmount, 0));
    const inForceIds = new Set(inForce.map((r) => r.id));
    const list = await Promise.all(rules.map(async (r) => ({
        ...r,
        inForce: inForceIds.has(r.id),
        impact: inForceIds.has(r.id) ? (excluded?.byRule?.[r.id] ?? { cy: 0, py: 0, lines: 0 }) : await impactAlone(p, r),
    })));
    return { rules: list, total: exclusionMeta(excluded, inForce), reportTotal: summaryTotal, dimensions: Object.entries(R.DIMENSIONS).map(([id, d]) => ({ id, label: d.label, level: d.level })) };
}));

router.get('/exclusions/candidates', requireAdmin, handle('candidates', async (req) => {
    const p = params(req.query);
    const dimension = String(req.query.dimension || '').toUpperCase();
    const list = await candidates(p, dimension);
    const rules = (await rulesNow()).filter((r) => r.dimension === dimension);
    const compiled = rules.map((r) => ({ id: r.id, active: r.active, match: R.compile(r) }));
    return { values: list.map((c) => ({ ...c, ruleIds: compiled.filter((r) => r.match(c.value)).map((r) => r.id) })) };
}));

router.post('/exclusions/preview', requireAdmin, handle('rule-preview', async (req) => {
    const p = params(req.body || {});
    // Impact on the selected period only: the effective dates do not matter here.
    const v = R.validateRule({ ...(req.body?.rule || {}), fromFy: Number(p.fy), fromPeriod: 1, toFy: null, toPeriod: null, reason: 'preview' });
    if (v.error) throw new BadInput(v.error);
    return { impact: await impactAlone(p, v.rule) };
}));

router.post('/exclusions', requireAdmin, handle('rule-create', async (req) => {
    const v = R.validateRule(req.body);
    if (v.error) throw new BadInput(v.error);
    const rule = await store().rules.create(v.rule, req.email);
    await audit(req, 'exclusion.create', { rule });
    return { rule };
}));

router.put('/exclusions/:id', requireAdmin, handle('rule-update', async (req) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1 || id > MAX_ID) throw new BadInput('Bad rule id.');
    const v = R.validateRule(req.body);
    if (v.error) throw new BadInput(v.error);
    const before = (await rulesNow()).find((r) => r.id === id);
    if (!before) { const e = new Error('Rule not found.'); e.status = 404; throw e; }
    const rule = await store().rules.update(id, v.rule, req.email);
    await audit(req, 'exclusion.update', { before, after: rule });
    return { rule };
}));

router.delete('/exclusions/:id', requireAdmin, handle('rule-delete', async (req) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1 || id > MAX_ID) throw new BadInput('Bad rule id.');
    const rule = await store().rules.remove(id);
    if (!rule) { const e = new Error('Rule not found.'); e.status = 404; throw e; }
    await audit(req, 'exclusion.delete', { rule });
    return { rule };
}));

router.post('/exclusions/bulk', requireAdmin, handle('rule-bulk', async (req) => {
    const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    if (!rows.length || rows.length > 500) throw new BadInput('Upload 1 to 500 rules.');
    const errors = []; const ok = [];
    rows.forEach((r, i) => { const v = R.validateRule(r); if (v.error) errors.push({ row: Number(r?.row) || i + 2, message: v.error }); else ok.push(v.rule); });
    if (req.body?.dryRun || errors.length) return { errors, valid: ok.length, created: [] };
    const created = [];
    for (const r of ok) created.push(await store().rules.create(r, req.email));
    await audit(req, 'exclusion.bulk', { count: created.length, ids: created.map((r) => r.id), fileName: String(req.body?.fileName || '').slice(0, 120) });
    return { errors: [], valid: ok.length, created };
}));

// ---------------------------------------------------------------- admin: budget

router.get('/budget', requireAdmin, handle('budget', async (req) => {
    const fy = Number(req.query.fy);
    if (!okFy(fy)) throw new BadInput('Fiscal year must be a year like 2026.');
    const [active, versions] = await Promise.all([store().budget.active(fy), store().budget.versions(fy)]);
    const byHeader = (lines) => { const o = {}; for (const l of lines) o[l.headerGroup] = r2((o[l.headerGroup] || 0) + l.annual); return o; };
    return {
        source: Object.keys(active).length ? 'upload' : envBudgetSource(),
        active: Object.fromEntries(Object.entries(active).map(([k, v]) => [k, { ...v.version, byHeader: byHeader(v.lines) }])),
        versions,
    };
}));

router.get('/budget/template', requireAdmin, handle('budget-template', async (req) => {
    const p = params(req.query);
    const kind = String(req.query.kind || 'RB').toUpperCase() === 'OB' ? 'OB' : 'RB';
    const mapping = await mappingNow();
    const rows = enrich(await selectionSummary(p), mapping);
    const active = await store().budget.active(Number(p.fy));
    // Several lines may share key|header|site (simple template: BTL Research + BTL Others of one brand ...): added up.
    const current = new Map();
    const src = (active[kind] || (kind === 'RB' ? active.OB : null))?.lines || []; // no RB yet: filled with the OB
    for (const l of src) {
        const k = `${l.reportingKey}|${l.headerGroup}|${l.site}`;
        const c = current.get(k);
        if (!c) current.set(k, { annual: l.annual, months: [...l.months] });
        else { c.annual = r2(c.annual + l.annual); l.months.forEach((m, i) => { c.months[i] += m; }); }
    }
    const m = new Map();
    for (const r of rows) {
        const k = `${r.ReportingKey}|${r.HeaderGroup}|`;
        const t = m.get(k) || {
            key: r.ReportingKey, company: r.CompanyCode, header: r.HeaderGroup, headerLabel: r.HeaderLabel, site: '',
            category: r.ItemCategory || r.ProductGroup, range: r.ProductRange, brand: r.ProductType, line: r.MISHeading || r.Product || r.ProductGroup,
            serial: r.SerialNo, t1: r.T1, t2: r.T2, t3: r.T3, cy: 0, py: 0,
        };
        t.cy += r.CYYTDAmount; t.py += r.PYYTDAmount;
        m.set(k, t);
    }
    for (const l of src) {
        const k = `${l.reportingKey}|${l.headerGroup}|${l.site}`;
        if (!m.has(k)) m.set(k, { key: l.reportingKey, company: l.companyCode, header: l.headerGroup, headerLabel: headerGroup(l.headerGroup, mapping).label, site: l.site, category: l.labels?.category || '', range: l.labels?.range || '', brand: l.labels?.brand || '', line: l.labels?.line || '', serial: '', cy: 0, py: 0 });
    }
    const lines = [...m.values()].map((t) => {
        const c = current.get(`${t.key}|${t.header}|${t.site}`);
        return { ...t, cy: r2(t.cy), py: r2(t.py), annual: c ? c.annual : null, months: c ? c.months : null };
    }).sort((a, b) => `${(a.serial || '9999').padStart(4, '0')}|${a.t1 || ''}|${a.t2 || ''}|${a.t3 || ''}|${a.key}|${a.header}`.localeCompare(`${(b.serial || '9999').padStart(4, '0')}|${b.t1 || ''}|${b.t2 || ''}|${b.t3 || ''}|${b.key}|${b.header}`));
    return { kind, lines, activeVersion: active[kind]?.version ?? null };
}));

/** Reporting keys known in SAP for a year (period 12 = every row with postings in the year so far or last year). */
async function knownKeys(y) {
    const known = new Map();
    if (!okFy(y)) return known;
    for (const r of await rawSummary({ fy: String(y), period: 12 }).catch(() => [])) {
        if (!known.has(r.ReportingKey)) known.set(r.ReportingKey, { key: r.ReportingKey, companyCode: r.CompanyCode });
        if (!known.has(r.ReportingKey.toUpperCase())) known.set(r.ReportingKey.toUpperCase(), { key: r.ReportingKey, companyCode: r.CompanyCode });
    }
    return known;
}

router.post('/budget/upload', requireAdmin, handle('budget-upload', async (req) => {
    const b = req.body || {};
    const fy = Number(b.fy);
    const kind = String(b.kind || '').toUpperCase();
    const mapping = await mappingNow();
    let input = Array.isArray(b.rows) ? b.rows : [];
    // Simple template (sheets per head, brand names, Rs crore): brand names -> reporting keys via the IT brand-name list.
    let simple = null;
    if (b.layout === 'simple') {
        if (input.length > 20000) throw new BadInput('At most 20000 lines per upload.');
        const brands = (await store().settings.get(BS.SETTING))?.entries || [];
        simple = BS.toUploadRows(input, brands, fy);
        input = simple.rows;
        b.unit = 'crore';
    }
    // One file may carry several fiscal years (column "Fiscal year"; blank = the selected year): one version per year.
    const yearErrors = [];
    const groups = new Map();
    for (const [i, r] of input.entries()) {
        const y = fyCell(r?.fy) ?? fy;
        if (!okFy(y)) { yearErrors.push({ row: Number(r?.row) || i + 2, message: `Fiscal year "${r?.fy ?? ''}" must be a year like 2026 (April 2026 - March 2027).` }); continue; }
        if (!groups.has(y)) groups.set(y, []);
        groups.get(y).push(r);
    }
    if (groups.size > 3) yearErrors.push({ row: 0, message: `At most 3 fiscal years per file (found ${[...groups.keys()].sort().join(', ')}).` });
    if (input.length > 20000) yearErrors.push({ row: 0, message: 'At most 20000 lines per upload.' });
    if (!groups.size && !yearErrors.length) groups.set(fy, []);
    const years = [];
    for (const [y, rows] of [...groups.entries()].sort((a, c) => a[0] - c[0])) {
        // Reporting keys known in SAP for the year (period 12 = every row with postings in the year so far or last year).
        const known = await knownKeys(y);
        const v = validateUpload({ ...b, fy: y, rows }, known, mapping);
        const active = okFy(y) ? await store().budget.active(y) : {};
        const prev = active[kind];
        // Versioning: the first RB of a year starts from the OB in force (the latest version), so heads a team does not
        // revise keep their OB figures instead of dropping to zero.
        const base = prev || (kind === 'RB' ? active.OB : null);
        // Simple template: each team may upload only its own sheet(s). The new version = the sheets in this file + every
        // other sheet's lines of the active version (kept as they are), so one team's upload never wipes another's.
        if (simple && base && !v.errors.length) {
            const inFile = new Set(simple.sheets);
            const headersInFile = new Set(BS.SHEETS.filter((x) => inFile.has(x.sheet)).map((x) => x.header));
            const kept = base.lines.filter((l) => (l.labels?.sheet ? !inFile.has(l.labels.sheet) : !headersInFile.has(l.headerGroup)));
            if (kept.length) {
                const keptSheets = [...new Set(kept.map((l) => l.labels?.sheet || headerGroup(l.headerGroup, mapping).label))];
                v.lines.push(...kept.map((l) => ({ companyCode: l.companyCode, reportingKey: l.reportingKey, headerGroup: l.headerGroup, site: l.site, annual: l.annual, months: l.months, labels: l.labels || {} })));
                const byHeader = {};
                for (const l of v.lines) byHeader[l.headerGroup] = r2((byHeader[l.headerGroup] || 0) + l.annual);
                v.totals = { total: r2(v.lines.reduce((t, l) => t + l.annual, 0)), byHeader };
                v.warnings.push({ row: 0, message: `Kept from the active ${base === prev ? kind : 'OB'} v${base.version.version} (not in this file): ${keptSheets.join(', ')} - ${kept.length} lines.` });
            }
        }
        const previous = prev ? { version: prev.version.version, total: prev.version.total, byHeader: prev.lines.reduce((o, l) => { o[l.headerGroup] = r2((o[l.headerGroup] || 0) + l.annual); return o; }, {}) } : null;
        years.push({ fy: y, v, previous });
    }
    const many = years.length > 1;
    const errors = [...yearErrors, ...years.flatMap((y) => y.v.errors.map((e) => (e.row === 0 && many ? { ...e, message: `FY ${y.fy}: ${e.message}` } : e)))].sort((a, c) => a.row - c.row);
    // A year whose lines are all blank / zero is not saved (the active budget of that year stays); a file with no amounts at all is an error.
    const warnings0 = [];
    const filled = years.filter((y) => y.v.lines.length);
    if (simple?.badSheets.length) warnings0.push({ row: 0, message: `Sheet(s) not read: ${simple.badSheets.join(', ')} - the template's sheets are ${BS.SHEETS.map((x) => x.sheet).join(', ')}.` });
    if (simple?.unlinked.length) warnings0.push({ row: 0, message: `${simple.unlinked.length} brand name(s) are not linked to an SAP report row yet - NOT loaded (Rs ${r2(simple.unlinked.reduce((a, u) => a + u.total, 0))} crore). Link them below and check again.` });
    if (simple?.madePositive.length) warnings0.push({ row: 0, message: `Negative amounts made positive: ${simple.madePositive.slice(0, 10).map((x) => `${x.sheet}, ${x.name} (${x.months.join(', ')})`).join('; ')}${simple.madePositive.length > 10 ? ` and ${simple.madePositive.length - 10} more` : ''}.` });
    if (simple?.ignored) warnings0.push({ row: 0, message: `${simple.ignored} total row(s) skipped (the app makes every total itself).` });
    if (!errors.length && !filled.length) errors.push({ row: 0, message: simple?.unlinked.length ? 'None of the brand names with amounts is linked to an SAP report row yet - link them below.' : 'The file has no budget amounts - fill Annual (or the months) for at least one line.' });
    const warnings = [
        ...warnings0,
        ...years.flatMap((y) => y.v.warnings.map((w) => (many ? { ...w, message: `FY ${y.fy}: ${w.message}` } : w))),
        ...(many ? years.filter((y) => !y.v.lines.length).map((y) => ({ row: 0, message: `FY ${y.fy}: no amounts in the file - not saved, the active ${kind} of that year stays.` })) : []),
    ];
    const main = years.find((y) => y.fy === fy) || filled[0] || years[0];
    const yearOut = years.map((y) => ({ fy: y.fy, lineCount: y.v.lines.length, skipped: y.v.skipped, totals: y.v.totals, phasing: y.v.phasing, previous: y.previous, save: y.v.lines.length > 0 }));
    const summary = {
        errors: errors.slice(0, 500), errorCount: errors.length, warnings,
        lineCount: years.reduce((s, y) => s + y.v.lines.length, 0), skipped: years.reduce((s, y) => s + y.v.skipped, 0),
        totals: main ? main.v.totals : { total: 0, byHeader: {} }, phasing: main ? main.v.phasing : 'straight', previous: main ? main.previous : null, years: yearOut,
        unlinked: simple ? simple.unlinked.map((u) => ({ ...u, total: r2(u.total) })) : [],
    };
    if (b.dryRun || errors.length) return { ...summary, saved: null, savedAll: [] };
    const note = String(b.note || '').trim().slice(0, 300);
    const savedAll = [];
    for (const y of filled) {
        const version = await store().budget.create({ fy: y.fy, kind, note, fileName: String(b.fileName || '').slice(0, 120), unit: String(b.unit).toLowerCase(), phasing: y.v.phasing }, y.v.lines, req.email);
        await audit(req, 'budget.upload', { fy: y.fy, kind, version: version.version, id: version.id, lines: y.v.lines.length, total: y.v.totals.total, fileName: version.fileName, note, yearsInFile: years.map((x) => x.fy), ...(simple ? { layout: 'simple', madePositive: simple.madePositive.length, unlinked: simple.unlinked.length } : {}) });
        savedAll.push(version);
    }
    return { ...summary, saved: savedAll.find((v) => Number(v.fy) === fy) || savedAll[0] || null, savedAll };
}));

/* Simple budget template (budgetSimple.js): the brand-name list IT keeps, and the template filled with the active version.
   GET /budget/brands             list + SAP report rows to link to (admin)
   PUT /budget/brands { entries, mode: replace | merge, dryRun, moveBudget }   save (IT file, the on-screen list, links made
       in the upload check); entries[].newProduct = not in SAP yet (key NEW-...); a changed link moves the loaded budget
   GET /budget/simple?fy&kind     sheets x brand names x 12 months (rupees) of the active version */
router.get('/budget/brands', requireAdmin, handle('budget-brands', async (req) => {
    const fy = Number(req.query.fy);
    const saved = await store().settings.get(BS.SETTING);
    // SAP report rows of the year and the year before (a product with no posting yet this year can still be linked).
    const rows = okFy(fy) ? (await Promise.all([fy, fy - 1].filter(okFy).map((y) => rawSummary({ fy: String(y), period: 12 }).catch(() => [])))).flat() : [];
    const rowsOf = new Map();
    for (const r of rows) {
        if (!r.ReportingKey || rowsOf.has(r.ReportingKey)) continue;
        rowsOf.set(r.ReportingKey, { key: r.ReportingKey, product: String(r.Product || r.MISHeading || r.ProductGroup || '').trim(), range: String(r.ProductRange || '').trim(), category: String(r.ItemCategory || r.ProductGroup || '').trim() });
    }
    return { entries: saved?.entries || [], updatedBy: saved?.updatedBy ?? null, updatedAt: saved?.updatedAt ?? null, sheets: BS.SHEETS.map((x) => ({ sheet: x.sheet, header: x.header })), reportRows: [...rowsOf.values()].sort((a, c) => a.product.localeCompare(c.product)) };
}));

router.put('/budget/brands', requireAdmin, handle('budget-brands-save', async (req) => {
    const mode = req.body?.mode === 'merge' ? 'merge' : 'replace';
    const before = (await store().settings.get(BS.SETTING))?.entries || [];
    const sent = new Set((Array.isArray(req.body?.entries) ? req.body.entries : []).map((e) => BS.norm(e?.name)));
    const v = BS.validateBrands(req.body?.entries, mode === 'merge' ? before.filter((e) => BS.isNewKey(e.key) && !sent.has(BS.norm(e.name))).map((e) => e.key) : []);
    if (v.errors) return { errors: v.errors.slice(0, 200), errorCount: v.errors.length, saved: false };
    let entries = v.entries;
    // merge = links made in the upload check: update those names, keep the rest (and the order). Sheets: added to the
    // brand's sheets (a brand that had none = every sheet gets the sheets it was linked from).
    if (mode === 'merge') {
        const m = new Map(v.entries.map((e) => [BS.norm(e.name), e]));
        entries = before.map((e) => { const n = m.get(BS.norm(e.name)); return n ? { ...n, note: n.note || e.note || '', sheets: [...new Set([...(n.sheets?.length ? e.sheets || [] : []), ...(n.sheets || [])])] } : e; });
        const had = new Set(before.map((e) => BS.norm(e.name)));
        entries.push(...v.entries.filter((e) => !had.has(BS.norm(e.name))));
        const again = BS.validateBrands(entries);
        if (again.errors) return { errors: again.errors.slice(0, 200), errorCount: again.errors.length, saved: false };
    }
    // A brand that changes link (e.g. new product -> its SAP row once SAP has it): the budget already loaded under the old
    // link moves with it - a new version of every active budget that has such lines (moveBudget, default on).
    const oldKey = new Map(before.filter((e) => e.key).map((e) => [BS.norm(e.name), e.key]));
    const changes = new Map();
    for (const e of entries) { const o = oldKey.get(BS.norm(e.name)); if (o && e.key && o.toUpperCase() !== e.key.toUpperCase()) changes.set(BS.norm(e.name), { name: e.name, from: o, to: e.key }); }
    const moveBudget = req.body?.moveBudget !== false;
    const moves = [];
    if (changes.size && moveBudget) {
        const active = (await store().budget.versions(null)).filter((x) => x.status === 'active');
        for (const ver of active) {
            const lines = await store().budget.lines(ver.id);
            const known = await knownKeys(ver.fy);
            const r = BS.relinkLines(lines, changes, (k) => known.get(k)?.companyCode || known.get(String(k).toUpperCase())?.companyCode || '');
            if (r.moved) moves.push({ version: ver, lines: r.lines, moved: r.moved, amount: r2(r.amount) });
        }
    }
    const summary = { count: entries.length, linked: entries.filter((e) => e.key).length, ignored: entries.filter((e) => e.ignore).length, newProducts: entries.filter((e) => BS.isNewKey(e.key)).length,
        relinked: [...changes.values()], moves: moves.map((m) => ({ fy: m.version.fy, kind: m.version.kind, version: m.version.version, lines: m.moved, amount: m.amount })) };
    if (req.body?.dryRun) return { errors: [], errorCount: 0, saved: false, ...summary };
    await store().settings.set(BS.SETTING, { entries, updatedBy: req.email, updatedAt: new Date().toISOString() }, req.email);
    const created = [];
    for (const m of moves) {
        const note = `Brand links changed: ${[...changes.values()].map((c) => `${c.name} ${c.from} -> ${c.to}`).join(', ')}`.slice(0, 300);
        const nv = await store().budget.create({ fy: m.version.fy, kind: m.version.kind, note, fileName: m.version.fileName || '', unit: m.version.unit || 'crore', phasing: m.version.phasing || 'monthly' }, m.lines, req.email);
        created.push({ fy: nv.fy, kind: nv.kind, version: nv.version });
        await audit(req, 'budget.relink', { fy: nv.fy, kind: nv.kind, from: m.version.version, version: nv.version, id: nv.id, lines: m.moved, amount: m.amount, changes: [...changes.values()] });
    }
    const changed = mode === 'merge' ? v.entries.map((e) => `${e.name} -> ${e.ignore ? 'total row' : e.key || 'not linked'}`) : [...changes.values()].map((c) => `${c.name} ${c.from} -> ${c.to}`);
    await audit(req, 'budget.brands.save', { mode, count: summary.count, linked: summary.linked, ignored: summary.ignored, before: before.length, changed, budgetVersions: created });
    return { errors: [], errorCount: 0, saved: true, ...summary, created };
}));

router.get('/budget/simple', requireAdmin, handle('budget-simple', async (req) => {
    const fy = Number(req.query.fy);
    if (!okFy(fy)) throw new BadInput('Fiscal year must be a year like 2026.');
    const kind = String(req.query.kind || 'OB').toUpperCase() === 'RB' ? 'RB' : 'OB';
    const [saved, active] = await Promise.all([store().settings.get(BS.SETTING), store().budget.active(fy)]);
    // Versioning: no RB yet -> the RB template comes filled with the OB in force, for the teams to revise.
    const from = active[kind] || (kind === 'RB' ? active.OB : null);
    const t = BS.simpleTemplate(saved?.entries || [], from?.lines || []);
    return { fy, kind, version: active[kind]?.version?.version ?? null, filledFrom: from ? { kind: from === active[kind] ? kind : 'OB', version: from.version.version } : null, brandCount: (saved?.entries || []).filter((e) => !e.ignore).length, ...t };
}));

router.get('/budget/versions/:id/lines', requireAdmin, handle('budget-lines', async (req) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1 || id > MAX_ID) throw new BadInput('Bad version id.');
    return { lines: await store().budget.lines(id) };
}));

router.post('/budget/versions/:id/activate', requireAdmin, handle('budget-activate', async (req) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1 || id > MAX_ID) throw new BadInput('Bad version id.');
    const v = await store().budget.activate(id);
    if (!v) { const e = new Error('Version not found.'); e.status = 404; throw e; }
    await audit(req, 'budget.activate', { id, fy: v.fy, kind: v.kind, version: v.version });
    return { version: v };
}));

router.post('/budget/deactivate', requireAdmin, handle('budget-deactivate', async (req) => {
    const fy = Number(req.body?.fy); const kind = String(req.body?.kind || '').toUpperCase();
    if (!okFy(fy) || (kind !== 'OB' && kind !== 'RB')) throw new BadInput('Give fy and kind OB or RB.');
    const versions = await store().budget.deactivate(fy, kind);
    await audit(req, 'budget.deactivate', { fy, kind, versions: versions.map((v) => v.version) });
    return { versions };
}));

// ---------------------------------------------------------------- admin: mapping, audit

router.get('/settings/mapping', requireAdmin, handle('mapping', async (req) => {
    const p = params(req.query);
    const mapping = await mappingNow();
    const raw = await selectionSummary(p);
    const headers = new Map(); const gls = new Map();
    for (const r of raw) {
        const g = headerGroup(r.ReportHeader, mapping);
        const h = headers.get(r.ReportHeader) || { header: r.ReportHeader, groupId: g.id, cls: g.cls, cy: 0 };
        h.cy += r.CYYTDAmount; headers.set(r.ReportHeader, h);
        const n = String(r.GLAccount).replace(/^0+/, '');
        const x = gls.get(n) || { gl: n, name: r.GLAccountName, groupId: g.id, header: g.label, bucket: medium(r.GLAccount, r.GLAccountName, g, mapping), defaultBucket: medium(r.GLAccount, r.GLAccountName, g, null), overridden: !!mapping.glMedia?.[n], cy: 0 };
        x.cy += r.CYYTDAmount; gls.set(n, x);
    }
    return {
        mapping, config: publicConfig(mapping),
        headersSeen: [...headers.values()].map((h) => ({ ...h, cy: r2(h.cy) })).sort((a, b) => b.cy - a.cy),
        gls: [...gls.values()].map((g) => ({ ...g, cy: r2(g.cy) })).sort((a, b) => a.gl.localeCompare(b.gl)),
    };
}));

router.put('/settings/mapping', requireAdmin, handle('mapping-save', async (req) => {
    const v = validateMapping(req.body?.mapping);
    if (v.error) throw new BadInput(v.error);
    const before = await mappingNow();
    await store().settings.set('mapping', v.mapping, req.email);
    await audit(req, 'mapping.save', { before, after: v.mapping });
    return { mapping: v.mapping };
}));

router.get('/audit', requireAdmin, handle('audit', async () => ({ entries: await store().audit.list(300) })));

router.use((req, res) => res.status(404).json({ success: false, error: 'Not found.' }));
router.use(G.errorHandler);

module.exports = router;
module.exports._test = { params, enrich, totalBy, source, reportRows, selectionSummary, selectionDetail, forgetMonthFields: () => { for (const k of Object.keys(months)) delete months[k]; selectFailedAt = 0; }, clearCache: () => cache.clear() };
