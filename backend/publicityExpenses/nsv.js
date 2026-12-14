/*
   Net sales value (NSV) for Marketing Spend Analysis - read-only, kept apart from the expense reads (index.js reads the
   expense views exactly as before; nothing here changes a spend figure).

   Source: SAP table ZFI_NSV through two CDS views (AMDP ZCL_ATLBTL_NSV_AMDP, logic of 11-Dec-2026):
     ZC_ATLBTL_NSV         company x sales org x channel x reporting key (T3, or UNALLOCATED = "Unallocated sales")
     ZC_ATLBTL_NSV_DETAIL  the same per product hierarchy (PRODHA) - the drill-down, each line can be checked in SE16N
                           ZFI_NSV with PRODHA + VKORG + VTWEG + FISCPER.
   NSV is fetched on ZFI_NSV-PRODHA only; PRODHA -> ZPROD_HIERARCHY -> SKU group key -> ZNET_SALE_MASTER -> first T3 gives
   the reporting key (the same route the spend uses), so spend and sales meet on the same report row. Rows that cannot be
   mapped (PRODHA blank / not in ZPROD_HIERARCHY / SKU group not in ZNET_SALE_MASTER) carry ReportingKey UNALLOCATED and
   MapStatus with the reason. Channel and sales org names come from SAP (TVTWT / TVKOT), never from the app.

   Reads: one read of period 012 per fiscal year and view gives every month of CY and PY (CYNSVP01..12 / PYNSVP01..12);
   the selected periods are added up here, so any selection (YTD, a month, a quarter, any set) costs no extra read. Cached
   10 minutes for the current fiscal year, 24 hours for a closed one; at most 6 SAP reads at once (guard.sapSlot, shared
   with the expense reads). $select keeps the answer to the fields used; if SAP refuses it, every field is read for an hour.
*/
const sap = require('./sap');
const mock = require('./mock');
const G = require('./guard');

const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MONTH_FIELDS = MONTHS.flatMap((m) => [`CYNSVP${m}`, `PYNSVP${m}`]);
const TEXT = ['SerialNo', 'ItemCategory', 'T1', 'ProductRange', 'T2', 'ProductType', 'T3', 'Product', 'MISHeading'];
const ORG = ['CompanyCode', 'SalesOrganization', 'SalesOrganizationName', 'DistributionChannel', 'DistributionChannelName'];
// Both views carry the sales org / channel names from SAP (TVKOT / TVTWT; NWP checked 2026-12-14). If a view ever lacks
// a field, SAP refuses the $select and every field is read for an hour (see sapRead).
const SELECT = {
    summary: [...ORG, 'ReportingKey', ...TEXT, ...MONTH_FIELDS],
    detail: [...ORG, 'ProductHierarchy', 'SalesBrand', 'SkuGroupKey', 'ReportingKey', 'MapStatus', 'MapStatusText', ...TEXT, ...MONTH_FIELDS],
};
const MAP_STATUS = ['MAPPED', 'NO_PRODHA', 'NOT_IN_PH', 'NO_SKUGRP'];
const UNALLOCATED = 'UNALLOCATED';
const MAX_LINES = 25000;
const HOUR = 60 * 60 * 1000;
const TTL_OPEN = 10 * 60 * 1000;
const TTL_CLOSED = 24 * HOUR;
const r2 = (x) => Math.round(x * 100) / 100;
const n = (v) => Number(v) || 0;

class BadInput extends Error { constructor(m) { super(m); this.status = 400; } }

/** Fiscal year now (April - March, IST): sales of an earlier year no longer change -> cached a day. */
function currentFy(now = new Date()) {
    const ist = new Date(now.getTime() + 330 * 60_000);
    return ist.getUTCMonth() + 1 >= 4 ? ist.getUTCFullYear() : ist.getUTCFullYear() - 1;
}

/**
 * deps: source() -> 'sap' | 'mock', cached(key, refresh, load, ttl) from index.js (one cache for the app; a read in
 * progress is shared by everyone asking for it).
 */
function createNsv({ source, cached }) {
    const selectFailedAt = { summary: 0, detail: 0 };
    // Detail service not available in SAP (e.g. not yet registered in the gateway): drill-downs use the summary lines
    // (sales org x channel x report row) for 10 minutes before the detail service is tried again.
    let detailDownAt = 0;
    const DETAIL_RETRY = 10 * 60 * 1000;
    const notAvailable = (e) => e instanceof sap.SapError && (e.status === 404 || /HTTP\/404|not available|Not Found/i.test(e.message));
    const stats = { reads: 0, ms: 0, last: null };

    async function sapRead(kind, fy) {
        const t0 = Date.now();
        const sel = process.env.PUBEXP_SAP_SELECT === 'off' || Date.now() - selectFailedAt[kind] < HOUR ? null : SELECT[kind];
        let rows;
        try {
            rows = await G.sapSlot(() => sap.fetchNsv(kind, fy, sel));
        } catch (e) {
            if (!sel || e instanceof G.Busy || !(e instanceof sap.SapError) || e.status === 503 || e.status === 404) throw e; // 404 = service missing, not a field
            console.error(`[publicity-expenses] NSV ${kind} read with $select failed - every field for an hour:`, e.message);
            selectFailedAt[kind] = Date.now();
            rows = await G.sapSlot(() => sap.fetchNsv(kind, fy, null));
        }
        const ms = Date.now() - t0;
        stats.reads++; stats.ms = ms; stats.last = { kind, fy, rows: rows.length, ms };
        if (ms > 8000) console.warn(`[publicity-expenses] NSV ${kind} FY${fy} read took ${ms} ms (${rows.length} rows)`);
        return rows;
    }

    /** All rows of a fiscal year (one read of period 012), all companies; { rows, at }. */
    function yearRows(kind, fy, refresh) {
        const src = source();
        const ttl = Number(fy) < currentFy() ? TTL_CLOSED : TTL_OPEN;
        return cached(`nsv|${kind}|${src}|${fy}`, refresh, async () => {
            const rows = src === 'sap' ? await sapRead(kind, fy) : mock.nsv(kind, fy);
            return { rows, at: new Date().toISOString() };
        }, ttl);
    }

    /** CY / PY of the selected periods (added up from the month fields) and each selected period alone. */
    function amounts(r, periods) {
        const cy = periods.map((q) => n(r[`CYNSVP${MONTHS[q - 1]}`]));
        const py = periods.map((q) => n(r[`PYNSVP${MONTHS[q - 1]}`]));
        return { cy, py, CY: r2(cy.reduce((a, b) => a + b, 0)), PY: r2(py.reduce((a, b) => a + b, 0)) };
    }

    const inCompanies = (companies) => (r) => !companies.length || companies.includes(r.CompanyCode);
    const listOf = (v) => (Array.isArray(v) ? v : String(v ?? '').split(',')).map((s) => String(s ?? '').trim().toUpperCase()).filter(Boolean);

    /** Channel / sales org / map status filters of an NSV request (validated). */
    function slice(src) {
        const channels = [...new Set(listOf(src.channels))];
        const salesOrgs = [...new Set(listOf(src.salesOrgs))];
        const mapStatus = [...new Set(listOf(src.mapStatus))];
        if (channels.length > 100 || channels.some((c) => !/^[A-Z0-9]{1,2}$/.test(c))) throw new BadInput('Distribution channel must be 1-2 letters or digits.');
        if (salesOrgs.length > 100 || salesOrgs.some((c) => !/^[A-Z0-9]{1,4}$/.test(c))) throw new BadInput('Sales organisation must be 1-4 letters or digits.');
        if (mapStatus.some((s) => !MAP_STATUS.includes(s))) throw new BadInput('Unknown mapping status.');
        return { channels, salesOrgs, mapStatus };
    }
    const inSlice = (s) => (r) => (!s.channels.length || s.channels.includes(r.DistributionChannel))
        && (!s.salesOrgs.length || s.salesOrgs.includes(r.SalesOrganization))
        && (!s.mapStatus.length || s.mapStatus.includes(r.MapStatus));

    const meta = (p, at, extra = {}) => ({
        source: source(), system: source() === 'sap' ? sap.systemLabel() : 'Mock data', fy: p.fy, periods: p.periods, period: p.period,
        companies: p.companies, fetchedAt: at, ...extra,
    });

    /**
     * NSV of the selection: by reporting key (texts from SAP), by channel and by sales organisation (names from SAP), the
     * month totals 1..12 (trend), the unallocated bucket and what the company filter left out. Channel / sales org filters
     * narrow everything except the channel and sales org lists themselves (so the other choices stay visible).
     */
    async function summary(p, src = {}, inScope = null) {
        const s = slice({ ...src, mapStatus: [] });
        const { rows: all, at } = await yearRows('summary', p.fy, p.refresh);
        // Start the drill-down read in the background, so a click on a figure finds it ready (same cache, same SAP limit).
        if (process.env.PUBEXP_WARM_DETAIL !== 'off' && Date.now() - detailDownAt > DETAIL_RETRY) yearRows('detail', p.fy, false).catch(() => {});
        const inCo = inCompanies(p.companies);
        const keep = inSlice(s);
        const keys = new Map(); const channels = new Map(); const orgs = new Map();
        const months = MONTHS.map((_, i) => ({ period: i + 1, cy: 0, py: 0 }));
        const total = { cy: 0, py: 0 }; const unallocated = { cy: 0, py: 0 }; const other = { cy: 0, py: 0, companies: new Set() };
        // Company totals (every brand, whatever the user's brand access; company, sales org and channel filters applied): the
        // denominators of shares like "brand NSV as % of total sales". Two figures only - no row of another brand leaves the server.
        const company = { cy: 0, py: 0, brandCy: 0, brandPy: 0 };
        for (const r of all) {
            const a = amounts(r, p.periods);
            if (inCo(r) && keep(r)) { company.cy += a.CY; company.py += a.PY; if (r.ReportingKey !== UNALLOCATED) { company.brandCy += a.CY; company.brandPy += a.PY; } }
            if (inScope && !inScope(r)) continue; // brand access (access.js): rows outside the user's brands never leave
            if (!inCo(r)) { other.cy += a.CY; other.py += a.PY; other.companies.add(r.CompanyCode || '(none)'); continue; }
            const add = (m, k, extra) => { const o = m.get(k) || { ...extra(), cy: 0, py: 0 }; o.cy += a.CY; o.py += a.PY; m.set(k, o); };
            const orgSel = !s.salesOrgs.length || s.salesOrgs.includes(r.SalesOrganization);
            const chSel = !s.channels.length || s.channels.includes(r.DistributionChannel);
            if (orgSel) add(channels, r.DistributionChannel || '', () => ({ code: r.DistributionChannel || '', name: r.DistributionChannelName || '' }));
            if (chSel) add(orgs, r.SalesOrganization || '', () => ({ code: r.SalesOrganization || '', name: r.SalesOrganizationName || '' }));
            if (!keep(r)) continue;
            add(keys, r.ReportingKey, () => Object.fromEntries([['key', r.ReportingKey], ...TEXT.map((f) => [f, r[f] || ''])]));
            total.cy += a.CY; total.py += a.PY;
            if (r.ReportingKey === UNALLOCATED) { unallocated.cy += a.CY; unallocated.py += a.PY; }
            MONTHS.forEach((m, i) => { months[i].cy += n(r[`CYNSVP${m}`]); months[i].py += n(r[`PYNSVP${m}`]); });
        }
        const out = (m) => [...m.values()].map((o) => ({ ...o, cy: r2(o.cy), py: r2(o.py) })).sort((x, y) => y.cy - x.cy);
        return {
            keys: out(keys), channels: out(channels), salesOrgs: out(orgs),
            months: months.map((m) => ({ period: m.period, cy: r2(m.cy), py: r2(m.py) })),
            total: { cy: r2(total.cy), py: r2(total.py) }, unallocated: { cy: r2(unallocated.cy), py: r2(unallocated.py) },
            otherCompanies: { cy: r2(other.cy), py: r2(other.py), companies: [...other.companies].sort() },
            company: { cy: r2(company.cy), py: r2(company.py), brandCy: r2(company.brandCy), brandPy: r2(company.brandPy) },
            filters: s,
            meta: meta(p, at, { view: 'ZC_ATLBTL_NSV', rows: all.length }),
        };
    }

    /**
     * Drill-down of an NSV figure: the PRODHA lines (company x sales org x channel x PRODHA) of the reporting keys under it
     * (none = all), narrowed by channel / sales org / mapping status. Each line: the selection total (CY / PY) and every
     * selected period alone (cy[i] / py[i] for periods[i]); they add up to the summary figure (both views come from the same
     * AMDP rows). Lines that are zero in every selected period of both years are left out.
     */
    async function detail(p, src = {}, inScope = null) {
        const s = slice(src);
        const keys = [...new Set((Array.isArray(src.keys) ? src.keys : String(src.keys ?? '').split(',')).map((k) => String(k ?? '').trim()).filter(Boolean))];
        if (keys.length > 5000 || keys.some((k) => !/^[A-Za-z0-9 _\-/&.()]{1,30}$/.test(k))) throw new BadInput('Reporting key is missing or not valid.');
        let read; let fallback = false;
        if (Date.now() - detailDownAt > DETAIL_RETRY) {
            try { read = await yearRows('detail', p.fy, p.refresh); detailDownAt = 0; } catch (e) {
                if (!notAvailable(e)) throw e;
                console.error('[publicity-expenses] NSV detail service not available - drill-downs use the summary lines:', String(e.message).slice(0, 200));
                detailDownAt = Date.now();
            }
        }
        if (!read) { read = await yearRows('summary', p.fy, p.refresh); fallback = true; }
        const { rows: all, at } = read;
        const keySet = keys.length ? new Set(keys) : null;
        const inCo = inCompanies(p.companies);
        const keep = inSlice(fallback ? { ...s, mapStatus: [] } : s); // summary lines carry no mapping status
        const lines = [];
        for (const r of all) {
            if ((inScope && !inScope(r)) || !inCo(r) || !keep(r) || (keySet && !keySet.has(r.ReportingKey))) continue;
            const a = amounts(r, p.periods);
            if (![a.CY, a.PY, ...a.cy, ...a.py].some((v) => Math.abs(v) >= 0.005)) continue;
            const o = {};
            for (const f of [...ORG, 'ProductHierarchy', 'SalesBrand', 'SkuGroupKey', 'ReportingKey', 'MapStatus', 'MapStatusText', 'ItemCategory', 'ProductRange', 'ProductType', 'Product', 'MISHeading']) {
                if (r[f] !== undefined && r[f] !== null && r[f] !== '') o[f] = r[f];
            }
            lines.push({ ...o, CY: a.CY, PY: a.PY, cy: a.cy, py: a.py });
        }
        if (lines.length > MAX_LINES) throw new BadInput(`${lines.length} sales lines - too many to show at once. Drill into a smaller part or pick a channel.`);
        lines.sort((x, y) => Math.abs(y.CY) - Math.abs(x.CY) || Math.abs(y.PY) - Math.abs(x.PY));
        return { rows: lines, periods: p.periods, keys, filters: s, meta: meta(p, at, fallback ? { view: 'ZC_ATLBTL_NSV', detailFallback: true } : { view: 'ZC_ATLBTL_NSV_DETAIL' }) };
    }

    return { summary, detail, yearRows, stats: () => ({ ...stats }), currentFy };
}

module.exports = { createNsv, currentFy, UNALLOCATED, MAP_STATUS, SELECT };
