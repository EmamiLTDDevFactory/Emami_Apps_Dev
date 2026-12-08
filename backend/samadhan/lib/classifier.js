'use strict';
const { pool } = require('../db/pool');

/*
   Intake classifier (2026-12-01): suggests desk / application, category, sub-category, item, record type and resolver
   group for a new ticket from its subject and description - the way ServiceNow ("similar incidents") and Freshdesk
   (suggested fields) do it: by the tickets that were classified before.

   - Corpus: recent tickets whose classification a person set or confirmed (not ones the classifier guessed itself),
     newest first, at most CORPUS_MAX. Each becomes a TF-IDF vector of its words (subject counted twice, the first
     part of the description once; common mail words and fillers ignored; light stemming, so "printer" / "printers",
     "reset" / "resetting" meet).
   - Search: an inverted index (word -> tickets), so a query touches only tickets sharing a word with it - milliseconds
     with lakhs of tickets. The K most similar vote, weighted by similarity, on each label; a label's confidence is its
     share of the votes, scaled down when even the best match is weak.
   - Everything stays on the server; nothing is sent anywhere. The index is rebuilt in the background every
     REBUILD_MS (and on first use); a build reads at most CORPUS_MAX narrow rows.
*/

const CORPUS_MAX = 60000;
const REBUILD_MS = 30 * 60_000;
const K = 15;

const STOP = new Set(`a an the and or but if of to in on at by for from with without as is are was were be been being am i me my we our you your he she it its they them their this that these those
there here what which who whom when where why how all any both each few more most other some such no nor not only own same so than too very can will just do does did done doing have has had
having should would could may might must shall also please pls plz kindly kind dear sir madam mam team hi hello hey regards thanks thank thanking warm best fw fwd re rv sub subject
request requesting required require need needed urgent urgently asap issue issues problem problems help support query regarding ref reference attached attachment find below above
mail email message sent today yesterday tomorrow morning evening ji sirji bhai hai nahi ho raha rha kar karo please. dt dated no. emami limited ltd pvt`.split(/\s+/));

function stem(w) {
    if (w.length <= 4) return w;
    return w.replace(/(ingly|edly|ing|ied|ies|ed|es|s)$/, (m) => (m === 'ies' || m === 'ied' ? 'y' : ''));
}

/** Words of a text, stemmed, without stop words, numbers-only tokens or very short tokens (keeps codes like "s4" / "me21n"). */
function words(text) {
    // Cut first and keep the tag pattern bounded: a long run of '<' with no '>' must not make this quadratic (VAPT).
    return String(text ?? '').slice(0, 4000).toLowerCase().replace(/<[^<>]{0,200}>/g, ' ').replace(/&[a-z]+;/g, ' ')
        .split(/[^a-z0-9]+/).filter((w) => w.length >= 2 && !/^\d+$/.test(w) && !STOP.has(w)).map(stem);
}

function termsOf(subject, description) {
    const s = words(String(subject ?? '').slice(0, 300)).slice(0, 40);
    const d = words(String(description ?? '').slice(0, 600)).slice(0, 60);
    const tf = new Map();
    for (const w of s) tf.set(w, (tf.get(w) || 0) + 2);
    for (const w of d) tf.set(w, (tf.get(w) || 0) + 1);
    // Word pairs from the subject carry most of the meaning ("password reset", "printer jam").
    for (let i = 0; i + 1 < s.length; i++) { const b = `${s[i]}_${s[i + 1]}`; tf.set(b, (tf.get(b) || 0) + 2); }
    return tf;
}

let index = null; // { docs: [{labels}], postings: Map(term -> [[doc, weight]]), idf: Map, builtAt, size }
let building = null;

async function build() {
    const { rows } = await pool.query(
        `SELECT t.subject, left(t.description, 600) AS description, t."workspaceId", t."applicationId", t.category, t."function",
                ${(await hasItem()) ? 't.item' : 'NULL::text AS item'}, t.type, t."recordClass", t."groupId"
         FROM samadhan.tickets t
         WHERE t."deletedAt" IS NULL AND NOT t.spam AND NOT t.confidential AND t.category IS NOT NULL AND t.category <> ''
           AND COALESCE(t."classificationSource", 'manual') NOT IN ('default', 'ai')
           -- a suggestion counts once a person kept it to the end (resolved without changing it)
           AND NOT (COALESCE(t."categorySource", 'manual') IN ('suggested', 'ai') AND t."resolvedAt" IS NULL)
         ORDER BY t.id DESC LIMIT ${CORPUS_MAX}`,
    ).catch(async (err) => {
        // Before migration 7.16 there is no "categorySource": same query without that condition.
        if (err.code !== '42703') throw err;
        return pool.query(
            `SELECT t.subject, left(t.description, 600) AS description, t."workspaceId", t."applicationId", t.category, t."function",
                    NULL::text AS item, t.type, t."recordClass", t."groupId"
             FROM samadhan.tickets t WHERE t."deletedAt" IS NULL AND NOT t.spam AND NOT t.confidential AND t.category IS NOT NULL AND t.category <> ''
               AND COALESCE(t."classificationSource", 'manual') NOT IN ('default', 'ai') ORDER BY t.id DESC LIMIT ${CORPUS_MAX}`);
    });
    return buildIndex(rows);
}

/** An index from rows of { subject, description, workspaceId, applicationId, category, function, item, type, recordClass, groupId }. */
function buildIndex(rows) {
    const docs = [];
    const vecs = [];
    const df = new Map();
    for (const r of rows) {
        const tf = termsOf(r.subject, r.description);
        if (!tf.size) continue;
        docs.push({ workspaceId: r.workspaceId, applicationId: r.applicationId, category: r.category, function: r.function || null, item: r.item || null, type: r.type || null, recordClass: r.recordClass || null, groupId: r.groupId || null });
        vecs.push(tf);
        for (const t of tf.keys()) df.set(t, (df.get(t) || 0) + 1);
    }
    const n = docs.length;
    const idf = new Map();
    for (const [t, c] of df) idf.set(t, Math.log(1 + n / c));
    const postings = new Map();
    vecs.forEach((tf, d) => {
        let norm = 0;
        const w = [];
        for (const [t, c] of tf) { const x = (1 + Math.log(c)) * idf.get(t); w.push([t, x]); norm += x * x; }
        norm = Math.sqrt(norm) || 1;
        for (const [t, x] of w) { if (!postings.has(t)) postings.set(t, []); postings.get(t).push([d, x / norm]); }
    });
    return { docs, postings, idf, builtAt: Date.now(), size: n };
}

let itemCol = null;
async function hasItem() {
    if (itemCol === null) {
        itemCol = (await pool.query(`SELECT 1 FROM pg_attribute WHERE attrelid = to_regclass('samadhan.tickets') AND attname = 'item' AND NOT attisdropped`)).rows.length > 0;
    }
    return itemCol;
}

/** The current index (built on first use; rebuilt in the background when older than REBUILD_MS). */
async function current() {
    const stale = !index || Date.now() - index.builtAt > REBUILD_MS;
    if (stale && !building) {
        building = build().then((x) => { index = x; return x; }).catch((err) => { console.error('[samadhan] classifier build:', err.message); return index; }).finally(() => { building = null; });
    }
    if (!index) return building;
    return index;
}
const refresh = () => { itemCol = null; if (index) index.builtAt = 0; };

/**
 * Suggestions for a subject / description, optionally inside one desk (workspaceId) or application.
 * Returns { best: {labels..., confidence, categoryConfidence}, alternatives: [...], neighbours, corpus } or null.
 */
async function suggest(input) {
    return suggestFrom(await current(), input);
}

function suggestFrom(ix, { subject, description, workspaceId = null, applicationId = null }) {
    if (!ix || !ix.size) return null;
    const tf = termsOf(subject, description);
    if (!tf.size) return null;
    const q = [];
    let norm = 0;
    for (const [t, c] of tf) { const idf = ix.idf.get(t); if (!idf) continue; const x = (1 + Math.log(c)) * idf; q.push([t, x]); norm += x * x; }
    if (!q.length) return null;
    norm = Math.sqrt(norm);
    const score = new Map();
    for (const [t, x] of q) for (const [d, w] of ix.postings.get(t)) score.set(d, (score.get(d) || 0) + (x / norm) * w);
    let hits = [...score.entries()];
    if (applicationId) hits = hits.filter(([d]) => ix.docs[d].applicationId === Number(applicationId));
    else if (workspaceId) hits = hits.filter(([d]) => ix.docs[d].workspaceId === Number(workspaceId));
    hits.sort((a, b) => b[1] - a[1]);
    hits = hits.slice(0, K);
    if (!hits.length) return null;
    const top = hits[0][1];
    // Top-down vote: the category (with its desk) first, then the sub-category among those neighbours, then the item;
    // each level's confidence is its share of ALL the votes, so a level is only as sure as the levels above it.
    const total = hits.reduce((a, [, s]) => a + s, 0);
    const strength = Math.min(1, top / 0.45); // a weak best match (few shared words) lowers every confidence
    const conf = (w) => Math.round((w / total) * strength * 100) / 100;
    const vote = (list, keyOf) => {
        const m = new Map();
        for (const [d, s] of list) { const k = keyOf(ix.docs[d]); if (k === null || k === undefined || k === '') continue; const e = m.get(k) || { k, w: 0, list: [] }; e.w += s; e.list.push([d, s]); m.set(k, e); }
        return [...m.values()].sort((a, b) => b.w - a.w);
    };
    const pick = (cat) => {
        const doc0 = ix.docs[cat.list[0][0]];
        const sub = vote(cat.list, (d) => d.function)[0];
        const item = sub ? vote(sub.list, (d) => d.item)[0] : null;
        const deepest = item?.list ?? sub?.list ?? cat.list;
        const group = vote(cat.list, (d) => d.groupId)[0];
        const type = vote(deepest, (d) => (d.type || d.recordClass ? `${d.type ?? ''}\u0001${d.recordClass ?? ''}` : null))[0];
        const app = vote(cat.list, (d) => d.applicationId)[0];
        const [typeName, recordClass] = type ? type.k.split('\u0001') : [null, null];
        return {
            workspaceId: doc0.workspaceId, applicationId: app ? app.k : doc0.applicationId,
            category: doc0.category, function: sub ? sub.k : null, item: item ? item.k : null,
            type: typeName || null, recordClass: recordClass || null, groupId: group ? group.k : null,
            categoryConfidence: conf(cat.w), subConfidence: sub ? conf(sub.w) : 0, itemConfidence: item ? conf(item.w) : 0,
            groupConfidence: group ? conf(group.w) : 0,
            // Kept for callers that read one number: the full path's confidence.
            confidence: item ? conf(item.w) : sub ? conf(sub.w) : conf(cat.w),
        };
    };
    const cats = vote(hits, (d) => `${d.workspaceId}\u0001${d.category}`).slice(0, 3).map(pick);
    return { best: cats[0], alternatives: cats.slice(1), neighbours: hits.length, similarity: Math.round(top * 100) / 100, corpus: ix.size };
}

/**
 * What to apply automatically from a suggestion: each level down to the deepest one at or above `threshold`
 * (category, then sub-category, then item). Returns {} when even the category is not sure enough.
 */
function confident(best, threshold = 0.6) {
    if (!best || best.categoryConfidence < threshold) return {};
    const out = { workspaceId: best.workspaceId, applicationId: best.applicationId, category: best.category };
    if (best.function && best.subConfidence >= threshold) {
        out.function = best.function;
        if (best.item && best.itemConfidence >= threshold) out.item = best.item;
    }
    if (best.groupId && best.groupConfidence >= threshold) out.groupId = best.groupId;
    if (best.recordClass) out.recordClass = best.recordClass;
    if (best.type) out.type = best.type;
    return out;
}

module.exports = { buildIndex, confident, current, refresh, suggest, suggestFrom, termsOf, words };
