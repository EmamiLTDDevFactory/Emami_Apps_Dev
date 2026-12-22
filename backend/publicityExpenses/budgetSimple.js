/*
  Simple budget template (2026-12-21, user request: the code-based template was too hard for the brand / finance teams).

  The users keep what they know: one sheet per budget head (ATL, BTL Research, BTL Others, Visibility MT, Visibility
  E-com, Model, Creative), their own brand names down, Apr - Mar across, amounts in Rs crore, no codes and no total rows.
  The app turns it into budget lines: sheet -> report header, brand name -> reporting key (SAP report row) through the
  brand-name list IT keeps (setting "budgetBrands", from the IT file), crore -> rupees (shown in lakh as before).
  Each line keeps its sheet and brand name (labels), so the template comes back exactly as it was uploaded.

  Brand-name list entry: { name, key ('' = not linked yet), ignore (a total row such as "NR RANGE" - skipped), note }.
  A name not in the list (or not linked) is not loaded: the check shows it with its amount, and an admin links it once.
*/
const SETTING = 'budgetBrands';
const SHEETS = [
    { sheet: 'ATL', header: 'ATL', aliases: ['ATL'] },
    { sheet: 'BTL Research', header: 'BTL', aliases: ['BTL RESEARCH'] },
    { sheet: 'BTL Others', header: 'BTL', aliases: ['BTL OTHERS', 'BTL OTHER'] },
    { sheet: 'Visibility MT', header: 'BTL', aliases: ['VISIBILITY MT', 'MT'] },
    { sheet: 'Visibility E-com', header: 'BTL', aliases: ['VISIBILITY E-COM', 'VISIBILITY ECOM', 'VISIBILITY E COM', 'ECOM', 'E-COM'] },
    { sheet: 'Model', header: 'MODELLING', aliases: ['MODEL', 'MODELLING', 'MODELING'] },
    { sheet: 'Creative', header: 'CREATIVE', aliases: ['CREATIVE'] },
];
const MAX_ENTRIES = 3000;
const NAME_RE = /^[^<>{}\\]{1,80}$/;
const KEY_RE = /^[A-Za-z0-9 _\-/&.()]{1,30}$/;
const norm = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
const clean = (s) => String(s ?? '').trim().replace(/\s+/g, ' ');

/** The template sheet of a sheet name in a file (case / spacing / dash tolerant), or null. */
function sheetOf(name) {
    const n = norm(name).replace(/[–—]/g, '-');
    return SHEETS.find((s) => norm(s.sheet) === n || s.aliases.includes(n)) || null;
}

/** Check the brand-name list from the IT file / screen. Returns { entries } or { errors }. */
function validateBrands(input) {
    const list = Array.isArray(input) ? input : [];
    const errors = [];
    if (list.length > MAX_ENTRIES) return { errors: [{ row: 0, message: `At most ${MAX_ENTRIES} brand names.` }] };
    const seen = new Map(); const entries = [];
    list.forEach((e, i) => {
        const row = Number(e?.row) || i + 2;
        const name = clean(e?.name);
        if (!name) return; // blank rows of the file
        if (!NAME_RE.test(name)) { errors.push({ row, message: `Brand name "${name.slice(0, 40)}" is too long or has characters that are not allowed.` }); return; }
        const key = clean(e?.key);
        const ignore = e?.ignore === true;
        if (key && !KEY_RE.test(key)) { errors.push({ row, message: `Reporting key "${key}" has characters that are not allowed.` }); return; }
        if (key && ignore) { errors.push({ row, message: `"${name}": a total row has no reporting key - clear one of them.` }); return; }
        const k = norm(name);
        if (seen.has(k)) { errors.push({ row, message: `"${name}" is listed twice (also row ${seen.get(k)}).` }); return; }
        seen.set(k, row);
        // sheets: the users' sheets this brand is on (template rows); blank = every sheet. Array or "ATL, BTL Others".
        const raw = Array.isArray(e?.sheets) ? e.sheets : String(e?.sheets ?? '').split(/[,;|]/);
        const sheets = [...new Set(raw.slice(0, 20).map((x) => sheetOf(x)?.sheet).filter(Boolean))];
        entries.push({ name, key, ignore, note: clean(e?.note).slice(0, 200), sheets });
    });
    return errors.length ? { errors } : { entries };
}

const index = (entries) => new Map((entries || []).map((e) => [norm(e.name), e]));

/**
 * Rows of the simple file -> rows for validateUpload. input rows: { row, sheet, name, months: (number|'')[12] } in
 * crore. Returns { rows, unlinked: [{ sheet, name, total }], ignored, badSheets, sheets (read) }.
 */
function toUploadRows(input, entries, fy) {
    const byName = index(entries);
    const rows = []; const unlinked = new Map(); const badSheets = new Set(); let ignored = 0;
    for (const [i, r] of (Array.isArray(input) ? input : []).entries()) {
        const s = sheetOf(r?.sheet);
        if (!s) { badSheets.add(String(r?.sheet ?? '').slice(0, 40)); continue; }
        const name = clean(r?.name).slice(0, 80);
        const months = Array.isArray(r?.months) ? r.months.slice(0, 12) : [];
        const amount = months.reduce((a, m) => a + (Number(m) || 0), 0);
        if (!name) continue;
        const e = byName.get(norm(name));
        if (e?.ignore) { ignored += 1; continue; }
        if (!e?.key) {
            if (amount) { const k = `${s.sheet}|${norm(name)}`; const u = unlinked.get(k) || { sheet: s.sheet, name, total: 0, known: !!e }; u.total += amount; unlinked.set(k, u); }
            continue;
        }
        rows.push({ row: Number(r?.row) || i + 2, fy, key: e.key, header: s.header, months, part: `${s.sheet}|${norm(name)}`, labels: { line: name, sheet: s.sheet, name } });
    }
    const sheets = [...new Set((Array.isArray(input) ? input : []).map((r) => sheetOf(r?.sheet)?.sheet).filter(Boolean))];
    return { rows, unlinked: [...unlinked.values()], ignored, badSheets: [...badSheets], sheets };
}

/**
 * The simple template of a year: every sheet lists the brand names of the list (not the total rows), in list order,
 * with the amounts of the active version where a line came from that sheet + name; lines uploaded with the code-based
 * template (no sheet) go to the first brand name linked to their key on the sheet of their header (BTL: BTL Others).
 */
function simpleTemplate(entries, lines) {
    const names = (entries || []).filter((e) => !e.ignore);
    const on = (e, sheet) => !e.sheets?.length || e.sheets.includes(sheet);
    const sheets = SHEETS.map((s) => ({ sheet: s.sheet, header: s.header, rows: names.filter((e) => on(e, s.sheet)).map((e) => ({ name: e.name, key: e.key, months: Array(12).fill(0) })) }));
    const byName = new Map(names.map((e) => [norm(e.name), e]));
    const at = new Map(); // sheet|NAME -> row
    sheets.forEach((s) => s.rows.forEach((r) => at.set(`${s.sheet}|${norm(r.name)}`, r)));
    const fallbackSheet = { ATL: 'ATL', BTL: 'BTL Others', MODELLING: 'Model', CREATIVE: 'Creative' };
    let unplaced = 0;
    for (const l of lines || []) {
        let r = l.labels?.sheet ? at.get(`${l.labels.sheet}|${norm(l.labels.name)}`) : null;
        const e = l.labels?.sheet ? byName.get(norm(l.labels.name)) : null;
        if (!r && e) { // uploaded on a sheet the list does not name for this brand: show it there all the same
            const s = sheets.find((x) => x.sheet === l.labels.sheet);
            if (s) { r = { name: e.name, key: e.key, months: Array(12).fill(0) }; s.rows.push(r); at.set(`${s.sheet}|${norm(e.name)}`, r); }
        }
        if (!r) {
            const sh = l.labels?.sheet || fallbackSheet[l.headerGroup];
            const s = sheets.find((x) => x.sheet === sh);
            r = s?.rows.find((x) => x.key && x.key.toUpperCase() === String(l.reportingKey).toUpperCase()) || null;
        }
        if (!r) { unplaced += 1; continue; }
        l.months.forEach((m, k) => { r.months[k] += Number(m) || 0; });
    }
    return { sheets, unplaced };
}

module.exports = { SETTING, SHEETS, sheetOf, validateBrands, toUploadRows, simpleTemplate, norm };
