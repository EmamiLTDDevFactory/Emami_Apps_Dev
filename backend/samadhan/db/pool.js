'use strict';
const shared = require('../../db');

/*
   Samadhan's database access: the shared Emami Apps pool, with the schema name in ONE place.

   Every Samadhan query writes its tables as `samadhan.<table>`. The schema it really runs on is
   SAMADHAN_DB_SCHEMA (default `samadhan`); a new database gets it created at start-up. When the configured name is not
   literally `samadhan`, each statement's `samadhan.` prefix is rewritten to it.
   Only the SQL text is touched, never the parameters.
*/

const CONFIGURED = String(process.env.SAMADHAN_DB_SCHEMA || 'samadhan').trim();
if (!/^[a-z_][a-z0-9_]*$/.test(CONFIGURED)) throw new Error(`SAMADHAN_DB_SCHEMA must be a plain lower-case identifier, got "${CONFIGURED}"`);
const PREFIX = /(?<![\w."])samadhan\./g;

let active = CONFIGURED;
const activeSchema = () => active;

const rewrite = (text) => (active === 'samadhan' || typeof text !== 'string' ? text : text.replace(PREFIX, `${active}.`));
function rewriteArg(arg) {
    if (typeof arg === 'string') return rewrite(arg);
    if (arg && typeof arg === 'object' && typeof arg.text === 'string') return { ...arg, text: rewrite(arg.text) };
    return arg;
}

// 7.20: a write to a table that lib/cache.js caches drops this copy's cached copy as soon as the write returns, so a
// read right after a save (same request) is never stale. Other copies are told by the table's trigger (NOTIFY).
const CACHED_WRITE = /^\s*(?:INSERT\s+INTO|UPDATE|DELETE\s+FROM|TRUNCATE(?:\s+TABLE)?)\s+samadhan\.(settings|workspaces|applications|priority_matrix)\b/i;
function afterWrite(q, result) {
    const text = typeof q === 'string' ? q : q?.text;
    const m = typeof text === 'string' && CACHED_WRITE.exec(text);
    if (m) require('../lib/cache').invalidate(m[1].toLowerCase());
    return result;
}
const run = (target, q, rest) => {
    const r = target.query(rewriteArg(q), ...rest);
    return r && typeof r.then === 'function' ? r.then((x) => afterWrite(q, x)) : r;
};

const wrapClient = (client) => new Proxy(client, {
    get(target, prop) {
        if (prop === 'query') return (q, ...rest) => run(target, q, rest);
        const v = target[prop];
        return typeof v === 'function' ? v.bind(target) : v;
    },
});

const pool = {
    query: (q, ...rest) => run(shared.pool, q, rest),
    connect: async () => wrapClient(await shared.pool.connect()),
};

async function resolveSchema() {
    active = CONFIGURED;
    return active;
}

module.exports = { CONFIGURED, activeSchema, pool, resolveSchema, rewrite, sharedPool: shared.pool };
