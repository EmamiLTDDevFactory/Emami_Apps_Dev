/*
   SmarTruck TMS - Outward tracking, trip lifecycle (Release 1, slices 2-6). Companion of tmsOutward.js (indents/offers); same conventions as
   tmsEngine.js: pure logic over the Db object, actor/ids/times from the server, permission per action, unit scope per row, vendor commands
   restricted to the vendor's own carrier, every rule checked BEFORE anything is changed.

   Lifecycle of a trip (a shipment that came from an indent):
     Accepted -> vendorAssign (vehicle, driver, driver consent, ULIP document check) -> Assigned
              -> linkDeliveries (SAP read) + linkShipment (ECC shipment, cost) + loadingCheck (capacity, override/approval)
              -> depart (LR unique per vendor, seal, photo) -> In Transit (tracking token, ETA, ULIP/manual checkpoints)
              -> recordReceipt (arrival, cartons, damage, charges) -> uploadPod (closes the trip) -> submitFreightInvoice (POD, LR, tolerance, mail)
   ECC stays the system of record: nothing here writes to SAP.
*/
const crypto = require('crypto');

const MIME = { 'application/pdf': [0x25, 0x50, 0x44, 0x46], 'image/png': [0x89, 0x50, 0x4e, 0x47], 'image/jpeg': [0xff, 0xd8, 0xff] };
const MAX_FILE = 4 * 1024 * 1024;
const ROAD_FACTOR = 1.28;

/** Validates an uploaded file (name, type, size, leading bytes must match the declared type). Returns the decoded size. Throws a plain Error message. */
function checkFile(f) {
    if (!f || typeof f !== 'object') throw new Error('Attach a file.');
    const mime = String(f.mime || '').toLowerCase();
    const sig = MIME[mime];
    if (!sig) throw new Error('Only PDF, PNG or JPEG files are accepted.');
    const b64 = String(f.dataBase64 || '');
    if (!/^[A-Za-z0-9+/=\r\n]+$/.test(b64) || b64.length < 8) throw new Error('The file content is not valid.');
    const buf = Buffer.from(b64, 'base64');
    if (buf.length > MAX_FILE) throw new Error('The file is larger than 4 MB.');
    if (!sig.every((x, i) => buf[i] === x)) throw new Error('The file content does not match its type.');
    const name = String(f.name || '').replace(/[^\w.\- ]/g, '_').slice(0, 80);
    if (!name) throw new Error('The file needs a name.');
    return { size: buf.length, mime, name };
}

/** E-way bill of a billing document as SAP holds it (ZEWAY_BILL_LOG): usable = has a number, not cancelled / rejected, not expired. */
const ewbUntilMs = (x) => (x.ewbValid ? Date.parse(`${x.ewbValid}T${String(x.ewbValidTime || '235959').replace(/(\d\d)(\d\d)(\d\d)/, '$1:$2:$3')}+05:30`) : 0);
function ewbProblem(x, nowMs) {
    if (!x.ewbNo) return 'has no e-way bill in SAP (ZEWAY_BILL_LOG) yet - generate the e-way bill first';
    if (['C', 'X', 'R'].includes(String(x.ewbStatus || '').toUpperCase())) return `e-way bill ${x.ewbNo} is not active (${String(x.ewbStatus).toUpperCase() === 'C' ? 'cancelled' : 'rejected'})`;
    const until = ewbUntilMs(x);
    if (until && until < nowMs) return `e-way bill ${x.ewbNo} expired on ${x.ewbValid}`;
    return '';
}
/** E-way bill given by hand when SAP has none (fallback): 12 digits and a valid-till date that is not in the past. */
function manualEwb(fail, m, s, u, now) {
    const no = String((m && m.ewbNo) || '').replace(/\s/g, ''), till = String((m && m.ewbValid) || '').slice(0, 10);
    if (!/^\d{12}$/.test(no)) fail('The e-way bill number is 12 digits.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(till) || Number.isNaN(Date.parse(till))) fail('Enter the date the e-way bill is valid till.');
    if (Date.parse(`${till}T23:59:59+05:30`) < now) fail('That e-way bill has already expired.');
    return { ewbNo: no, ewbDate: new Date(now).toISOString().slice(0, 10), ewbValid: till, ewbValidTime: '235959', ewbStatus: 'A', ewbVehicle: s.vehicleNo || '', ewbManual: true, ewbManualBy: u.name };
}
const ewbFields = (x) => ({ ewbNo: x.ewbNo || '', ewbDate: x.ewbDate || '', ewbValid: x.ewbValid || '', ewbValidTime: x.ewbValidTime || '', ewbStatus: x.ewbStatus || '', ewbVehicle: x.ewbVehicle || '' });
/** The trip carries the e-way bill of its invoices: first number, earliest expiry (the existing expiry sweep warns before it runs out). */
function syncTripEway(s) {
    const inv = (s.invoices || []).filter((i) => i.ewbNo);
    s.ewayNo = inv.length ? inv.map((i) => i.ewbNo).join(', ').slice(0, 60) : s.ewayNo;
    const ends = inv.map(ewbUntilMs).filter(Boolean);
    if (ends.length) { const min = Math.min(...ends); const iso = new Date(min).toISOString(); if (s.ewayExpiry !== iso) { s.ewayExpiry = iso; delete s.ewayWarned; } }
}

const { senderSteps } = require('./tmsSenderFlow');
function build(k, outward) {
    const { fail, need, can, inScope, isVendor, str, num, iso, id, log, notify, sees, shipOf, locOf, km, project, completeOrderIfDone, ingestPing } = k;
    /** SAP key of a trip vehicle in ZTMS_TRIP_* (and in ZINSTA_* after cutover): never the same shape as an Instavans SIN (AVQ.../BLU...). */
    const sapSinOf = (s) => `TT-${s.sin}`;
    /** Postings go in sequence (truck, OBD, shipment, load check, PGI, invoice, e-way bill, dispatch notice): a step is refused until every step before it is done. */
    const inSeq = (s, key, nowMs) => { const st = senderSteps(s, nowMs), i = st.findIndex((x) => x.key === key), bad = st.slice(0, i).find((x) => x.state !== 'done' && !x.skippable); if (bad) fail(`Do the earlier step first: ${bad.label}.`, 409); };
    /** Write the trip vehicle and its invoice list to SAP; failures are kept on the trip (retry from the trip panel), never thrown. */
    async function pushVehicle(s, deps, now) {
        const plant = s.invoicePlant || ((s.invoices || [])[0] || {}).plant || ((s.deliveries || []).find((d) => d.plant) || {}).plant || '';
        if (!plant) { s.sapVehicle = { ok: false, at: iso(now), message: 'No plant known yet (link deliveries or invoices first).' }; return s.sapVehicle; }
        try {
            const r = await deps.sap.writeTripVehicle({ sin: sapSinOf(s), shipmentId: s.indentId || s.orderId || '', plant, vehicleNo: s.vehicleNo, exit: !['Accepted', 'Assigned', 'Towards Pickup', 'At Pickup'].includes(s.status),
                invoices: (s.invoices || []).map((i) => i.no) });
            s.sapVehicle = { ok: !!r.ok, at: iso(now), message: r.message || '', target: r.target || '', ...(r.simulated ? { simulated: true } : {}) };
        } catch (e) { s.sapVehicle = { ok: false, at: iso(now), message: e.message || 'SAP is not reachable.' }; }
        return s.sapVehicle;
    }
    const ensure = outward.ensure;
    const LIVE = ['Towards Pickup', 'At Pickup', 'In Transit', 'At Delivery'];

    const ROLE_PERMS = {
        'Depot User': ['indent.create', 'indent.cancel', 'trip.manage', 'tasks.view'],
        'Depot Head': ['indent.create', 'indent.cancel', 'trip.manage', 'loading.approve', 'charges.approve', 'tasks.view'],
        // role-wise flow: the sending depot dispatches, the receiving depot receives; both see only the plants on their user record
        'Sender Depot': ['indent.create', 'indent.cancel', 'trip.manage', 'tasks.view'],
        'Receiver Depot': ['trip.manage', 'tasks.view'],
        'HO Invoice Approver': ['invoice.review', 'report.view', 'tasks.view'],
        'HO Logistics': ['indent.create', 'indent.cancel', 'indent.override', 'lane.manage', 'ship.update', 'report.view', 'trip.manage', 'loading.approve', 'charges.approve', 'invoice.review', 'settings.manage', 'plan.view', 'plan.release', 'detention.approve', 'tasks.view'],
    };
    const VENDOR_CMDS = ['vendorAssign', 'vendorDepart', 'vendorCheckpoint', 'vendorUploadPod', 'vendorInvoice'];

    /** A vendor may touch only shipments of their own carrier; staff need the permission and the unit. */
    function tripFor(db, u, sin, staffPerm) {
        const s = shipOf(db, sin);
        if (isVendor(u)) { if (s.carrierId !== u.carrierId || !can(u, 'ship.assign.own')) fail('That shipment does not belong to your carrier.', 403); }
        else { need(u, staffPerm || 'trip.manage', 'work on trips'); sees(u, s); }
        return s;
    }
    const staffOnly = (u, perm, what) => { if (isVendor(u)) fail('Carrier users cannot do that.', 403); need(u, perm, what); };
    const hours = (n) => n * 3600_000;
    const maskVeh = (v) => (v && v.length > 6 ? `${v.slice(0, 4)}••${v.slice(-4)}` : v || '');
    const cleanDate = (v, name, now, { future = true } = {}) => { const t = Date.parse(v); if (!Number.isFinite(t)) fail(`${name} is not a valid date.`); if (!future && t > now + 5 * 60000) fail(`${name} cannot be in the future.`); return t; };

    // ------------------------------------------------------------------------------------------------ ETA
    function laneOf(db, s) { return db.lanes.find((l) => l.fromLocId === s.fromLocId && l.toLocId === s.toLocId); }
    /** Planned arrival = departure + lane transit time. ETA = from the last known position: remaining road km / lane average speed. */
    function updateEta(db, s, now) {
        if (!s.departedAt) return;
        const lane = laneOf(db, s);
        const transitH = (lane && lane.transitH) || Math.max(8, (s.km || 400) / 40);
        const planned = Date.parse(s.departedAt) + hours(transitH);
        const to = locOf(db, s.toLocId);
        let eta = planned;
        if (s.pos && s.status === 'In Transit') {
            const speed = lane && lane.distanceKm && lane.transitH ? lane.distanceKm / lane.transitH : 40;
            eta = Math.max(now, Date.parse(s.pos.at)) + hours((km(s.pos, to) * ROAD_FACTOR) / speed);
        }
        s.plannedArrival = iso(planned); s.etaAt = iso(eta);
        const lateH = (eta - planned) / 3600_000;
        s.delayFlag = lateH > ensure(db).settings.delayMarginH;
        s.delayH = Math.max(0, Math.round(lateH * 10) / 10);
    }
    function addEvent(s, ev) {
        s.events = [...(s.events || []), ev].slice(-200);
    }
    function applyPosition(db, s, p, now) {
        const from = locOf(db, s.fromLocId), to = locOf(db, s.toLocId);
        const { t } = project(from, to, p);
        s.pos = { lat: p.lat, lon: p.lon, at: iso(p.at), speed: p.speed || 0, source: p.source };
        s.progress = Math.max(s.progress || 0, Math.min(0.99, t));
        updateEta(db, s, now);
    }

    // ------------------------------------------------------------------------------------------------ handlers
    /** The PO behind a trip: indent.poRef -> saved plan PO (number, items), read through deps.plans. */
    /** What a trip's freight should cost: the ECC shipment cost, else the per-KG lane rate on the delivered weight, else the agreed lane rate; plus the approved receiving charges. */
    function expectedFor(s) {
        const extras = s.receipt && s.receipt.chargesApproval === 'Approved' ? s.receipt.unloadingCharge + s.receipt.detentionCharge + (s.receipt.miscCharge || 0) : 0;
        const wKg = (s.deliveries || []).reduce((a, d) => a + (d.weightKg || 0), 0);
        const perKg = !s.eccCost && s.freightRate && s.freightRate.per === 'KG' && wKg > 0;
        const basis = s.eccCost ? 'ECC shipment cost' : perKg ? `Lane rate ${s.freightRate.rate}/KG x ${wKg} kg` : 'Agreed lane rate';
        const base = s.eccCost ? s.eccCost.net + (s.eccCost.tax || 0) : perKg ? Math.round(s.freightRate.rate * wKg * 100) / 100 : s.freight;
        return { extras, basis, base, allowed: base + extras };
    }
    async function poOf(db, s, deps) {
        const ind = (db.indents || []).find((i) => i.id === s.indentId);
        if (!ind || !ind.poRef) fail('This trip does not belong to an indent raised for a PO.', 409);
        if (!deps.plans || typeof deps.plans.getPo !== 'function') fail('Saved plans are not available here.', 503);
        const po = await deps.plans.getPo(ind.poRef.planId, ind.poRef.poKey);
        if (!po || po.status !== 'Created' || !po.poNumber) fail('The PO is not created in SAP yet.', 409);
        return { ind, po };
    }
    const handlers = {
        saveSettings(db, c, u) {
            ensure(db); staffOnly(u, 'settings.manage', 'change settings');
            const p = c.settings || {}, cur = db.settings, next = { ...cur };
            const n = (key, lo, hi) => { if (p[key] !== undefined) next[key] = num(p[key], key, { min: lo, max: hi }); };
            n('offerTimeoutH', 1, 72); n('capacityMinPct', 1, 100); n('invoiceTolerancePct', 0, 20); n('delayMarginH', 0, 48); n('unlinkedAlertH', 1, 72);
            if (p.p2pMailbox !== undefined) { const m = str(p.p2pMailbox, 120); if (m && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) fail('Enter a valid P2P mailbox address.'); next.p2pMailbox = m; }
            if (p.invoiceMailbox !== undefined) { const m = str(p.invoiceMailbox, 120); if (m && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) fail('Enter a valid mailbox address.'); next.invoiceMailbox = m; }
            if (p.consentText !== undefined) { next.consentText = str(p.consentText, 600); next.consentVersion = `v${(parseInt(String(cur.consentVersion || 'v0').slice(1), 10) || 0) + 1}`; }
            db.settings = next;
            return { settings: next };
        },

        /** Pull lanes from SAP: freight condition ZB00 (one row per route x transporter x mode). SAP route end points that are not yet locations are
            added as locations (coordinates to be filled in Settings); truck codes become vehicle types (capacity from the code, volume unset).
            Rows without both end points or with an unknown transporter are reported, not guessed. Vendor rows entered by hand are kept. */
        async syncLanes(db, c, u, now, deps) {
            ensure(db); need(u, 'lane.manage', 'sync lanes');
            const rows = await deps.sap.lanes();
            if (rows && rows.simulated) fail('SAP is not connected, so there is nothing to sync.', 503);
            // a gateway still on the old LaneSet model drops condition record, unit and mode: refuse rather than store per-KG rates as trip rates
            if (rows.length && rows.every((r) => !r.condRecord)) fail('The SAP gateway still serves the old LaneSet model (no condition record, rate unit or mode). Ask Basis to clear the gateway metadata cache for ZTMS_SRV, then sync again.', 503);
            const ALIAS = { BANGALORE: 'BENGALURU', CALCUTTA: 'KOLKATA', BOMBAY: 'MUMBAI', MADRAS: 'CHENNAI', TRICHUR: 'THRISSUR', PONDICHERR: 'PUDUCHERRY', GURGAON: 'GURUGRAM' };
            const title = (x) => x.toLowerCase().replace(/\b[a-z]/g, (m) => m.toUpperCase());
            let locsAdded = 0, vtAdded = 0, carriersAdded = 0;
            const locFor = (code) => {
                const k = String(code || '').trim().toUpperCase();
                if (!k) return null;
                const city = ALIAS[k] || k;
                const hit = db.locs.find((l) => l.id.toUpperCase() === k || String(l.sapPoint || '').toUpperCase() === k || String(l.city).toUpperCase() === city);
                if (hit) return hit.id;
                const id = k.replace(/[^A-Z0-9]+/g, '-').slice(0, 20);
                if (!db.locs.some((l) => l.id === id)) { db.locs.push({ id, city: title(k), state: '', zone: '', lat: 0, lon: 0, pincode: '', sapPoint: k, source: 'sap' }); locsAdded++; }
                return id;
            };
            const isTruck = (v) => !!v && !/^(RTP|ABSL)/.test(v);
            const capKg = (v) => { const m = /(\d+(?:\.\d+)?)\s*(?:MT|T)\b/.exec(v.replace(/-/g, ' ')); return m ? Math.round(Number(m[1]) * 1000) : 0; };
            const PREF = { A973: 0, A964: 1, A972: 2 };
            const by = new Map(), skipped = [], texts = { vehicles: {}, shipping: {} };
            const carByCode = new Map(db.carriers.map((x) => [x.code, x]));
            for (const r of rows) {
                let car = carByCode.get(r.vendor);
                // a service agent with a freight rate but outside account group ZTRP (so not in Sync masters) is added from the rate row
                if (!car && r.vendor && r.vendorName) {
                    car = { id: `C${String(db.carriers.length + 1).padStart(3, '0')}`, name: r.vendorName, code: r.vendor, type: 'Broker', shortName: r.vendorName.split(' ')[0].toUpperCase(), paymentTerms: 'Net 30', weightage: 0, blocked: false, rating: 4, fleet: 0, lanes: [], rejectionPct: 0, fulfilledPct: 100, source: 'sap-lane' };
                    db.carriers.push(car); carByCode.set(r.vendor, car); carriersAdded++;
                }
                if (!car) { skipped.push(`${r.route || '?'} (${r.vendor || 'no vendor'}: transporter not in SAP vendor master)`); continue; }
                if (!(r.rate > 0)) { skipped.push(`${r.route || '?'} (${r.vendor}: no rate)`); continue; }
                const from = locFor(r.fromLoc), to = locFor(r.toLoc);
                if (!from || !to) { skipped.push(`${r.route || '?'} ${r.routeText || ''} (route has no start/end point in SAP)`.replace(/\s+/g, ' ')); continue; }
                if (from === to) { skipped.push(`${r.route} ${r.routeText || ''} (local route: start and end are the same point)`.replace(/\s+/g, ' ')); continue; }
                const vehicleType = isTruck(r.sapVehicle) ? r.sapVehicle : '';
                if (vehicleType && !db.vehicleTypes.some((v) => v.code === vehicleType) && capKg(vehicleType) > 0) {
                    db.vehicleTypes.push({ code: vehicleType, name: r.vehicleText || vehicleType, maxWeightKg: capKg(vehicleType), maxVolumeM3: 0, source: 'sap' }); vtAdded++;
                }
                const key = `${from}|${to}`;
                const e = by.get(key) || { fromLocId: from, toLocId: to, distanceKm: r.distanceKm, transitH: r.transitH, sapRoutes: [], rows: new Map() };
                if (r.route && !e.sapRoutes.includes(r.route)) e.sapRoutes.push(r.route);
                if (!e.distanceKm && r.distanceKm) e.distanceKm = r.distanceKm;
                if (!e.transitH && r.transitH) e.transitH = r.transitH;
                // kept small: the whole document travels to every browser; texts go once into db.sapTexts
                if (r.sapVehicle && r.vehicleText) texts.vehicles[r.sapVehicle] = r.vehicleText;
                if (r.shippingType && r.shippingText) texts.shipping[r.shippingType] = r.shippingText;
                const v = { carrierId: car.id, priority: 0, rate: r.rate, ...(r.currency !== 'INR' ? { currency: r.currency } : {}), per: r.perUnit, ...(r.perQty !== 1 ? { perQty: r.perQty } : {}), ...(vehicleType ? { vehicleType } : {}), sapVehicle: r.sapVehicle,
                    rateBasis: r.rateBasis, shippingType: r.shippingType, sdabw: r.sdabw, shtyp: r.shtyp, route: r.route, condTable: r.condTable, condRecord: r.condRecord, source: 'sap' };
                // one rate per transporter and mode; A973 (route + mode) wins over A964 (also needs transit days) and A972 (no shipping type)
                const mk = [car.id, r.sapVehicle, r.rateBasis, r.shippingType, r.sdabw, r.shtyp].join('|');
                const cur = e.rows.get(mk);
                if (!cur || (PREF[v.condTable] ?? 9) < (PREF[cur.condTable] ?? 9) || ((PREF[v.condTable] ?? 9) === (PREF[cur.condTable] ?? 9) && v.rate < cur.rate)) e.rows.set(mk, v);
                by.set(key, e);
            }
            db.sapTexts = { vehicles: { ...((db.sapTexts || {}).vehicles || {}), ...texts.vehicles }, shipping: { ...((db.sapTexts || {}).shipping || {}), ...texts.shipping } };
            let rates = 0;
            for (const e of by.values()) {
                const lid = `LN-${e.fromLocId}-${e.toLocId}`, i = db.lanes.findIndex((l) => l.id === lid);
                const manual = i >= 0 ? (db.lanes[i].vendors || []).filter((v) => v.source !== 'sap') : [];
                const sapRows = [...e.rows.values()].sort((a, b) => [a.sapVehicle, a.rateBasis, a.shippingType, a.sdabw].join('|').localeCompare([b.sapVehicle, b.rateBasis, b.shippingType, b.sdabw].join('|')) || a.rate - b.rate);
                let grp = '', n = 0;
                for (const v of sapRows) { const g = [v.sapVehicle, v.rateBasis, v.shippingType, v.sdabw].join('|'); n = g === grp ? n + 1 : 1; grp = g; v.priority = n; }
                rates += sapRows.length;
                const row = { id: lid, fromLocId: e.fromLocId, toLocId: e.toLocId, distanceKm: e.distanceKm, transitH: e.transitH, sapRoutes: e.sapRoutes, vendors: [...manual, ...sapRows], syncedAt: iso(now) };
                if (i >= 0) db.lanes[i] = row; else db.lanes.push(row);
            }
            // E-mail of the transporters on the lanes from the A964 freight-condition CDS (vendor master default address). Vendors outside account group ZTRP never come through
            // syncMasters, so their mail address would stay empty. SAP wins over a typed address, an existing address is never blanked, a failure here never fails the sync.
            let emailsFromSap = 0, emailWarning = '';
            try {
                const onLanes = new Set(rows.map((r) => r.vendor).filter(Boolean));
                const mail = new Map();
                if (typeof deps.sap.freightConditions === 'function') {
                    for (let skip = 0; skip < 50000; skip += 5000) {
                        const page = await deps.sap.freightConditions({ condType: 'ZB00', top: 5000, skip });
                        if (!page || page.simulated) break;
                        for (const f of page.rows) if (f.vendor && onLanes.has(f.vendor) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(f.vendorEmail || '').trim()) && !mail.has(f.vendor)) mail.set(f.vendor, String(f.vendorEmail).trim().toLowerCase());
                        if (page.rows.length < 5000) break;
                    }
                }
                for (const [code, m] of mail) { const car = carByCode.get(code); if (car && car.email !== m) { car.email = m; car.emailSource = 'sap'; emailsFromSap++; } }
            } catch (e) { emailWarning = `E-mail addresses were not read from SAP: ${e.message}`; }
            return { emailsFromSap, ...(emailWarning ? { emailWarning } : {}), lanes: by.size, rates, locationsAdded: locsAdded, vehicleTypesAdded: vtAdded, carriersAdded, skippedCount: skipped.length, skipped: [...new Set(skipped)].slice(0, 50) };
        },

        /* ---------------- Billing invoices on the trip vehicle (replaces Instavans / ZSMART_VEH) ----------------
           Parallel run: SAP keeps them in ZTMS_TRIP_VEH / ZTMS_TRIP_INV only; the Instavans tables are written by SAP only after the cutover
           switch (TVARVC ZTMS_INSTA_WRITE). The SAP key is TT-<sin> so it can never clash with an Instavans SIN. No mail is sent. */

        /** Billing documents of the linked deliveries (not saved): what the depot would put on the vehicle. */
        async findTripInvoices(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin);
            if (isVendor(u)) fail('Invoices are put on the vehicle by the depot.', 403);
            const dl = (s.deliveries || []).map((d) => d.no);
            if (!dl.length) fail('Link the deliveries first, or enter the billing numbers.', 409);
            const r = await deps.sap.tripInvoices({ deliveries: dl });
            if (r.simulated) fail('SAP is not connected, so billing documents cannot be looked up.', 503);
            return { rows: r.rows };
        },

        /** Put the vehicle's complete invoice list on the trip and write it to SAP. The list replaces the previous one (removed ones are flagged in SAP). */
        async setTripInvoices(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin);
            if (isVendor(u)) fail('Invoices are put on the vehicle by the depot.', 403);
            if (s.status === 'Cancelled') fail('This trip is cancelled.', 409);
            if (!s.vehicleNo || s.vehicleNo === '—') fail('Assign the vehicle first.', 409);
            const nos = [...new Set((Array.isArray(c.invoices) ? c.invoices : []).map((x) => str(x, 12).replace(/^0+/, '')))].filter(Boolean);
            if (nos.length > 50 || nos.some((x) => !/^\d{6,10}$/.test(x))) fail('Enter up to 50 billing document numbers (digits only).');
            for (const o of db.shipments) if (o.sin !== s.sin && o.status !== 'Cancelled') for (const i of o.invoices || []) if (nos.includes(i.no)) fail(`Billing document ${i.no} is already on trip ${o.sin} (${o.vehicleNo}).`, 409);
            const plant = str(c.plant, 4).toUpperCase() || (s.invoices && s.invoices[0] && s.invoices[0].plant) || ((s.deliveries || []).find((d) => d.plant) || {}).plant || '';
            let rows = [];
            if (nos.length) {
                const r = await deps.sap.tripInvoices({ billing: nos, plant });
                if (r.simulated) fail('SAP is not connected, so billing documents cannot be checked.', 503);
                const noEwb = [];
                for (const no of nos) {
                    const x = r.rows.find((y) => y.no.replace(/^0+/, '') === no) || fail(`Billing document ${no} was not found in SAP.`, 404);
                    if (x.message) fail(x.message, 409);
                    if (x.ttSin && x.ttSin !== sapSinOf(s)) fail(`Billing document ${no} is already on Logistic Hub vehicle ${x.ttVehicle} (${x.ttSin}).`, 409);
                    const kept = (s.invoices || []).find((i) => i.no === no && i.ewbManual && !ewbProblem(i, now));
                    const man = c.manualEway && c.manualEway[no];
                    let pr = ewbProblem(x, now), ef = ewbFields(x);
                    if (pr && man) { ef = manualEwb(fail, man, s, u, now); pr = ''; } else if (pr && kept) { ef = { ...ewbFields(kept), ewbManual: true, ewbManualBy: kept.ewbManualBy }; pr = ''; }
                    if (pr) noEwb.push(`${no} ${pr}`);
                    rows.push({ no, plant: x.plant, date: x.date, customer: x.customerName || x.customer, cases: x.cases, value: x.value, currency: x.currency, grossKg: x.grossKg, netKg: x.netKg, ...ef,
                        ...(x.instaSin ? { instavans: { sin: x.instaSin, vehicle: x.instaVehicle } } : {}) });
                }
                // the e-way bill number is mandatory: the invoice goes on the vehicle (and against its order) only with an active, unexpired e-way bill from ZEWAY_BILL_LOG
                if (noEwb.length) fail(`The e-way bill is mandatory. ${noEwb.join('; ')}. If SAP cannot give it, enter the e-way bill number and valid-till date by hand.`, 409);
            }
            const before = (s.invoices || []).map((i) => i.no);
            s.invoices = rows;
            s.invoicePlant = rows[0] ? rows[0].plant : plant;
            syncTripEway(s);
            log(s, now, u.name, `Invoices on vehicle: ${nos.length ? rows.map((i) => `${i.no} (E-way ${i.ewbNo})`).join(', ') : 'none'}${before.length ? ` (was ${before.join(', ')})` : ''}`);
            const sap = await pushVehicle(s, deps, now);
            return { count: rows.length, sap };
        },

        /** Fallback: the depot gives the e-way bill of an invoice by hand when SAP (ZEWAY_BILL_LOG) has none. A later refresh from SAP replaces it when SAP has an active bill. */
        async setManualEway(db, c, u, now) {
            ensure(db);
            const s = tripFor(db, u, c.sin);
            if (isVendor(u)) fail('Only the depot or HO can do this.', 403);
            const no = String(c.invoiceNo || '').replace(/^0+/, '');
            const i = (s.invoices || []).find((x) => x.no === no) || fail('That invoice is not on this vehicle.', 404);
            Object.assign(i, manualEwb(fail, c, s, u, now));
            syncTripEway(s);
            log(s, now, u.name, `E-way bill ${i.ewbNo} for invoice ${i.no} entered by hand`);
            return { invoice: i.no };
        },

        /** Re-read the e-way bills of the invoices on the vehicle from SAP (ZEWAY_BILL_LOG): picks up a bill generated later, a vehicle update, an extension or a cancellation. */
        async refreshTripEway(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin);
            if (isVendor(u)) fail('Only the depot or HO can do this.', 403);
            const inv = s.invoices || [];
            if (!inv.length) fail('There are no invoices on this vehicle.', 409);
            const r = await deps.sap.tripInvoices({ billing: inv.map((i) => i.no), plant: s.invoicePlant || inv[0].plant || '' });
            if (r.simulated) fail('SAP is not connected, so the e-way bills cannot be read.', 503);
            const problems = [];
            for (const i of inv) {
                const x = r.rows.find((y) => y.no.replace(/^0+/, '') === i.no);
                if (x && !(i.ewbManual && ewbProblem(x, now))) { Object.assign(i, ewbFields(x)); delete i.ewbManual; delete i.ewbManualBy; }
                const pr = ewbProblem(i, now); if (pr) problems.push({ no: i.no, problem: pr });
            }
            syncTripEway(s);
            log(s, now, u.name, `E-way bills refreshed from SAP${problems.length ? `: ${problems.map((p) => `${p.no} ${p.problem}`).join('; ')}` : ''}`);
            return { count: inv.length, problems };
        },

        /* ---------------- PO process in SAP, step by step (OBD -> shipment -> invoice), linked to the trip ----------------
           The trip belongs to an indent raised for an STO PO (indent.poRef). Each step runs SAP's own BAPI through ZCL_TMS_PROC; "test" runs it and rolls it back (nothing is kept).
           Shipment costing and the SES are made by SAP's existing enhancements; refreshPoStatus only reads them back. */

        /** Create the outbound delivery (OBD) of this trip from the PO. The PO quantity is shared between the trips of the indent: the last trip without an OBD takes what is left,
            the others an equal part (whole pieces); c.items [{ item, qty }] overrides. */
        async createObd(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'create the delivery');
            inSeq(s, 'obd', now);
            const { po } = await poOf(db, s, deps);
            if (s.status !== 'Assigned') fail('The OBD is created once the transporter has allocated the truck (trip status Assigned), before departure.', 409);
            if (s.obd && !c.test) fail(`OBD ${s.obd.number} already exists for this trip.`, 409);
            const sibs = db.shipments.filter((x) => x.indentId === s.indentId && x.status !== 'Cancelled').sort((a, b) => String(a.sin).localeCompare(String(b.sin)));
            const pending = sibs.filter((x) => !x.obd), pos = pending.findIndex((x) => x.sin === s.sin), last = pos === pending.length - 1 || pending.length <= 1;
            const items = po.items.map((it, k) => {
                const no = String((k + 1) * 10), used = sibs.filter((x) => x.obd && x.sin !== s.sin).reduce((a, x) => a + (((x.obd.items || []).find((i) => i.item === no) || {}).qty || 0), 0), left = Math.max(0, it.qty - used);
                const given = Array.isArray(c.items) ? c.items.find((i) => String(i.item) === no || String(i.item) === String(k + 1)) : null;
                const qty = given ? Math.round(Number(given.qty)) : last ? left : Math.floor(left / Math.max(1, pending.length));
                if (given && (!Number.isFinite(qty) || qty < 0 || qty > left)) fail(`Item ${no}: quantity must be between 0 and ${left} (what is left of the PO).`);
                return { item: no, matnr: it.matnr, desc: it.desc, qty, left };
            }).filter((i) => i.qty > 0);
            if (!items.length) fail('Nothing is left of the PO to put on this truck.', 409);
            let r; try { r = await deps.sap.poStep({ step: 'OBD', ref: s.sin, params: { po: po.poNumber, items: items.map((i) => ({ item: i.item, qty: i.qty })) }, test: !!c.test }); } catch (e) { fail(e.message, 409); }
            if (c.test) return { test: true, message: r.message, items };
            const no = String((r.result && r.result.delivery) || '').trim();
            if (!no) fail('SAP did not return a delivery number.', 502);
            s.obd = { number: no, items: items.map((i) => ({ item: i.item, matnr: i.matnr, qty: i.qty })), shipPoint: (r.result && r.result.shipPoint) || '', at: iso(now), by: u.name };
            log(s, now, u.name, `OBD ${no} created from PO ${po.poNumber} (${items.length} item(s), ${items.reduce((a, i) => a + i.qty, 0)} pcs)`);
            // link the delivery to the trip like "Link deliveries" does, so loading check, invoices and tracking work from it
            let linked = false;
            try {
                const d = await deps.sap.deliveries([no]);
                if (!d.simulated && d.rows && d.rows[0]) { s.deliveries = [{ ...d.rows[0], source: 'sap' }]; s.loading = undefined; linked = true; }
            } catch { /* the OBD exists; the depot can link it by hand */ }
            return { delivery: no, items, message: r.message, linked };
        },

        /** Create the SAP shipment (VT01N) for this trip's OBD: type ZSD1, route of the delivery, the transporter and the vehicle. */
        async createSapShipment(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'create the shipment');
            inSeq(s, 'shipment', now);
            await poOf(db, s, deps);
            const dels = [...new Set([s.obd && s.obd.number, ...(s.deliveries || []).map((d) => d.no)].filter(Boolean))];
            if (!dels.length) fail('Create the OBD first (or assign the OBD(s) of this truck).', 409);
            if ((s.sapShipment || s.eccShipmentNo) && !c.test) fail(`Shipment ${(s.sapShipment && s.sapShipment.number) || s.eccShipmentNo} already exists for this trip.`, 409);
            const car = db.carriers.find((x) => x.id === s.carrierId) || fail('The transporter of this trip is unknown.', 409);
            if (!s.vehicleNo || s.vehicleNo === '—') fail('Assign the vehicle first.', 409);
            let r; try { r = await deps.sap.poStep({ step: 'SHIPMENT', ref: s.sin, params: { deliveries: dels, carrier: car.code, vehicle: s.vehicleNo, ext1: `TT-${s.sin}` }, test: !!c.test }); } catch (e) { fail(e.message, 409); }
            if (c.test) return { test: true, message: r.message };
            const no = String((r.result && r.result.shipment) || '').trim();
            if (!no) fail('SAP did not return a shipment number.', 502);
            s.sapShipment = { number: no, route: (r.result && r.result.route) || '', deliveries: dels, at: iso(now), by: u.name }; s.eccShipmentNo = s.eccShipmentNo || no;
            log(s, now, u.name, `SAP shipment ${no} created for ${dels.length > 1 ? `OBDs ${dels.join(', ')}` : `OBD ${dels[0]}`}`);
            return { shipment: no, message: r.message };
        },

        /** Post the goods issue (PGI) of every OBD on this truck, from Logistic Hub (WS_DELIVERY_UPDATE in SAP). test = SAP checks it and rolls it back. A delivery that is already issued counts as done.
            If the first deliveries are posted and a later one is refused, the posted ones are kept on the trip and the refusal is returned as `error` (SAP cannot undo a posted issue from here). */
        async postPgi(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'post the goods issue');
            inSeq(s, 'pgi', now);
            await poOf(db, s, deps);
            const dels = [...new Set([s.obd && s.obd.number, ...(s.deliveries || []).map((d) => d.no)].filter(Boolean))];
            if (!dels.length) fail('Create the OBD first (or assign the OBD(s) of this truck).', 409);
            if (s.departedAt || ['In Transit', 'At Delivery', 'Completed', 'Cancelled'].includes(s.status)) fail('The truck has already left: goods issue is posted before departure.', 409);
            const done = [], msgs = []; let error = '';
            for (const d of dels) {
                if (!c.test && s.pgi && (s.pgi.deliveries || []).some((x) => x.delivery === d)) { done.push((s.pgi.deliveries || []).find((x) => x.delivery === d)); continue; }
                let r;
                try { r = await deps.sap.poStep({ step: 'PGI', ref: `${s.sin}-${d}`.slice(0, 30), params: { delivery: d }, test: !!c.test }); }
                catch (e) { error = `Delivery ${d}: ${e.message}`; break; }
                msgs.push(r.message);
                if (!c.test) done.push({ delivery: d, date: String((r.result && r.result.goodsIssueDate) || '').replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3'), existing: !!(r.result && r.result.existing) });
            }
            if (c.test) { if (error) fail(error, 409); return { test: true, message: msgs.join(' | ') }; }
            if (!done.length) fail(error || 'The goods issue was not posted.', 409);
            s.pgi = { deliveries: done, complete: done.length === dels.length, at: iso(now), by: u.name };
            log(s, now, u.name, `Goods issue posted for ${done.map((x) => x.delivery).join(', ')}${error ? `; refused: ${error}` : ''}`);
            if (s.pgi.complete) notify(db, now, 'info', `Goods issued for trip ${s.sin} (${s.vehicleNo}): ${dels.join(', ')}`);
            // read the SAP side back so the dashboard shows "Loaded (PGI)" at once (best effort)
            try { const { po } = await poOf(db, s, deps); const rr = await deps.sap.poStep({ step: 'STATUS', ref: s.sin, params: { po: po.poNumber, delivery: dels[0], shipment: (s.sapShipment && s.sapShipment.number) || s.eccShipmentNo || '' } }); s.sapStatus = { ...(rr.result || {}), at: iso(now) }; } catch { /* the status button reads it again */ }
            return { pgi: s.pgi, ...(error ? { error } : {}), message: msgs.join(' | ') };
        },

        /** Create the invoice (billing document) from the OBD. The e-way bill follows in ZEWAY_BILL_LOG; the invoice goes on the vehicle (with its e-way bill) afterwards. */
        async createBilling(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'create the invoice');
            inSeq(s, 'invoice', now);
            await poOf(db, s, deps);
            const dels = [...new Set([s.obd && s.obd.number, ...(s.deliveries || []).map((d) => d.no)].filter(Boolean))];
            if (!dels.length) fail('Create the OBD first (or assign the OBD(s) of this truck).', 409);
            if (s.billing && !c.test) fail(`Billing document ${s.billing.number} already exists for this trip.`, 409);
            const made = [], msgs = [];
            for (const d of dels) {       // one invoice per delivery
                let r; try { r = await deps.sap.poStep({ step: 'BILLING', ref: `${s.sin}-${d}`.slice(0, 30), params: { delivery: d }, test: !!c.test }); } catch (e) { fail(`Delivery ${d}: ${e.message}`, 409); }
                msgs.push(r.message);
                if (!c.test) { const no = String((r.result && r.result.billing) || '').trim(); if (!no) fail(`SAP did not return a billing document for delivery ${d}.`, 502); made.push({ no, type: (r.result && r.result.billingType) || '', existing: !!(r.result && r.result.existing) }); }
            }
            if (c.test) return { test: true, message: msgs.join(' | ') };
            s.billing = { number: made[0].no, numbers: made.map((m) => m.no), type: made[0].type, existing: made.every((m) => m.existing), at: iso(now), by: u.name };
            log(s, now, u.name, `Billing document(s) ${made.map((m) => m.no).join(', ')} ${s.billing.existing ? 'found' : 'created'} for OBD(s) ${dels.join(', ')}`);
            return { billing: made.map((m) => m.no).join(', '), message: msgs.join(' | ') };
        },

        /** Prepare the dispatch notice to the transporter (after the goods issue). Only recorded on the trip: it is sent when mail is switched on, never by this command. */
        intimateTransporter(db, c, u, now) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'inform the transporter');
            inSeq(s, 'intimate', now);
            if (!(s.pgi && s.pgi.complete) && !(s.sapStatus && s.sapStatus.delivery && s.sapStatus.delivery.goodsIssued)) fail('Post the goods issue first.', 409);
            const car = (db.carriers || []).find((x) => x.id === s.carrierId) || {};
            const dels = [...new Set([s.obd && s.obd.number, ...(s.deliveries || []).map((d) => d.no)].filter(Boolean))];
            const invoices = (s.invoices || []).map((i) => i.no || i.invoiceNo).filter(Boolean);
            s.transporterNotice = { to: car.email || '', carrier: car.name || '', subject: `Dispatch ${s.sin}: vehicle ${s.vehicleNo || ''} loaded`, sent: false, simulated: true, preparedAt: iso(now), by: u.name,
                text: [`Vehicle ${s.vehicleNo || '-'} (trip ${s.sin}) is loaded and the goods issue is posted.`, dels.length ? `Delivery: ${dels.join(', ')}` : '', s.billing && s.billing.number ? `Billing: ${s.billing.number}` : '', invoices.length ? `Invoice(s): ${invoices.join(', ')}` : '', 'Please report the departure and keep the e-way bill with the vehicle.'].filter(Boolean).join('\n') };
            log(s, now, u.name, `Dispatch notice to the transporter prepared${car.email ? ` for ${car.email}` : ' (no e-mail address on the carrier)'}; not sent`);
            return { notice: s.transporterNotice };
        },

        /** Open OBDs of this truck's dispatch plant (not on a shipment, goods not issued) that can still be put on it, including earlier ones. */
        async findOpenObd(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'look at open deliveries');
            const { po } = await poOf(db, s, deps);
            let r; try { r = await deps.sap.poStep({ step: 'OPENOBD', ref: s.sin, params: { plant: po.from, days: Math.min(60, Math.max(1, Number(c.days) || 30)) } }); } catch (e) { fail(e.message, 409); }
            const taken = new Map(); for (const o of db.shipments) if (o.sin !== s.sin && !['Completed', 'Cancelled'].includes(o.status)) for (const d of o.deliveries || []) taken.set(String(d.no).replace(/^0+/, ''), o.sin);
            const mine = new Set((s.deliveries || []).map((d) => String(d.no).replace(/^0+/, '')));
            const rows = ((r.result && r.result.deliveries) || []).map((d) => ({ ...d, delivery: String(d.delivery).replace(/^0+/, ''), onTrip: taken.get(String(d.delivery).replace(/^0+/, '')) || '', mine: mine.has(String(d.delivery).replace(/^0+/, '')) }));
            return { plant: po.from, rows };
        },

        /** What goes on this truck, line by line from its deliveries (SAP): material, batch, quantity, cases and weight. Kept on the trip for the loading sheet. */
        async loadList(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'read the loading list');
            const dels = [...new Set([s.obd && s.obd.number, ...(s.deliveries || []).map((d) => d.no)].filter(Boolean))];
            if (!dels.length) fail('Put an OBD on this truck first.', 409);
            let r; try { r = await deps.sap.poStep({ step: 'LOADLIST', ref: s.sin, params: { deliveries: dels } }); } catch (e) { fail(e.message, 409); }
            const lines = ((r.result && r.result.lines) || []).map((l) => ({ delivery: String(l.delivery).replace(/^0+/, ''), item: String(l.item), matnr: String(l.matnr), desc: String(l.desc || ''), batch: String(l.batch || ''), qty: Number(l.qty) || 0, uom: String(l.uom || ''), cases: Math.round((Number(l.cases) || 0) * 100) / 100, kg: Math.round((Number(l.kg) || 0) * 10) / 10 }));
            s.loadList = { lines, at: iso(now), by: u.name };
            return { lines, totals: { qty: lines.reduce((a, l) => a + l.qty, 0), cases: Math.round(lines.reduce((a, l) => a + l.cases, 0) * 100) / 100, kg: Math.round(lines.reduce((a, l) => a + l.kg, 0) * 10) / 10 } };
        },

        /** The Load Optimizer result for this truck (kept for the loading sheet the labourers use). */
        saveLoadPlan(db, c, u, now) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'save the load plan');
            const p = c.plan || {}, n = (v, max = 1e7) => { const x = Number(v); return Number.isFinite(x) ? Math.min(max, Math.max(0, x)) : 0; };
            s.loadPlan = { truck: { lengthCm: n(p.truck && p.truck.lengthCm), widthCm: n(p.truck && p.truck.widthCm), heightCm: n(p.truck && p.truck.heightCm), maxWeightKg: n(p.truck && p.truck.maxWeightKg) },
                utilizationPct: n(p.utilizationPct, 100), weightKg: n(p.weightKg), weightPct: n(p.weightPct, 1000), cartonsPlaced: n(p.cartonsPlaced), cartonsRequested: n(p.cartonsRequested), status: str(p.status, 20),
                frontSharePct: n(p.frontSharePct, 100), rearSharePct: n(p.rearSharePct, 100),
                byType: (Array.isArray(p.byType) ? p.byType : []).slice(0, 60).map((t) => ({ name: str(t.name, 80), requested: n(t.requested), placed: n(t.placed), weightKg: n(t.weightKg), reason: str(t.reason, 12) })), savedAt: iso(now), by: u.name };
            log(s, now, u.name, `Load plan saved (${s.loadPlan.cartonsPlaced}/${s.loadPlan.cartonsRequested} cartons, ${Math.round(s.loadPlan.utilizationPct)}% volume)`);
            return { loadPlan: s.loadPlan };
        },

        /** Read the SAP side of this trip's PO: goods receipt, delivery, shipment, invoice, shipment cost and SES. Also picks up documents the depot made in SAP itself. */
        async refreshPoStatus(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin);
            if (isVendor(u)) fail('Only the depot or HO can do this.', 403);
            const { po } = await poOf(db, s, deps);
            const delivery = (s.obd && s.obd.number) || ((s.deliveries || [])[0] || {}).no || '', shipment = (s.sapShipment && s.sapShipment.number) || s.eccShipmentNo || '';
            let r; try { r = await deps.sap.poStep({ step: 'STATUS', ref: s.sin, params: { po: po.poNumber, delivery, shipment } }); } catch (e) { fail(e.message, 409); }
            const x = r.result || {};
            s.sapStatus = { ...x, at: iso(now) };
            if (x.billing && x.billing.no && !s.billing) s.billing = { number: x.billing.no, type: x.billing.type || '', existing: true, at: iso(now), by: 'SAP' };
            if (x.shipment && x.shipment.no && !s.sapShipment && !s.eccShipmentNo) { s.sapShipment = { number: x.shipment.no, route: x.shipment.route || '', at: iso(now), by: 'SAP' }; s.eccShipmentNo = x.shipment.no; }
            return { status: s.sapStatus };
        },

        /* ---------------- Detention at the dispatch point ----------------
           A trip of a released plan that has not left by the cutoff (21:00 IST) is flagged on the watch list (watchSweep). The depot then asks HO to keep the truck (detention); HO approves or rejects. */
        requestDetention(db, c, u, now) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'request detention');
            if (s.departedAt || ['In Transit', 'At Delivery', 'Completed', 'Cancelled'].includes(s.status)) fail('Detention applies to a truck that has not left the dispatch point.', 409);
            if (s.detention && s.detention.status === 'Requested') fail('A detention request is already waiting for HO.', 409);
            const reason = str(c.reason, 300); if (reason.length < 5) fail('Give the reason for keeping the truck (at least 5 characters).');
            const until = c.until ? cleanDate(c.until, 'Expected departure', now, { future: true }) : 0;
            s.detention = { status: 'Requested', reason, requestedAt: iso(now), by: u.name, ...(until ? { until: iso(until) } : {}) };
            log(s, now, u.name, `Detention requested: ${reason}${until ? ` (expected departure ${iso(until)})` : ''}`);
            notify(db, now, 'warn', `Detention approval needed: trip ${s.sin} (${s.vehicleNo}) at the dispatch point. ${reason}`);
            return { detention: s.detention };
        },
        decideDetention(db, c, u, now) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'detention.approve', 'decide on detention');
            if (!s.detention || s.detention.status !== 'Requested') fail('No detention request is waiting.', 409);
            const approve = c.approve !== false, remark = str(c.remark, 300);
            if (!approve && remark.length < 3) fail('Give a remark when rejecting.');
            Object.assign(s.detention, { status: approve ? 'Approved' : 'Rejected', decidedAt: iso(now), decidedBy: u.name, remark });
            log(s, now, u.name, `Detention ${s.detention.status.toLowerCase()}${remark ? `: ${remark}` : ''}`);
            notify(db, now, approve ? 'info' : 'crit', `Detention ${s.detention.status.toLowerCase()} for trip ${s.sin} (${s.vehicleNo})${approve ? '' : `: ${remark}. Dispatch the truck.`}`);
            return { detention: s.detention };
        },

        /** Re-send the trip vehicle to SAP (after SAP was unreachable). */
        async syncTripVehicle(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin);
            if (isVendor(u)) fail('Only the depot or HO can do this.', 403);
            if (!s.invoices || (!s.invoices.length && !s.sapVehicle)) fail('There are no invoices on this vehicle.', 409);
            const sap = await pushVehicle(s, deps, now);
            if (!sap.ok) fail(`SAP did not take it: ${sap.message}`, 502);
            return { sap };
        },

        /** Parallel run report: each billing document on a Logistic Hub or Instavans vehicle, side by side (read only). */
        async parallelCheck(db, c, u, now, deps) {
            ensure(db);
            if (isVendor(u) || !(can(u, 'report.view') || can(u, 'indent.create'))) fail('You cannot view this report.', 403);
            const r = await deps.sap.parallelCheck({ plant: str(c.plant, 4).toUpperCase(), days: Math.min(366, Math.max(1, Number(c.days) || 30)) });
            if (r.simulated) fail('SAP is not connected.', 503);
            return { rows: r.rows };
        },

        async linkDeliveries(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin);
            if (isVendor(u)) fail('Deliveries are linked by the depot.', 403);
            if (['Completed', 'Cancelled'].includes(s.status)) fail('This trip is closed.', 409);
            const nos = [...new Set((Array.isArray(c.deliveries) ? c.deliveries : []).map((x) => str(x, 12)))].filter(Boolean);
            if (!nos.length || nos.length > 50 || nos.some((x) => !/^\d{6,12}$/.test(x))) fail('Enter 1 to 50 delivery numbers (digits only).');
            for (const o of db.shipments) if (o.sin !== s.sin && !['Completed', 'Cancelled'].includes(o.status)) for (const d of o.deliveries || []) if (nos.includes(d.no)) fail(`Delivery ${d.no} is already on trip ${o.sin}.`, 409);
            const r = await deps.sap.deliveries(nos);
            let rows;
            if (r.simulated) {
                const man = Array.isArray(c.manual) ? c.manual : [];
                rows = nos.map((no) => { const m = man.find((x) => str(x.no, 12) === no) || fail(`SAP is not connected: enter cartons, weight and volume for delivery ${no}.`); return { no, shipTo: str(m.shipTo, 60), cartons: num(m.cartons, 'Cartons', { max: 1e6 }), weightKg: num(m.weightKg, 'Weight (kg)', { max: 1e6 }), volumeM3: num(m.volumeM3, 'Volume (m3)', { max: 1e4 }), source: 'manual' }; });
            } else {
                rows = nos.map((no) => { const x = r.rows.find((y) => y.no === no) || fail(`Delivery ${no} was not found in SAP.`, 404); return { ...x, source: 'sap' }; });
            }
            s.deliveries = rows; s.loading = undefined;
            log(s, now, u.name, `Deliveries linked: ${nos.join(', ')}`);
            return { count: rows.length, source: rows[0].source };
        },

        /** Re-read the carton count, weight and volume of the trip's linked deliveries from SAP (the trip keeps a snapshot taken when they were linked). Keeps the loading check. */
        async refreshDeliveries(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin);
            if (isVendor(u)) fail('Deliveries are refreshed by the depot.', 403);
            const nos = (s.deliveries || []).filter((d) => d.source === 'sap').map((d) => d.no);
            if (!nos.length) fail('No SAP deliveries are linked to this trip.', 409);
            const r = await deps.sap.deliveries(nos);
            if (r.simulated) fail('SAP is not connected.', 503);
            let n = 0;
            for (const d of s.deliveries) { const x = r.rows.find((y) => y.no === d.no); if (x) { Object.assign(d, { cartons: x.cartons, weightKg: x.weightKg, volumeM3: x.volumeM3, plant: x.plant || d.plant, shipTo: x.shipTo || d.shipTo }); n++; } }
            log(s, now, u.name, `Deliveries refreshed from SAP: ${nos.join(', ')}`);
            return { count: n, cartons: s.deliveries.reduce((a, d) => a + (d.cartons || 0), 0) };
        },

        /** Attach the ECC shipment (found via the deliveries / VTTP) and read its cost. Safe to repeat: it refreshes the cost. */
        async linkShipment(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin);
            if (isVendor(u)) fail('The ECC shipment is linked by the depot or HO.', 403);
            const no = str(c.eccShipmentNo, 12);
            if (!/^\d{6,12}$/.test(no)) fail('Enter the ECC shipment number (digits only).');
            if (db.shipments.some((o) => o.sin !== s.sin && o.eccShipmentNo === no && o.status !== 'Cancelled')) fail(`ECC shipment ${no} is already linked to another trip.`, 409);
            const r = await deps.sap.shipment(no);
            let cost, source = 'sap';
            if (r.simulated) {
                need(u, 'indent.override', 'enter an ECC cost by hand');
                cost = { net: num(c.manualNet, 'Shipment cost', { min: 1, max: 1e8 }), tax: num(c.manualTax ?? 0, 'Tax', { max: 1e8 }), currency: 'INR', status: 'manual' }; source = 'manual';
            } else {
                const car = db.carriers.find((x) => x.id === s.carrierId);
                if (r.serviceAgent && car && r.serviceAgent !== car.code) fail(`ECC shipment ${no} belongs to transporter ${r.serviceAgent}, not ${car.name} (${car.code}).`, 409);
                const mine = (s.deliveries || []).map((d) => d.no);
                if (mine.length && r.deliveries && r.deliveries.length && !mine.every((d) => r.deliveries.includes(d))) fail('The linked deliveries are not all on that ECC shipment.', 409);
                if (!r.cost || !(r.cost.net > 0)) fail('SAP has no shipment cost for that shipment yet.', 409);
                cost = { net: r.cost.net, tax: r.cost.tax || 0, currency: r.cost.currency || 'INR', status: r.cost.status || '' };
            }
            s.eccShipmentNo = no; s.eccCost = { ...cost, at: iso(now), source };
            log(s, now, u.name, `ECC shipment ${no} linked (cost ${cost.net + cost.tax} ${cost.currency}, ${source})`);
            return { cost: s.eccCost };
        },

        /** Capacity check: utilisation = max(weight %, volume %). Below the threshold needs a reason and depot-head approval; above 100 % needs HO. */
        loadingCheck(db, c, u, now) {
            ensure(db);
            const s = tripFor(db, u, c.sin);
            if (isVendor(u)) fail('The loading check is done by the depot.', 403);
            if (!s.deliveries || !s.deliveries.length) fail('Link the deliveries first.', 409);
            inSeq(s, 'shipment', now);   // the load check needs the truck and the OBD; the shipment may follow it
            if (!['Assigned', 'Towards Pickup', 'At Pickup'].includes(s.status)) fail('The loading check applies before departure, once a vehicle is assigned.', 409);
            const vt = db.vehicleTypes.find((v) => v.code === s.vehicleType) || fail(`Vehicle type ${s.vehicleType} has no capacity set; add it under Settings.`, 409);
            const w = s.deliveries.reduce((a, d) => a + d.weightKg, 0), v = s.deliveries.reduce((a, d) => a + d.volumeM3, 0);
            const wPct = (w / vt.maxWeightKg) * 100, vPct = vt.maxVolumeM3 > 0 ? (v / vt.maxVolumeM3) * 100 : 0, eff = Math.max(wPct, vPct); // volume not set (SAP vehicle types): weight only
            const min = db.settings.capacityMinPct, reason = str(c.reason, 300);
            let approval = 'NotNeeded', approvedBy;
            if (eff > 100) {
                if (!can(u, 'indent.override')) fail(`The load is ${eff.toFixed(0)}% of the vehicle; over 100% can only be released by HO.`, 403);
                if (reason.length < 5) fail('Give the reason for sending an overloaded vehicle.');
                approval = 'Approved'; approvedBy = u.name;
            }
            // under the minimum is recorded (belowMin) but needs neither a reason nor approval: the depot may send a short load
            s.loading = { weightKg: w, volumeM3: v, weightPct: Math.round(wPct * 10) / 10, volumePct: Math.round(vPct * 10) / 10, effectivePct: Math.round(eff * 10) / 10, minPct: min, belowMin: eff < min, reason, approval, approvedBy, at: iso(now), by: u.name };
            log(s, now, u.name, `Loading check ${s.loading.effectivePct}% (${eff < min ? 'below the minimum, allowed' : approval === 'NotNeeded' ? 'ok' : approval})`);
            if (approval === 'Pending') notify(db, now, 'warn', `${s.sin}: loaded at ${s.loading.effectivePct}% - depot head approval needed`);
            return { loading: s.loading };
        },
        approveLoading(db, c, u, now) {
            staffOnly(u, 'loading.approve', 'approve under-loaded vehicles');
            const s = shipOf(db, c.sin); sees(u, s);
            if (!s.loading || s.loading.approval !== 'Pending') fail('There is no loading approval pending on this trip.', 409);
            if (c.approve === false && !str(c.remark, 200)) fail('Give a remark when rejecting.');
            s.loading.approval = c.approve === false ? 'Rejected' : 'Approved'; s.loading.approvedBy = u.name;
            log(s, now, u.name, `Loading ${s.loading.approval.toLowerCase()}${c.remark ? `: ${str(c.remark, 200)}` : ''}`);
            return {};
        },

        /** Vendor (own carrier) or depot assigns vehicle and driver. Consent is mandatory; documents are checked through ULIP. Allowed again before departure (vehicle replaced). */
        async vendorAssign(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin);
            if (!['Accepted', 'Assigned'].includes(s.status) || s.departedAt) fail('A vehicle can only be set before departure.', 409);
            const veh = str(c.vehicleNo, 15).toUpperCase().replace(/[\s-]+/g, '');
            if (!/^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{3,4}$/.test(veh)) fail('Enter a valid vehicle registration number, for example AS01AB1234.');
            const phone = str(c.phone, 15).replace(/\D/g, '').slice(-10);
            if (!/^[6-9]\d{9}$/.test(phone)) fail('Enter a valid 10-digit driver mobile number.');
            const driver = str(c.driver, 60) || fail('Driver name is required.');
            if (c.driverConsent !== true) fail('The driver must consent to tracking before the vehicle can be assigned.');
            if (db.shipments.some((x) => x.sin !== s.sin && x.vehicleNo === veh && LIVE.concat('Assigned').includes(x.status))) fail(`Vehicle ${veh} is already on another live trip.`, 409);
            const v = await deps.ulip.validateVehicle(veh, { phone });
            if (!v.ok) fail(`Vehicle documents failed the ULIP check: ${(v.issues || []).join('; ') || 'not valid'}.`, 422);
            const replaced = s.status === 'Assigned' && s.vehicleNo !== veh;
            Object.assign(s, { status: 'Assigned', vehicleNo: veh, driver, phone, lr: s.lr || '', driverConsent: { at: iso(now), by: u.name, version: db.settings.consentVersion || 'v1' }, ulipCheck: { ok: true, simulated: !!v.simulated, at: iso(now), details: v.details || {} } });
            if (replaced) s.loading = undefined;
            log(s, now, u.name, `${replaced ? 'Vehicle replaced with' : 'Vehicle'} ${veh}, driver ${driver}${v.simulated ? ' (ULIP simulated)' : ' (ULIP verified)'}`);
            const ind = db.indents.find((x) => x.id === s.indentId); if (ind) ind.status = 'Vehicle Assigned';
            return { ulip: { simulated: !!v.simulated, details: v.details || {} } };
        },

        /** Departure: LR (unique per vendor), seal, optional photo. Needs a passed (or approved) loading check. Starts tracking and issues the recipient link. */
        async vendorDepart(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin);
            if (s.status !== 'Assigned') fail('Only a trip with an assigned vehicle can depart.', 409);
            if (!s.loading) fail('Do the loading check before departure.', 409);
            if (!['NotNeeded', 'Approved'].includes(s.loading.approval)) fail(`The loading check is ${s.loading.approval.toLowerCase()}; departure is blocked.`, 409);
            // an indent trip leaves only with its invoice(s) on the vehicle, each with an active e-way bill (TMS_EWAY_AT_DEPARTURE=off lifts this)
            if (s.indentId && process.env.TMS_EWAY_AT_DEPARTURE !== 'off') {
                const invs = s.invoices || [];
                if (!invs.length) fail('Put the billing invoice(s) on this vehicle first. The e-way bill number is mandatory before departure.', 409);
                const bad = invs.map((i) => ({ no: i.no, p: ewbProblem(i, now) })).filter((x) => x.p);
                if (bad.length) fail(`The e-way bill is mandatory before departure. ${bad.map((x) => `${x.no} ${x.p}`).join('; ')}.`, 409);
            }
            const lr = str(c.lrNo, 20).toUpperCase();
            if (!/^[A-Z0-9][A-Z0-9\-/]{2,19}$/.test(lr)) fail('Enter a valid LR number (3-20 letters, digits, - or /).');
            if (db.shipments.some((x) => x.sin !== s.sin && x.carrierId === s.carrierId && x.status !== 'Cancelled' && String(x.lr).toUpperCase() === lr)) fail(`LR ${lr} is already used by this vendor.`, 409);
            const seal = str(c.sealNo, 20);
            let photo;
            if (c.photo) { try { checkFile(c.photo); } catch (e) { fail(e.message); } if (!c.photo.mime.startsWith('image/')) fail('The departure photo must be an image.'); }
            const at = c.departedAt ? cleanDate(c.departedAt, 'Departure time', now, { future: false }) : now;
            if (c.photo) photo = await deps.files.put({ ...c.photo, sin: s.sin, by: u.email || u.name });
            Object.assign(s, { lr, sealNo: seal, departedAt: iso(at), status: 'In Transit', progress: Math.max(s.progress || 0, 0.02), trackToken: crypto.randomBytes(16).toString('hex'), tracking: deps.ulip.simulated() ? 'No GPS' : 'Active', ...(photo ? { departPhoto: photo } : {}) });
            addEvent(s, { at: iso(at), source: 'System', place: locOf(db, s.fromLocId).city, lat: locOf(db, s.fromLocId).lat, lon: locOf(db, s.fromLocId).lon, note: 'Departed' });
            updateEta(db, s, now);
            log(s, now, u.name, `Departed. LR ${lr}${seal ? `, seal ${seal}` : ''}`);
            // vehicle left: mark the SAP trip vehicle as exited (best effort; a failure stays on the trip for retry)
            if (s.invoices && s.invoices.length) await pushVehicle(s, deps, now);
            return { lr, trackToken: s.trackToken, etaAt: s.etaAt };
        },

        /** Manual position (the fallback while ULIP is not live), always labelled Manual. */
        vendorCheckpoint(db, c, u, now) {
            ensure(db);
            const s = tripFor(db, u, c.sin);
            if (s.status !== 'In Transit') fail('Checkpoints can be added while the trip is in transit.', 409);
            let lat, lon, place = str(c.place, 60);
            if (c.locId) { const l = locOf(db, str(c.locId, 20)); lat = l.lat; lon = l.lon; place = place || l.city; }
            else { lat = num(c.lat, 'Latitude', { min: -90, max: 90 }); lon = num(c.lon, 'Longitude', { min: -180, max: 180 }); }
            if (!place) fail('Give the place name.');
            const at = c.at ? cleanDate(c.at, 'Checkpoint time', now, { future: false }) : now;
            if (s.departedAt && at < Date.parse(s.departedAt)) fail('The checkpoint is before departure.');
            addEvent(s, { at: iso(at), source: 'Manual', place, lat, lon, by: u.name });
            if (!s.pos || at >= Date.parse(s.pos.at)) applyPosition(db, s, { lat, lon, at, speed: 0, source: 'MANUAL' }, now);
            log(s, now, u.name, `Manual checkpoint: ${place}`);
            return { etaAt: s.etaAt };
        },

        recordReceipt(db, c, u, now) {
            ensure(db);
            const s = shipOf(db, c.sin); staffOnly(u, 'trip.manage', 'record receipt'); sees(u, s);
            if (!['In Transit', 'At Delivery'].includes(s.status)) fail('Receipt can be recorded once the trip is in transit.', 409);
            const dispatched = (s.deliveries || []).reduce((a, d) => a + d.cartons, 0);
            if (!dispatched) fail('Link the deliveries first so received cartons can be compared.', 409);
            const rec = num(c.cartonsReceived, 'Cartons received', { max: 1e6 }), dmg = num(c.damagedQty ?? 0, 'Damaged cartons', { max: 1e6 });
            const unl = num(c.unloadingCharge ?? 0, 'Unloading charge', { max: 1e7 }), det = num(c.detentionCharge ?? 0, 'Detention charge', { max: 1e7 }), misc = num(c.miscCharge ?? 0, 'Other charges', { max: 1e7 });
            const remarks = str(c.remarks, 500);
            if (rec + dmg > dispatched && remarks.length < 5) fail(`Received + damaged (${rec + dmg}) is more than dispatched (${dispatched}); a remark is required.`);
            if ((unl > 0 || det > 0 || misc > 0) && remarks.length < 5) fail('Unloading, detention and other charges need a remark.');
            const arrived = c.arrivedAt ? cleanDate(c.arrivedAt, 'Arrival time', now, { future: false }) : now;
            if (s.departedAt && arrived < Date.parse(s.departedAt)) fail('Arrival cannot be before departure.');
            s.receipt = { arrivedAt: iso(arrived), dispatched, cartonsReceived: rec, damagedQty: dmg, shortage: Math.max(0, dispatched - rec - dmg), unloadingCharge: unl, detentionCharge: det, miscCharge: misc, remarks, chargesApproval: unl > 0 || det > 0 || misc > 0 ? 'Pending' : 'NotNeeded', by: u.name, at: iso(now) };
            s.status = 'At Delivery'; s.progress = 1; s.arrivedAt = iso(arrived);
            log(s, now, u.name, `Receipt: ${rec} received, ${dmg} damaged of ${dispatched}${s.receipt.shortage ? ` (short ${s.receipt.shortage})` : ''}`);
            if (s.receipt.chargesApproval === 'Pending') notify(db, now, 'info', `${s.sin}: unloading / detention / other charges await depot head approval`);
            return { receipt: s.receipt };
        },
        /** Read what the goods receipt form needs from SAP: per delivery item the PGI quantity (the default of both quantities) and the receiving plant's storage locations. */
        async migoPrep(db, c, u, now, deps) {
            ensure(db);
            const s = shipOf(db, c.sin); staffOnly(u, 'trip.manage', 'read the goods receipt data'); sees(u, s);
            const dels = [...new Set([s.obd && s.obd.number, ...(s.deliveries || []).map((d) => d.no)].filter(Boolean))];
            if (!dels.length) fail('This trip has no OBD to receive against.', 409);
            let r; try { r = await deps.sap.poStep({ step: 'MIGOPREP', ref: `${s.sin}-GRP`.slice(0, 30), params: { deliveries: dels } }); } catch (e) { fail(e.message, 409); }
            const res = r.result || {};
            return { plant: String(res.plant || ''), lines: (res.lines || []).map((l) => ({ delivery: String(l.delivery), item: String(l.item), matnr: String(l.matnr), desc: String(l.desc || ''), pgiQty: Number(l.pgiQty) || 0, uom: String(l.uom || ''), plant: String(l.plant || ''), stgeLoc: String(l.stgeLoc || '') })),
                storageLocations: (res.storageLocations || []).map((x) => ({ code: String(x.code), name: String(x.name || '') })) };
        },

        /** Goods receipt (MIGO) at the receiving depot, posted in SAP with reference to the trip's OBD, after the invoice. Per delivery item the depot gives the quantity in unit of entry, the quantity in delivery note (both default to the PGI quantity in the form) and the storage location. test = SAP checks and rolls back. */
        async postGoodsReceipt(db, c, u, now, deps) {
            ensure(db);
            const s = shipOf(db, c.sin); staffOnly(u, 'trip.manage', 'post the goods receipt'); sees(u, s);
            if (!(s.billing && s.billing.number)) fail('Create the invoice first: the goods receipt follows the invoice.', 409);
            if (!s.receipt) fail('Record the receipt (damage and shortage check) first.', 409);
            if (['Pending', 'Rejected'].includes(s.receipt.chargesApproval)) fail('The charges are not approved yet.', 409);
            if (!s.costClosed) fail('Close the shipment costing first: the goods receipt follows it.', 409);
            if (s.migo && !c.test) fail(`Goods receipt ${s.migo.materialDocument}/${s.migo.year} is already posted for this trip.`, 409);
            const dels = [...new Set([s.obd && s.obd.number, ...(s.deliveries || []).map((d) => d.no)].filter(Boolean))];
            if (!dels.length) fail('This trip has no OBD to receive against.', 409);
            if (!Array.isArray(c.items) || !c.items.length || c.items.length > 200) fail('Give the delivery items with their quantities and storage location.');
            const items = c.items.map((x, i) => {
                const delivery = str(x.delivery, 12).replace(/^0+(?=\d)/, ''), item = str(x.item, 6).replace(/^0+(?=\d)/, '');
                if (!dels.some((d) => String(d).replace(/^0+(?=\d)/, '') === delivery)) fail(`Line ${i + 1}: delivery ${delivery || '-'} is not an OBD of this trip.`);
                if (!/^\d{1,6}$/.test(item)) fail(`Line ${i + 1}: delivery item is not valid.`);
                const stge = str(x.stgeLoc, 4).toUpperCase(); if (stge && !/^[A-Z0-9]{1,4}$/.test(stge)) fail(`Line ${i + 1}: storage location is not valid.`);
                return { delivery, item, qty_entry: num(x.qtyEntry, `Line ${i + 1}: quantity in unit of entry`, { min: 0, max: 1e8 }), qty_note: num(x.qtyNote, `Line ${i + 1}: quantity in delivery note`, { min: 0, max: 1e8 }), stge_loc: stge };
            });
            if (!items.some((x) => x.qty_entry > 0)) fail('Give a quantity in unit of entry for at least one item.');
            let r; try { r = await deps.sap.poStep({ step: 'MIGO', ref: `${s.sin}-GR`.slice(0, 30), params: { deliveries: dels, items }, test: !!c.test }); } catch (e) { fail(e.message, 409); }
            if (c.test) return { test: true, message: r.message };
            const res = r.result || {};
            if (!res.materialDocument) fail('SAP did not return a material document for the goods receipt.', 502);
            s.migo = { materialDocument: res.materialDocument, year: res.year || '', items: items.map((x) => ({ delivery: x.delivery, item: x.item, qtyEntry: x.qty_entry, qtyNote: x.qty_note, stgeLoc: x.stge_loc })), at: iso(now), by: u.name };
            log(s, now, u.name, `Goods receipt ${s.migo.materialDocument}/${s.migo.year} posted against OBD ${dels.join(', ')}`);
            notify(db, now, 'info', `Goods receipt posted for trip ${s.sin} (OBD ${dels.join(', ')})`);
            return { migo: s.migo, message: r.message };
        },

        /** Move the trip one stage back (At Pickup -> Towards Pickup -> Assigned -> Accepted), before the truck leaves. Going back to Accepted frees the vehicle, so the OBD, shipment, goods issue and invoice must be reversed first.
            Everything else (SAP documents) stays as it is: reverse those from the checklist. */
        async moveBack(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'move the trip back');
            const reason = str(c.reason, 200); if (reason.length < 5) fail('Give the reason (at least 5 characters).');
            const FLOW = ['Requested', 'Accepted', 'Assigned', 'Towards Pickup', 'At Pickup'];
            const i = FLOW.indexOf(s.status);
            if (i < 2 || s.departedAt) fail('A trip can be moved back only from Assigned, Towards Pickup or At Pickup, before the truck leaves.', 409);
            const to = FLOW[i - 1];
            if (to === 'Accepted') {
                const open = [s.obd && 'OBD', s.sapShipment && 'shipment', s.pgi && s.pgi.complete && 'goods issue', s.billing && s.billing.number && 'invoice', (s.invoices || []).length && 'invoices on the vehicle'].filter(Boolean);
                if (open.length) fail(`Reverse these first: ${open.join(', ')}.`, 409);
            }
            const before = s.status; s.status = to;
            if (to === 'Accepted') { s.vehicleNo = '—'; s.driver = ''; s.phone = ''; s.loading = undefined; s.loadPlan = undefined; }
            (s.reversals = s.reversals || []).push({ what: 'Trip status', ref: `${before} -> ${to}`, reason, at: iso(now), by: u.name });
            log(s, now, u.name, `Trip moved back from ${before} to ${to}: ${reason}`);
            return { status: to };
        },

        /* ---------------- reversals of the SAP postings (reason required, kept on the trip as history) ---------------- */
        /** Reverse the goods issue of every OBD on the truck (VL09). SAP refuses while a live invoice exists: cancel the invoice first. test = SAP checks and rolls back. */
        async reversePgi(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'reverse the goods issue');
            const reason = str(c.reason, 200); if (reason.length < 5) fail('Give the reason (at least 5 characters).');
            if (s.migo) fail('The goods receipt is posted: reverse it first.', 409);
            if (s.billing && s.billing.number) fail(`Invoice ${s.billing.number} exists: cancel the invoice first.`, 409);
            if (s.shipCost && s.shipCost.post) fail('Reset loading end, completion and shipment start first.', 409);
            const dels = [...new Set([s.obd && s.obd.number, ...(s.deliveries || []).map((d) => d.no)].filter(Boolean))];
            if (!dels.length) fail('This trip has no OBD.', 409);
            const msgs = [];
            for (const d of dels) {
                let r; try { r = await deps.sap.poStep({ step: 'REVPGI', ref: `${s.sin}-${d}`.slice(0, 30), params: { delivery: d }, test: !!c.test }); } catch (e) { fail(`Delivery ${d}: ${e.message}`, 409); }
                msgs.push(r.message);
            }
            if (c.test) return { test: true, message: msgs.join(' | ') };
            (s.reversals = s.reversals || []).push({ what: 'Goods issue (PGI)', ref: dels.join(', '), reason, at: iso(now), by: u.name });
            delete s.pgi; if (s.sapStatus && s.sapStatus.delivery) s.sapStatus.delivery.goodsIssued = false;
            log(s, now, u.name, `Goods issue reversed for OBD ${dels.join(', ')}: ${reason}`);
            return { message: msgs.join(' | ') };
        },

        /** Cancel the invoice(s) of the trip in SAP (VF11). The invoices leave the vehicle; make a new invoice after correcting. test = SAP checks and rolls back. */
        async cancelBilling(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'cancel the invoice');
            const reason = str(c.reason, 200); if (reason.length < 5) fail('Give the reason (at least 5 characters).');
            if (!(s.billing && s.billing.number)) fail('There is no invoice from Logistic Hub to cancel.', 409);
            if (s.migo) fail('The goods receipt is posted: reverse it first.', 409);
            const nos = s.billing.numbers && s.billing.numbers.length ? s.billing.numbers : [s.billing.number];
            const msgs = [];
            for (const b of nos) {
                let r; try { r = await deps.sap.poStep({ step: 'CANBILL', ref: `${s.sin}-${b}`.slice(0, 30), params: { billing: b }, test: !!c.test }); } catch (e) { fail(`Invoice ${b}: ${e.message}`, 409); }
                msgs.push(r.message);
            }
            if (c.test) return { test: true, message: msgs.join(' | ') };
            (s.reversals = s.reversals || []).push({ what: 'Invoice', ref: nos.join(', '), reason, at: iso(now), by: u.name });
            s.invoices = (s.invoices || []).filter((i) => !nos.includes(i.no) && !nos.includes(`0${i.no}`));
            s.billing = undefined; syncTripEway(s);
            log(s, now, u.name, `Invoice ${nos.join(', ')} cancelled in SAP: ${reason}`);
            return { message: msgs.join(' | ') };
        },

        /** Reverse the goods receipt (MIGO) of the trip (BAPI_GOODSMVT_CANCEL). test = SAP checks and rolls back. */
        async reverseGoodsReceipt(db, c, u, now, deps) {
            ensure(db);
            const s = shipOf(db, c.sin); staffOnly(u, 'trip.manage', 'reverse the goods receipt'); sees(u, s);
            const reason = str(c.reason, 200); if (reason.length < 5) fail('Give the reason (at least 5 characters).');
            if (!s.migo) fail('There is no goods receipt from Logistic Hub to reverse.', 409);
            let r; try { r = await deps.sap.poStep({ step: 'REVMIGO', ref: `${s.sin}-RGR`.slice(0, 30), params: { mat_doc: s.migo.materialDocument, year: s.migo.year }, test: !!c.test }); } catch (e) { fail(e.message, 409); }
            if (c.test) return { test: true, message: r.message };
            (s.reversals = s.reversals || []).push({ what: 'Goods receipt (MIGO)', ref: `${s.migo.materialDocument}/${s.migo.year}`, reversal: r.result && r.result.reversalDocument, reason, at: iso(now), by: u.name });
            s.migo = undefined;
            log(s, now, u.name, `Goods receipt reversed: ${reason}`);
            return { message: r.message };
        },

        /** Shipment costing and shipment status in SAP (VT02N). phase pre: the pricing procedure (input), planning, check-in, loading start - needs the shipment. phase post: loading end, shipment completion, shipment start - needs the goods issue.
            SAP makes the shipment cost document; its number is kept on the trip. test = SAP checks and rolls back. */
        async shipmentCosting(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'cost the shipment');
            const phase = c.phase === 'post' ? 'post' : 'pre';
            inSeq(s, phase === 'pre' ? 'costing' : 'shipstart', now);
            const no = s.sapShipment && s.sapShipment.number; if (!no) fail('There is no shipment made from Logistic Hub.', 409);
            const pricing = str(c.pricingProcedure, 6).toUpperCase();
            if (phase === 'pre' && !/^[A-Z0-9]{1,6}$/.test(pricing)) fail('Give the pricing procedure (up to 6 letters or digits).');
            if (!c.test && s.shipCost && s.shipCost[phase]) fail('This step is already done.', 409);
            let r; try { r = await deps.sap.poStep({ step: 'SHIPCOST', ref: `${s.sin}-SC`.slice(0, 30), params: { shipment: no, pricing, phase }, test: !!c.test }); } catch (e) { fail(e.message, 409); }
            if (c.test) return { test: true, message: r.message };
            const res = r.result || {};
            s.shipCost = { ...(s.shipCost || {}), pricing: res.pricing || pricing || (s.shipCost && s.shipCost.pricing) || '', [phase]: { at: iso(now), by: u.name }, ...(res.cost ? { cost: res.cost } : {}) };
            log(s, now, u.name, `Shipment ${no} ${phase === 'pre' ? `costing set with pricing procedure ${s.shipCost.pricing}; planned, checked in, loading started` : 'loading end, completion and shipment start set'}${res.cost ? `; shipment cost ${res.cost.no}` : ''}`);
            return { message: r.message, cost: res.cost || null };
        },

        /** Reset the shipment status in SAP, in reverse order: phase post (shipment start, completion, loading end) before the goods issue is reversed, phase pre (loading start, check-in, planning) before the shipment is taken off. */
        async reverseShipmentStatus(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'reset the shipment status');
            const phase = c.phase === 'post' ? 'post' : 'pre';
            const reason = str(c.reason, 200); if (reason.length < 5) fail('Give the reason (at least 5 characters).');
            if (!(s.shipCost && s.shipCost[phase])) fail('That status was not set from Logistic Hub.', 409);
            if (phase === 'post' && s.billing && s.billing.number) fail(`Invoice ${s.billing.number} exists: cancel the invoice first.`, 409);
            if (phase === 'pre' && s.shipCost.post) fail('Reset loading end, completion and shipment start first.', 409);
            if (phase === 'pre' && s.pgi && s.pgi.complete) fail('The goods issue is posted: reverse it first.', 409);
            let r; try { r = await deps.sap.poStep({ step: 'SHIPCOST', ref: `${s.sin}-SU`.slice(0, 30), params: { shipment: s.sapShipment && s.sapShipment.number, phase: phase === 'post' ? 'undopost' : 'undopre' }, test: !!c.test }); } catch (e) { fail(e.message, 409); }
            if (c.test) return { test: true, message: r.message };
            (s.reversals = s.reversals || []).push({ what: phase === 'post' ? 'Shipment status (loading end to start)' : 'Shipment status (planning to loading start)', ref: s.sapShipment && s.sapShipment.number, reason, at: iso(now), by: u.name });
            delete s.shipCost[phase]; if (!s.shipCost.pre && !s.shipCost.post) delete s.shipCost;
            log(s, now, u.name, `Shipment status reset (${phase === 'post' ? 'loading end to shipment start' : 'planning to loading start'}): ${reason}`);
            return { message: r.message };
        },

        /** Take the deliveries off the SAP shipment of this trip (VT02N). The empty shipment stays in SAP. Goods issue and invoice must be reversed first. test = SAP checks and rolls back. */
        async reverseShipment(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'take the deliveries off the shipment');
            const reason = str(c.reason, 200); if (reason.length < 5) fail('Give the reason (at least 5 characters).');
            const no = s.sapShipment && s.sapShipment.number; if (!no) fail('There is no shipment made from Logistic Hub to reverse.', 409);
            if (s.billing && s.billing.number) fail(`Invoice ${s.billing.number} exists: cancel the invoice first.`, 409);
            if (s.pgi && s.pgi.complete) fail('The goods issue is posted: reverse it first.', 409);
            if (s.shipCost && s.shipCost.pre) fail('Reset the shipment costing status first (planning to loading start).', 409);
            let r; try { r = await deps.sap.poStep({ step: 'REVSHIP', ref: `${s.sin}-RSH`.slice(0, 30), params: { shipment: no }, test: !!c.test }); } catch (e) { fail(e.message, 409); }
            if (c.test) return { test: true, message: r.message };
            (s.reversals = s.reversals || []).push({ what: 'Shipment', ref: no, reason, at: iso(now), by: u.name });
            if (s.eccShipmentNo === no) delete s.eccShipmentNo;
            s.sapShipment = undefined; s.loading = undefined;
            log(s, now, u.name, `Deliveries taken off SAP shipment ${no}: ${reason}`);
            return { message: r.message };
        },

        /** Delete the outbound delivery (OBD) of this trip in SAP (VL02N). The shipment, goods issue and invoice must be reversed first. test = SAP checks and rolls back. */
        async reverseObd(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin); staffOnly(u, 'trip.manage', 'delete the OBD');
            const reason = str(c.reason, 200); if (reason.length < 5) fail('Give the reason (at least 5 characters).');
            const dels = [...new Set([s.obd && s.obd.number, ...(s.deliveries || []).map((d) => d.no)].filter(Boolean))];
            if (!dels.length) fail('This trip has no OBD.', 409);
            if (s.sapShipment) fail(`Shipment ${s.sapShipment.number} exists: take the deliveries off it first.`, 409);
            if (s.billing && s.billing.number) fail(`Invoice ${s.billing.number} exists: cancel the invoice first.`, 409);
            if (s.pgi && s.pgi.complete) fail('The goods issue is posted: reverse it first.', 409);
            if (s.departedAt || ['In Transit', 'At Delivery', 'Completed'].includes(s.status)) fail('The truck has already left.', 409);
            const msgs = [];
            for (const d of dels) {
                let r; try { r = await deps.sap.poStep({ step: 'REVOBD', ref: `${s.sin}-${d}`.slice(0, 30), params: { delivery: d }, test: !!c.test }); } catch (e) { fail(`Delivery ${d}: ${e.message}`, 409); }
                msgs.push(r.message);
            }
            if (c.test) return { test: true, message: msgs.join(' | ') };
            (s.reversals = s.reversals || []).push({ what: 'Outbound delivery (OBD)', ref: dels.join(', '), reason, at: iso(now), by: u.name });
            s.obd = undefined; s.deliveries = (s.deliveries || []).filter((d) => !dels.includes(d.no)); s.loading = undefined; delete s.pgi;
            log(s, now, u.name, `OBD ${dels.join(', ')} deleted in SAP: ${reason}`);
            return { message: msgs.join(' | ') };
        },

        /** The depot closes the shipment costing once the charges are settled; SAP makes the cost and the SES itself. */
        closeCosting(db, c, u, now) {
            ensure(db);
            const s = shipOf(db, c.sin); staffOnly(u, 'trip.manage', 'close the shipment costing'); sees(u, s);
            if (!s.receipt) fail('Record the receipt first.', 409);
            if (['Pending', 'Rejected'].includes(s.receipt.chargesApproval)) fail('The charges are not approved yet.', 409);
            if (s.costClosed) fail('The shipment costing is already closed.', 409);
            s.costClosed = { at: iso(now), by: u.name };
            log(s, now, u.name, 'Shipment costing closed by the receiving depot');
            return { costClosed: s.costClosed };
        },

        approveCharges(db, c, u, now) {
            staffOnly(u, 'charges.approve', 'approve charges');
            const s = shipOf(db, c.sin); sees(u, s);
            if (!s.receipt || s.receipt.chargesApproval !== 'Pending') fail('No charges are waiting for approval.', 409);
            s.receipt.chargesApproval = c.approve === false ? 'Rejected' : 'Approved'; s.receipt.approvedBy = u.name;
            log(s, now, u.name, `Unloading/detention charges ${s.receipt.chargesApproval.toLowerCase()}`);
            return {};
        },

        /** POD closes the trip. Needs receipt first. */
        async vendorUploadPod(db, c, u, now, deps) {
            const s = tripFor(db, u, c.sin);
            if (!s.receipt) fail('Record the receipt before uploading the POD.', 409);
            if (s.status === 'Completed') fail('The POD is already uploaded.', 409);
            try { checkFile(c.file); } catch (e) { fail(e.message); }
            const fileId = await deps.files.put({ ...c.file, sin: s.sin, by: u.email || u.name });
            s.pod = { fileId, name: str(c.file.name, 80), at: iso(now), by: u.name };
            s.ePod = 'Uploaded'; s.status = 'Completed'; s.progress = 1;
            log(s, now, u.name, 'POD uploaded - trip closed');
            completeOrderIfDone(db, s.orderId);
            return { fileId };
        },

        /** Vendor freight invoice: needs POD, matching LR, one live invoice per trip; amount checked against the ECC shipment cost (or agreed lane rate) plus approved charges. */
        async vendorInvoice(db, c, u, now, deps) {
            ensure(db);
            const s = tripFor(db, u, c.sin, 'invoice.review');
            if (!s.pod) fail('A freight invoice can only be submitted after the POD is uploaded.', 409);
            const no = str(c.invoiceNo, 30) || fail('Invoice number is required.');
            const date = cleanDate(c.invoiceDate, 'Invoice date', now, { future: false });
            const amount = num(c.amount, 'Invoice amount', { min: 1, max: 1e8 });
            if (String(str(c.lrNo, 20)).toUpperCase() !== String(s.lr).toUpperCase()) fail(`LR number does not match this trip (${s.lr}).`, 409);
            if (db.invoices.some((i) => i.sin === s.sin && i.status !== 'Disapproved')) fail('An invoice already exists for this trip.', 409);
            if (db.invoices.some((i) => i.carrierId === s.carrierId && i.invoiceNo === no && i.status !== 'Disapproved')) fail(`Invoice ${no} was already submitted by this vendor.`, 409);
            try { checkFile(c.file); } catch (e) { fail(e.message); }
            const { extras, basis, allowed } = expectedFor(s);
            const variancePct = Math.round(((amount - allowed) / allowed) * 1000) / 10;
            const tol = db.settings.invoiceTolerancePct;
            const within = Math.abs(variancePct) <= tol;
            const fileId = await deps.files.put({ ...c.file, sin: s.sin, by: u.email || u.name });
            const inv = { id: `INV${++db.seq}`, sin: s.sin, carrierId: s.carrierId, unitId: s.unitId, status: 'Pending (Logistics)', amount, miro: '', date: iso(date), vehicleNo: s.vehicleNo, history: [{ at: iso(now), actor: u.name, text: `Submitted by ${isVendor(u) ? 'vendor' : 'HO'} (${variancePct >= 0 ? '+' : ''}${variancePct}% vs ${basis})` }], invoiceNo: no, lrNo: s.lr, expected: Math.round(allowed * 100) / 100, basis, extras, variancePct, review: within ? 'OK' : 'Under Review', fileId, submittedAt: iso(now) };
            db.invoices.unshift(inv);
            if (!within) notify(db, now, 'warn', `Invoice ${no} is ${variancePct}% off the ${basis} (limit ${tol}%) - review needed`);
            const carrier = db.carriers.find((x) => x.id === s.carrierId);
            const mailbox = db.settings.invoiceMailbox || '';
            return { invoiceId: inv.id, within, variancePct, mailRequest: mailbox ? { to: mailbox, subject: `Freight invoice ${no} - ${carrier ? carrier.name : ''} - LR ${s.lr}`, text: `Invoice ${no} dated ${iso(date).slice(0, 10)} for INR ${amount}\nTrip ${s.sin}, vehicle ${s.vehicleNo}, LR ${s.lr}\nExpected (${basis}${extras ? ` + approved charges ${extras}` : ''}): INR ${Math.round(allowed)}\nVariance: ${variancePct}% (${within ? 'within' : 'OUTSIDE'} the ${tol}% tolerance)`, fileId, invoiceId: inv.id } : null, mailSkipped: !mailbox };
        },
        /** HO Invoice Approver: check a freight invoice against the costing (tolerance) and decide, with a comment. Approve clears an out-of-tolerance review too; reject sends it back. */
        checkFreightInvoice(db, c, u, now) {
            ensure(db);
            staffOnly(u, 'invoice.review', 'check invoices');
            const inv = db.invoices.find((i) => i.id === c.id) || fail('Invoice not found.', 404);
            sees(u, inv);
            if (inv.check) fail('This invoice was already checked.', 409);
            if (inv.status !== 'Pending (Logistics)') fail(`This invoice is ${inv.status}; only an invoice waiting for logistics can be checked.`, 409);
            const comment = str(c.comment, 300); if (comment.length < 5) fail('Write a comment for the check (at least 5 characters).');
            const s = db.shipments.find((x) => x.sin === inv.sin);
            const cur = s ? expectedFor(s) : null, expected = cur ? Math.round(cur.allowed * 100) / 100 : inv.expected, basis = cur ? cur.basis : inv.basis;
            const variancePct = expected ? Math.round(((inv.amount - expected) / expected) * 1000) / 10 : inv.variancePct, tol = db.settings.invoiceTolerancePct, within = Math.abs(variancePct) <= tol;
            if (c.decision === 'reject') { inv.status = 'Disapproved'; inv.review = 'Rejected'; }
            else if (c.decision === 'approve') { if (inv.review === 'Under Review') inv.review = 'Cleared'; }
            else fail('Decision must be approve or reject.');
            inv.check = { decision: c.decision === 'approve' ? 'Approved' : 'Rejected', comment, by: u.name, at: iso(now), expected, basis, variancePct, tolerancePct: tol, withinTolerance: within };
            inv.history.push({ at: iso(now), actor: u.name, text: `Checked against costing (${variancePct >= 0 ? '+' : ''}${variancePct}% vs ${basis}, ${within ? 'within' : 'OUTSIDE'} ${tol}%): ${inv.check.decision.toLowerCase()} - ${comment}` });
            return { check: inv.check };
        },

        /** HO Invoice Approver: prepare the mail to P2P with the invoice attached, after an approved check. Only recorded on the invoice: nothing is sent from here (mail stays off until it is switched on). */
        preparePaymentMail(db, c, u, now) {
            ensure(db);
            staffOnly(u, 'invoice.review', 'prepare the mail to P2P');
            const inv = db.invoices.find((i) => i.id === c.id) || fail('Invoice not found.', 404);
            sees(u, inv);
            if (!inv.check || inv.check.decision !== 'Approved') fail('Check and approve the invoice first.', 409);
            if (inv.p2p && inv.p2p.sent) fail('The mail to P2P was already sent.', 409);
            const to = db.settings.p2pMailbox || db.settings.invoiceMailbox || '', carrier = db.carriers.find((x) => x.id === inv.carrierId);
            inv.p2p = { to, subject: `Freight invoice ${inv.invoiceNo} - ${carrier ? carrier.name : ''} - LR ${inv.lrNo || ''} - checked`, fileId: inv.fileId || '', sent: false, simulated: true, preparedAt: iso(now), by: u.name,
                text: [`Freight invoice ${inv.invoiceNo} dated ${String(inv.date).slice(0, 10)} for INR ${inv.amount}`, `Trip ${inv.sin}, vehicle ${inv.vehicleNo}, LR ${inv.lrNo || '-'}`, `Costing (${inv.check.basis}): INR ${Math.round(inv.check.expected)}`, `Variance ${inv.check.variancePct}% (${inv.check.withinTolerance ? 'within' : 'outside'} the ${inv.check.tolerancePct}% tolerance)`, `Checked by ${inv.check.by}: ${inv.check.comment}`, 'The invoice is attached for booking.'].join('\n') };
            inv.history.push({ at: iso(now), actor: u.name, text: `Mail to P2P prepared${to ? ` for ${to}` : ' (no mailbox set)'}; not sent` });
            return { p2p: inv.p2p };
        },

        reviewFreightInvoice(db, c, u, now) {
            staffOnly(u, 'invoice.review', 'review invoices');
            const inv = db.invoices.find((i) => i.id === c.id) || fail('Invoice not found.', 404);
            sees(u, inv);
            if (inv.review !== 'Under Review') fail('This invoice is not waiting for review.', 409);
            if (c.decision === 'reject') {
                const why = str(c.remark, 200) || fail('Give the reason for rejecting.');
                inv.review = 'Rejected'; inv.status = 'Disapproved'; inv.history.push({ at: iso(now), actor: u.name, text: `Rejected after review: ${why}` });
            } else if (c.decision === 'approve') {
                inv.review = 'Cleared'; inv.history.push({ at: iso(now), actor: u.name, text: `Variance accepted${c.remark ? `: ${str(c.remark, 200)}` : ''}` });
            } else fail('Decision must be approve or reject.');
            return {};
        },
    };

    // ------------------------------------------------------------------------------------------------ time-driven
    /** Called from the engine's sweep: refresh ETA for trips in transit, flag trips whose ECC shipment is still not linked. */
    /** After the cutoff on the plan day: flag every trip of the released plan that has not left, once, and tell HO. dry = only count. */
    function watchSweep(db, planId, now, { dry = false } = {}) {
        ensure(db);
        let n = 0;
        const orders = new Set((db.indents || []).filter((i) => i.poRef && i.poRef.planId === planId && i.status !== 'Cancelled').flatMap((i) => (i.items || []).map((it) => it.orderId)).filter(Boolean));
        for (const s of db.shipments) {
            if (!orders.has(s.orderId) || s.watch || s.departedAt || ['In Transit', 'At Delivery', 'Completed', 'Cancelled'].includes(s.status)) continue;
            n++; if (dry) continue;
            s.watch = { at: iso(now), reason: 'Not dispatched by the cutoff' };
            log(s, now, 'System', 'Not dispatched by the cutoff: on the HO watch list');
            notify(db, now, 'crit', `Dispatch missed: trip ${s.sin} (${s.vehicleNo}) has not left the dispatch point after the cutoff. Detention needs HO approval.`);
        }
        return n;
    }

    function sweepTrips(db, now) {
        ensure(db);
        let unlinked = 0;
        for (const s of db.shipments) {
            if (!s.indentId) continue;
            if (s.status === 'In Transit') updateEta(db, s, now);
            if (!s.eccShipmentNo && !s.unlinkedWarned && ['Assigned', 'In Transit'].includes(s.status) && now - Date.parse(s.log && s.log[0] ? s.log[0].at : iso(now)) > hours(db.settings.unlinkedAlertH)) {
                s.unlinkedWarned = true; unlinked++;
                notify(db, now, 'warn', `Trip ${s.sin} (${s.vehicleNo}) has no ECC shipment linked yet`);
            }
        }
        return unlinked;
    }

    /** Async: ask ULIP for new positions of trips in transit (max 60 per run) and apply them. Errors on one vehicle never stop the rest. */
    async function pollTracking(db, now, deps) {
        ensure(db);
        let updated = 0, failed = 0;
        for (const s of db.shipments.filter((x) => x.status === 'In Transit' && x.indentId && x.vehicleNo).slice(0, 60)) {
            try {
                const from = locOf(db, s.fromLocId), to = locOf(db, s.toLocId);
                const evs = await deps.ulip.track(s.vehicleNo, { from, to, departedAt: s.departedAt, transitH: (laneOf(db, s) || {}).transitH || 24, now });
                const known = new Set((s.events || []).map((e) => e.at));
                const fresh = (evs || []).filter((e) => Number.isFinite(e.lat) && Number.isFinite(e.lon) && Date.parse(e.at) && !known.has(iso(Date.parse(e.at)))).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
                for (const e of fresh) addEvent(s, { at: iso(Date.parse(e.at)), source: 'ULIP', place: String(e.place || '').slice(0, 60), lat: e.lat, lon: e.lon });
                const last = fresh[fresh.length - 1];
                if (last) { ingestPing(db, { sin: s.sin, lat: last.lat, lon: last.lon, speed: last.speed || 0, ts: last.at, source: 'GPS' }, now); if (s.pos) s.pos.source = 'ULIP'; updateEta(db, s, now); updated++; }
            } catch { failed++; }
        }
        return { updated, failed };
    }

    /** What the recipient link may show - nothing about the driver, the customer, or the money. */
    function publicTrack(db, token, now) {
        const s = typeof token === 'string' && /^[0-9a-f]{32}$/.test(token) ? db.shipments.find((x) => x.trackToken === token) : null;
        if (!s) return null;
        const done = s.status === 'Completed' || s.status === 'Cancelled';
        if (s.status === 'Cancelled' || (done && now - Date.parse(s.arrivedAt || s.pod && s.pod.at || iso(now)) > hours(6))) return { expired: true };
        const last = (s.events || [])[(s.events || []).length - 1];
        return { status: s.status === 'Completed' ? 'Delivered' : s.status === 'At Delivery' ? 'Arrived' : s.status, from: locOf(db, s.fromLocId).city, to: locOf(db, s.toLocId).city, vehicle: maskVeh(s.vehicleNo), etaAt: s.etaAt || null, plannedArrival: s.plannedArrival || null, delayed: !!s.delayFlag, lastPlace: last ? last.place : '', lastAt: last ? last.at : '', departedAt: s.departedAt || null, deliveredAt: s.status === 'Completed' ? s.arrivedAt : null };
    }

    return { handlers, ROLE_PERMS, VENDOR_CMDS, sweepTrips, watchSweep, pollTracking, publicTrack, updateEta, maskVeh };
}
module.exports = { build, checkFile, MAX_FILE };
