/*
   What MT Command Centre keeps itself (SAP stays the system of record for orders, deliveries, billing, stock, FI):
     member      app roles + data scope per user (sales orgs, plants)
     entity      workflow objects as versioned JSON: segments, variants, BOP runs, document batches, ASNs,
                 appointments, claims, cash cases, receipts, tasks. Optimistic concurrency on `version`.
     idem        Idempotency-Key store (24 h): a repeated POST returns the first answer, never a second SAP document
     audit       append-only, hash-chained (SHA-256 of previous hash + entry); verify() walks the chain
     counter     human numbers (RUN-1001, BAT-1001, CLM-1001 ...)
     setting     app settings (JSON)
   Postgres schema mt_command_centre, created on first use (CREATE ... IF NOT EXISTS, additive only).
   MTCC_STORE=memory keeps it in memory (unit tests, e2e mock server) - never on a server.
*/
const crypto = require('crypto');

const SCHEMA = 'mt_command_centre';
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const IDEM_TTL_MS = 24 * 3600 * 1000;

class Conflict extends Error { constructor(m) { super(m || 'Someone else changed this just now - reload and try again.'); this.status = 409; } }

/** JSON with object keys sorted at every level: Postgres jsonb reorders keys, so the hash must not depend on order. */
const canon = (v) => (Array.isArray(v) ? `[${v.map(canon).join(',')}]`
    : v && typeof v === 'object' ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v ?? null));

function auditHash(prev, e) {
    return sha(`${prev}|${e.at}|${e.actor}|${e.action}|${e.object}|${canon(JSON.parse(JSON.stringify(e.detail || {})))}`);
}

function pgStore(pool) {
    let ready;
    const init = () => ready || (ready = (async () => {
        await pool.query(`CREATE SCHEMA IF NOT EXISTS ${SCHEMA}`);
        await pool.query(`CREATE TABLE IF NOT EXISTS ${SCHEMA}.member (email text PRIMARY KEY, roles text[] NOT NULL DEFAULT '{}',
            scope jsonb NOT NULL DEFAULT '{}', updated_by text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`);
        await pool.query(`CREATE TABLE IF NOT EXISTS ${SCHEMA}.entity (kind text NOT NULL, id text NOT NULL, status text NOT NULL DEFAULT '',
            data jsonb NOT NULL, version int NOT NULL DEFAULT 1, created_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
            updated_by text, updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (kind, id))`);
        await pool.query(`CREATE INDEX IF NOT EXISTS entity_kind_status_idx ON ${SCHEMA}.entity (kind, status, updated_at DESC)`);
        await pool.query(`CREATE INDEX IF NOT EXISTS entity_kind_updated_idx ON ${SCHEMA}.entity (kind, updated_at DESC)`);
        await pool.query(`CREATE TABLE IF NOT EXISTS ${SCHEMA}.idem (key text PRIMARY KEY, actor text NOT NULL, hash text NOT NULL,
            state text NOT NULL, response jsonb, created_at timestamptz NOT NULL DEFAULT now())`);
        await pool.query(`CREATE TABLE IF NOT EXISTS ${SCHEMA}.audit (id bigserial PRIMARY KEY, at timestamptz NOT NULL, actor text NOT NULL,
            action text NOT NULL, object text NOT NULL DEFAULT '', detail jsonb NOT NULL DEFAULT '{}', prev_hash text NOT NULL, hash text NOT NULL)`);
        await pool.query(`CREATE INDEX IF NOT EXISTS audit_object_idx ON ${SCHEMA}.audit (object)`);
        await pool.query(`CREATE TABLE IF NOT EXISTS ${SCHEMA}.counter (name text PRIMARY KEY, n bigint NOT NULL)`);
        await pool.query(`CREATE TABLE IF NOT EXISTS ${SCHEMA}.setting (key text PRIMARY KEY, value jsonb NOT NULL, updated_by text NOT NULL,
            updated_at timestamptz NOT NULL DEFAULT now())`);
    })().catch((e) => { ready = undefined; throw e; }));

    const row = (r) => r && ({ ...r.data, id: r.id, kind: r.kind, status: r.status, version: r.version, createdBy: r.created_by,
        createdAt: r.created_at, updatedBy: r.updated_by, updatedAt: r.updated_at });
    const body = (d) => { const { id, kind, status, version, createdBy, createdAt, updatedBy, updatedAt, ...rest } = d; return rest; }; // eslint-disable-line no-unused-vars

    return {
        kind: 'postgres',
        async nextNo(name, start = 1001) {
            await init();
            const { rows: [r] } = await pool.query(`INSERT INTO ${SCHEMA}.counter (name, n) VALUES ($1, $2) ON CONFLICT (name)
                DO UPDATE SET n = ${SCHEMA}.counter.n + 1 RETURNING n`, [name, start]);
            return Number(r.n);
        },
        entities: {
            async get(kind, id) { await init(); return row((await pool.query(`SELECT * FROM ${SCHEMA}.entity WHERE kind=$1 AND id=$2`, [kind, id])).rows[0]) || null; },
            async list(kind, { status, limit = 500 } = {}) {
                await init();
                const st = status ? (Array.isArray(status) ? status : [status]) : null;
                return (await pool.query(`SELECT * FROM ${SCHEMA}.entity WHERE kind=$1 AND ($2::text[] IS NULL OR status = ANY($2))
                    ORDER BY updated_at DESC LIMIT $3`, [kind, st, Math.min(limit, 5000)])).rows.map(row);
            },
            async create(kind, id, data, actor) {
                await init();
                try {
                    const { rows: [r] } = await pool.query(`INSERT INTO ${SCHEMA}.entity (kind, id, status, data, created_by, updated_by)
                        VALUES ($1,$2,$3,$4,$5,$5) RETURNING *`, [kind, id, data.status || '', JSON.stringify(body(data)), actor]);
                    return row(r);
                } catch (e) { if (e.code === '23505') throw new Conflict(`${kind} ${id} exists already.`); throw e; }
            },
            /** fn(current) -> next data; refused when version moved since `expected` (omit to skip the check). */
            async update(kind, id, fn, actor, expected) {
                await init();
                const c = await pool.connect();
                try {
                    await c.query('BEGIN');
                    const cur = row((await c.query(`SELECT * FROM ${SCHEMA}.entity WHERE kind=$1 AND id=$2 FOR UPDATE`, [kind, id])).rows[0]);
                    if (!cur) { await c.query('ROLLBACK'); return null; }
                    if (expected != null && Number(expected) !== cur.version) throw new Conflict();
                    const next = await fn(clone(cur));
                    const { rows: [r] } = await c.query(`UPDATE ${SCHEMA}.entity SET status=$3, data=$4, version=version+1, updated_by=$5, updated_at=now()
                        WHERE kind=$1 AND id=$2 RETURNING *`, [kind, id, next.status || '', JSON.stringify(body(next)), actor]);
                    await c.query('COMMIT');
                    return row(r);
                } catch (e) { await c.query('ROLLBACK').catch(() => null); throw e; } finally { c.release(); }
            },
        },
        members: {
            async get(email) { await init(); const r = (await pool.query(`SELECT * FROM ${SCHEMA}.member WHERE email=$1`, [email])).rows[0]; return r ? { email: r.email, roles: r.roles, scope: r.scope } : null; },
            async list() { await init(); return (await pool.query(`SELECT * FROM ${SCHEMA}.member ORDER BY email`)).rows.map((r) => ({ email: r.email, roles: r.roles, scope: r.scope, updatedBy: r.updated_by, updatedAt: r.updated_at })); },
            async set(email, roles, scope, actor) {
                await init();
                await pool.query(`INSERT INTO ${SCHEMA}.member (email, roles, scope, updated_by) VALUES ($1,$2,$3,$4) ON CONFLICT (email)
                    DO UPDATE SET roles=EXCLUDED.roles, scope=EXCLUDED.scope, updated_by=EXCLUDED.updated_by, updated_at=now()`, [email, roles, JSON.stringify(scope || {}), actor]);
            },
        },
        idem: {
            /** -> { state:'new' } (claimed) | { state:'done', response } | { state:'running' } | { state:'mismatch' } */
            async claim(key, actor, hash) {
                await init();
                await pool.query(`DELETE FROM ${SCHEMA}.idem WHERE created_at < now() - interval '24 hours'`);
                const ins = await pool.query(`INSERT INTO ${SCHEMA}.idem (key, actor, hash, state) VALUES ($1,$2,$3,'running') ON CONFLICT (key) DO NOTHING RETURNING key`, [key, actor, hash]);
                if (ins.rowCount) return { state: 'new' };
                const r = (await pool.query(`SELECT * FROM ${SCHEMA}.idem WHERE key=$1`, [key])).rows[0];
                if (!r || r.actor !== actor || r.hash !== hash) return { state: 'mismatch' };
                return r.state === 'done' ? { state: 'done', response: r.response } : { state: 'running' };
            },
            async finish(key, response) { await init(); await pool.query(`UPDATE ${SCHEMA}.idem SET state='done', response=$2 WHERE key=$1`, [key, JSON.stringify(response)]); },
            async release(key) { await init(); await pool.query(`DELETE FROM ${SCHEMA}.idem WHERE key=$1 AND state='running'`, [key]); },
        },
        audit: {
            async add(actor, action, object, detail) {
                await init();
                const c = await pool.connect();
                try {
                    await c.query('BEGIN');
                    await c.query(`SELECT pg_advisory_xact_lock(hashtext('${SCHEMA}.audit'))`);
                    const prev = (await c.query(`SELECT hash FROM ${SCHEMA}.audit ORDER BY id DESC LIMIT 1`)).rows[0]?.hash || 'GENESIS';
                    const e = { at: new Date().toISOString(), actor, action, object: object || '', detail: detail || {} };
                    await c.query(`INSERT INTO ${SCHEMA}.audit (at, actor, action, object, detail, prev_hash, hash) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
                        [e.at, actor, action, e.object, JSON.stringify(e.detail), prev, auditHash(prev, e)]);
                    await c.query('COMMIT');
                } catch (err) { await c.query('ROLLBACK').catch(() => null); console.error('[mt-command-centre] audit', err.message); } finally { c.release(); }
            },
            async list({ object, limit = 200 } = {}) {
                await init();
                return (await pool.query(`SELECT * FROM ${SCHEMA}.audit WHERE ($1::text IS NULL OR object=$1) ORDER BY id DESC LIMIT $2`, [object || null, Math.min(limit, 2000)]))
                    .rows.map((a) => ({ id: Number(a.id), at: new Date(a.at).toISOString(), actor: a.actor, action: a.action, object: a.object, detail: a.detail }));
            },
            async verify() {
                await init();
                const { rows } = await pool.query(`SELECT * FROM ${SCHEMA}.audit ORDER BY id`);
                let prev = 'GENESIS';
                for (const a of rows) {
                    const e = { at: new Date(a.at).toISOString(), actor: a.actor, action: a.action, object: a.object, detail: a.detail };
                    if (a.prev_hash !== prev || a.hash !== auditHash(prev, e)) return { ok: false, entries: rows.length, brokenAt: Number(a.id) };
                    prev = a.hash;
                }
                return { ok: true, entries: rows.length };
            },
        },
        settings: {
            async get(key) { await init(); return (await pool.query(`SELECT value FROM ${SCHEMA}.setting WHERE key=$1`, [key])).rows[0]?.value ?? null; },
            async set(key, value, actor) {
                await init();
                await pool.query(`INSERT INTO ${SCHEMA}.setting (key, value, updated_by) VALUES ($1,$2,$3) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value,
                    updated_by=EXCLUDED.updated_by, updated_at=now()`, [key, JSON.stringify(value), actor]);
            },
        },
    };
}

function memoryStore() {
    const db = { entity: new Map(), members: new Map(), idem: new Map(), audit: [], counters: new Map(), settings: new Map() };
    const now = () => new Date().toISOString();
    const k = (kind, id) => `${kind}\u0000${id}`;
    let auditId = 0;
    return {
        kind: 'memory',
        async nextNo(name, start = 1001) { const n = db.counters.has(name) ? db.counters.get(name) + 1 : start; db.counters.set(name, n); return n; },
        entities: {
            async get(kind, id) { return clone(db.entity.get(k(kind, id))) || null; },
            async list(kind, { status, limit = 500 } = {}) {
                const st = status ? (Array.isArray(status) ? status : [status]) : null;
                return clone([...db.entity.values()].filter((e) => e.kind === kind && (!st || st.includes(e.status)))
                    .sort((a, b) => (b.updatedAt > a.updatedAt ? 1 : b.updatedAt < a.updatedAt ? -1 : 0)).slice(0, limit));
            },
            async create(kind, id, data, actor) {
                if (db.entity.has(k(kind, id))) throw new Conflict(`${kind} ${id} exists already.`);
                const t = now();
                const e = { ...clone(data), id, kind, status: data.status || '', version: 1, createdBy: actor, createdAt: t, updatedBy: actor, updatedAt: t };
                db.entity.set(k(kind, id), e);
                return clone(e);
            },
            async update(kind, id, fn, actor, expected) {
                const cur = db.entity.get(k(kind, id));
                if (!cur) return null;
                if (expected != null && Number(expected) !== cur.version) throw new Conflict();
                const next = await fn(clone(cur));
                const e = { ...next, id, kind, status: next.status || '', version: cur.version + 1, createdBy: cur.createdBy, createdAt: cur.createdAt, updatedBy: actor, updatedAt: now() };
                db.entity.set(k(kind, id), e);
                return clone(e);
            },
        },
        members: {
            async get(email) { return clone(db.members.get(email)) || null; },
            async list() { return clone([...db.members.values()]).sort((a, b) => a.email.localeCompare(b.email)); },
            async set(email, roles, scope, actor) { db.members.set(email, { email, roles: [...roles], scope: clone(scope || {}), updatedBy: actor, updatedAt: now() }); },
        },
        idem: {
            async claim(key, actor, hash) {
                const r = db.idem.get(key);
                if (r && Date.now() - r.at > IDEM_TTL_MS) db.idem.delete(key);
                const cur = db.idem.get(key);
                if (!cur) { db.idem.set(key, { actor, hash, state: 'running', at: Date.now() }); return { state: 'new' }; }
                if (cur.actor !== actor || cur.hash !== hash) return { state: 'mismatch' };
                return cur.state === 'done' ? { state: 'done', response: clone(cur.response) } : { state: 'running' };
            },
            async finish(key, response) { const r = db.idem.get(key); if (r) { r.state = 'done'; r.response = clone(response); } },
            async release(key) { const r = db.idem.get(key); if (r && r.state === 'running') db.idem.delete(key); },
        },
        audit: {
            async add(actor, action, object, detail) {
                const prev = db.audit.length ? db.audit[db.audit.length - 1].hash : 'GENESIS';
                const e = { id: ++auditId, at: now(), actor, action, object: object || '', detail: clone(detail || {}) };
                db.audit.push({ ...e, prevHash: prev, hash: auditHash(prev, e) });
            },
            async list({ object, limit = 200 } = {}) {
                return clone(db.audit.filter((a) => !object || a.object === object).slice(-limit).reverse())
                    .map(({ prevHash, hash, ...a }) => a); // eslint-disable-line no-unused-vars
            },
            async verify() {
                let prev = 'GENESIS';
                for (const a of db.audit) {
                    if (a.prevHash !== prev || a.hash !== auditHash(prev, a)) return { ok: false, entries: db.audit.length, brokenAt: a.id };
                    prev = a.hash;
                }
                return { ok: true, entries: db.audit.length };
            },
            _raw: db.audit,
        },
        settings: {
            async get(key) { return db.settings.has(key) ? clone(db.settings.get(key)) : null; },
            async set(key, value) { db.settings.set(key, clone(value)); },
        },
    };
}

let current = null;
function getStore() {
    if (!current) current = (process.env.MTCC_STORE || '').trim().toLowerCase() === 'memory' ? memoryStore() : pgStore(require('../db').pool);
    return current;
}
function resetMemoryStore() { current = memoryStore(); return current; }

module.exports = { getStore, resetMemoryStore, memoryStore, pgStore, Conflict, sha };
