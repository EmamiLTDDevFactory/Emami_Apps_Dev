/*
   Brand access (row-level authorisation) for Marketing Spend Analysis, added 2026-12-12.

   An admin gives a user (Manage Access role User) a brand scope: any mix of item categories (ITEM_CAT), brand families
   (PRD_RNG) and brands (PRD_TYP within a family) - the ZNET_SALE_MASTER hierarchy every spend and sales row carries. A
   user with a scope gets ONLY the rows inside it, on every answer the server sends: report, drill-downs, trend,
   breakdown, net sales and their drill-downs. Non-brand spend (Misc HO / Units, IBD ...) and unallocated sales are
   outside every brand scope unless their category is given explicitly. Enforced on the server - the browser never
   receives other brands' figures. No scope = all brands (as before). Admins (role Admin) always see everything.

   Stored as setting "brandAccess" = { users: { email: { categories[], ranges[], types[] ("FAMILY › BRAND"), note,
   excludeGls[], updatedBy, updatedAt } } }; every change is in the audit log. Values are compared trimmed and
   case-insensitively.

   Excluded G/L accounts (added 2026-12-14): part of a brand scope - G/L accounts (provisional spend) taken out of that
   user's SPEND on every answer: report, drill-downs, trend, cost centres, Spend vs sales, company totals. Only for users
   with chosen brands (brand team members); users on all brands and admins always see spend including the provisions.
   Net sales are not touched.
*/
const SETTING = 'brandAccess';
const SEP = ' › ';
const MAX_VALUES = 300;
const EMAIL_RE = /^[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}$/;
const VALUE_RE = /^[^<>{}\\]{1,120}$/;

const MAX_GLS = 500;
const norm = (s) => String(s ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
const typeKey = (range, type) => `${norm(range)}${SEP}${norm(type)}`;

/** Clean and check a scope from the admin screen; returns { scope } or { error }. null / all = no restriction. */
function validateScope(input) {
    if (input === null || input === undefined || input.all === true) return { scope: null };
    const list = (v) => [...new Set((Array.isArray(v) ? v : []).map((x) => String(x ?? '').trim().replace(/\s+/g, ' ')).filter(Boolean))];
    const categories = list(input.categories); const ranges = list(input.ranges); const types = list(input.types);
    const allValues = [...categories, ...ranges, ...types];
    if (!allValues.length) return { error: 'Pick at least one category, brand family or brand - or give access to all brands.' };
    if (allValues.length > MAX_VALUES) return { error: `At most ${MAX_VALUES} values in one scope.` };
    if (allValues.some((v) => !VALUE_RE.test(v))) return { error: 'A value contains characters that are not allowed.' };
    if (types.some((t) => !t.includes(SEP))) return { error: `A brand must be given as "brand family${SEP}brand".` };
    const note = String(input.note ?? '').trim().slice(0, 200);
    return { scope: { categories, ranges, types, note } };
}

/** G/L account without leading zeros (SAP sends 507926, older data 0000507926). */
const glNo = (g) => String(g ?? '').trim().replace(/^0+(?=\d)/, '');

/** Clean and check a list of excluded G/L accounts; returns { gls } (sorted, no leading zeros) or { error }. */
function validateGls(input) {
    const raw = (Array.isArray(input) ? input : []).map((x) => String(x ?? '').trim()).filter(Boolean);
    if (raw.length > MAX_GLS) return { error: `At most ${MAX_GLS} excluded G/L accounts per user.` };
    if (raw.some((g) => !/^\d{1,10}$/.test(g))) return { error: 'A G/L account must be 1 to 10 digits.' };
    return { gls: [...new Set(raw.map(glNo))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })) };
}

/** Set of a user's excluded G/L accounts (null = none). */
const glSet = (entry) => (entry?.excludeGls?.length ? new Set(entry.excludeGls.map(glNo)) : null);

/** Row predicate of a scope (null = everything). Works on spend, budget, drill-down and NSV rows alike. */
function predicate(scope) {
    if (!scope || scope.all) return null;
    const c = new Set(scope.categories.map(norm)); const r = new Set(scope.ranges.map(norm)); const t = new Set(scope.types.map((x) => { const [a, b] = x.split(SEP); return typeKey(a, b); }));
    return (row) => (c.size > 0 && c.has(norm(row.ItemCategory)))
        || (r.size > 0 && !!row.ProductRange && r.has(norm(row.ProductRange)))
        || (t.size > 0 && !!row.ProductType && t.has(typeKey(row.ProductRange, row.ProductType)));
}

const validEmail = (e) => EMAIL_RE.test(String(e ?? '').trim().toLowerCase());

module.exports = { SETTING, SEP, validateScope, validateGls, glSet, glNo, predicate, validEmail, norm, typeKey };
