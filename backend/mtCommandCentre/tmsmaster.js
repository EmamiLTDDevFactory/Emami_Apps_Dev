/*
   Live SAP master data reused from Logistic Hub's ZTMS_SRV (embedded-apps/smartruck-tms/sap, live on NGD through the Azure
   SAP gateway, which signs in itself: no user or password here). Read only, through this app's OWN setting:

     MTCC_TMS_ODATA_BASE   e.g. https://<gateway>/api/NGD/ZTMS_SRV   (empty = not used)

   Sets used (checked 20 Dec 2026):
     PlantSet       T001W + ADRC          Werks, Name1, Ort01, Regio            whole list, cached 1 h
     CustomerSet    KNA1 (not deleted)    Kunnr, Name1, Ort01, Regio, Zone      first 5000 by number (ABAP cap) + exact Kunnr lookups
                                          (typed number and its 10 one-digit completions: part numbers beyond the cap)
     DpMaterialSet  MARA + MAKT + MARM    Matnr, Maktx, Spart, Meins, CasePack, Brand, Mtart   finished goods (FERT), cached 1 h
   Not offered by ZTMS_SRV (so they stay on ZMT_O2C_SRV / demo): sales area of a customer (KNVV), ship-to partners (KNVP),
   customer group, retailer article codes (KNMT).
*/
const env = (k) => String(process.env[k] ?? '').trim();
const base = () => env('MTCC_TMS_ODATA_BASE').replace(/\/+$/, '');
const configured = () => /^https:\/\/[^\s/]+\/\S+$/.test(base());
const TTL = 60 * 60 * 1000;
const cache = new Map();

const str = (v) => (v === null || v === undefined ? '' : String(v).trim());
const strip0 = (s) => str(s).replace(/^0+(?=\d)/, '');
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

async function get(path) {
    let res;
    try {
        res = await fetch(`${base()}/${path}${path.includes('?') ? '&' : '?'}$format=json`, { headers: { Accept: 'application/json', 'X-Emami-User': 'mt-command-centre' }, signal: AbortSignal.timeout(20000), cache: 'no-store' });
    } catch (e) { throw Object.assign(new Error(`SAP (Logistic Hub service) is not reachable: ${e.message}`), { status: 502 }); }
    const text = await res.text();
    let j = {}; try { j = JSON.parse(text); } catch { /* not JSON */ }
    if (!res.ok) throw Object.assign(new Error(`SAP (Logistic Hub service) answered ${res.status}${j.error?.message?.value ? `: ${j.error.message.value}` : ''}`), { status: 502 });
    return (j.d && (j.d.results || (Array.isArray(j.d) ? j.d : null))) || [];
}
function once(key, load) {
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < TTL) return hit.p;
    const p = load().catch((e) => { cache.delete(key); throw e; });
    cache.set(key, { at: Date.now(), p });
    if (cache.size > 500) cache.delete(cache.keys().next().value);
    return p;
}

const SHAPE = {
    plant: (r) => ({ code: str(r.Werks).toUpperCase(), text: str(r.Name1), extra: { city: str(r.Ort01), region: str(r.Regio) } }),
    soldTo: (r) => ({ code: strip0(r.Kunnr), text: str(r.Name1), extra: { city: str(r.Ort01), region: str(r.Zone) || str(r.Regio) } }),
    material: (r) => ({ code: strip0(r.Matnr), text: str(r.Maktx), extra: { division: str(r.Spart), uom: str(r.Meins), casePack: Number(r.CasePack) || 0, brand: str(r.Brand) } }),
};
const SETS = {
    plant: () => get('PlantSet?$top=5000'),
    soldTo: () => get('CustomerSet?$top=5000'),
    material: () => get(`DpMaterialSet?$top=5000&$filter=${encodeURIComponent("Mtart eq 'FERT'")}`),
};
const FIELDS = Object.keys(SETS);
const covers = (field) => configured() && FIELDS.includes(field);

/** The whole (capped) list of one field, shaped like the value helps: [{ code, text, extra }]. */
const all = (field) => once(`all|${field}`, async () => (await SETS[field]()).map(SHAPE[field]).filter((r) => r.code));

const exact = (k) => once(`one|${k}`, async () => (await get(`CustomerSet?$filter=${encodeURIComponent(`Kunnr eq ${q(k.padStart(10, '0'))}`)}`)).map(SHAPE.soldTo).filter((r) => r.code === k));

/** Search: exact code first (CustomerSet also finds numbers beyond the 5000 cap), then text / code / city contains. */
async function search(field, text, top) {
    const Q = str(text).toUpperCase();
    const list = await all(field);
    const hits = Q ? list.filter((r) => r.code.toUpperCase().includes(Q) || r.text.toUpperCase().includes(Q) || (r.extra.city || '').toUpperCase().includes(Q)) : list;
    if (field === 'soldTo' && /^\d{3,10}$/.test(Q)) {
        // CustomerSet answers only "first 5000" or one exact Kunnr (no starts-with), so a number beyond the cap is found by
        // exact lookups: the number itself and, from 5 digits on, its ten one-digit-longer numbers (30003 -> 300030..300039),
        // so the customer shows while the code is still being typed. Primary-key reads, cached 1 h, missing ones too.
        const want = [Q, ...(Q.length >= 5 && Q.length < 10 ? [...'0123456789'].map((d) => Q + d) : [])].map(strip0)
            .filter((k) => !hits.some((r) => r.code === k));
        const found = await Promise.all(want.map((k) => exact(k).catch(() => [])));
        const seen = new Set(hits.map((r) => r.code));
        hits.unshift(...found.flat().filter((r) => !seen.has(r.code) && seen.add(r.code)).sort((a, b) => a.code.localeCompare(b.code)));
    }
    return hits.slice(0, top);
}

module.exports = { configured, covers, all, search, FIELDS, clear: () => cache.clear() };
