/**
 * DB Dashboard backend (Super Admin / Admin only) — one read-only overview of Postgres health, size, per-app storage,
 * optimisation findings and the server / process / load-balancer layout, for PRD and DEV side by side.
 *
 *   GET /admin/db-monitor            -> { success, generatedAt, cached, environments: { prd, dev }, host, pm2, loadBalancer }
 *   GET /admin/db-monitor?refresh=1  -> same, bypassing the 20 s cache
 *   GET /admin/db-monitor/history    -> daily-ish size snapshots for the growth chart
 *
 * It sits under /api/admin/, a prefix the audit-capa-api nginx already forwards to this backend.
 *
 * READ ONLY by construction: every query runs inside `BEGIN READ ONLY` with a statement_timeout, and nothing here
 * runs VACUUM/REINDEX/DROP — the optimisation tab only prints the SQL for a DBA to review and run. The one write is
 * the size-history snapshot into this backend's own emami_apps.dbmon_size_history table.
 *
 * Which databases: this backend's own pool (PGDATABASE) is one of them — it is "dev" when the database name starts
 * with "dev", otherwise "prd". The other environment needs its own credentials in this backend's .env:
 *   DBMON_PRD_PGHOST / _PGPORT / _PGDATABASE / _PGUSER / _PGPASSWORD      (and the same with DBMON_DEV_)
 * A read-only role is strongly recommended (GRANT pg_monitor + CONNECT + USAGE/SELECT on the app schemas is enough).
 * An environment with no credentials is shown as "not configured" rather than failing the whole page.
 *
 * Host / PM2 / nginx data describes the machine THIS process runs on (both hub backends share 172.17.2.21, so one
 * answer covers both environments; PM2 apps are tagged dev/prd from their "-dev" name suffix).
 */
const express = require('express');
const os = require('os');
const fs = require('fs');
const net = require('net');
const http = require('http');
const { execFile } = require('child_process');
const { Pool } = require('pg');
const { pool: ownPool } = require('./db');

const CACHE_MS = 20_000;
const QUERY_TIMEOUT_MS = 15_000;
const SNAPSHOT_EVERY_MS = 6 * 60 * 60 * 1000;

/** Schema -> the Emami Apps application(s) it belongs to. Anything not listed is grouped under its own schema name
 * with `app: null`, so a new app's schema still shows up (just without a friendly label) until it is added here. */
const SCHEMA_APPS = {
    emami_apps: { app: 'Emami Apps Hub', note: 'Access, users, sessions, usage, app stages' },
    samadhan: { app: 'Samadhan Service Desk' },
    ccb: { app: 'Change Control (CCB)' },
    dev_tracker: { app: 'Dev Tracker' },
    audit_capa: { app: 'Audit & CAPA' },
    cost_watch: { app: 'Costing Cockpit - Cost Watch' },
    timesheet: { app: 'Timesheet' },
    mould: { app: 'Mould Health Check' },
    mouldhealthcheck: { app: 'Mould Health Check' },
    tms: { app: 'SmarTruck TMS (Logistic Hub)' },
    smartruck_tms: { app: 'SmarTruck TMS (Logistic Hub)' },
    rate_auction: { app: 'Rate Auction' },
    rc_portal: { app: 'RC Portal' },
    expense: { app: 'Expense' },
    publicity_expenses: { app: 'Marketing Spend Analysis' },
    change_control: { app: 'IT Change Control' },
    order_to_cash: { app: 'Order to Cash' },
    public: { app: 'Shared / public schema' },
};
const SYSTEM_SCHEMAS = ['pg_catalog', 'information_schema', 'pg_toast'];

/** Environment name of this process's own database. */
const OWN_ENV = /^dev/i.test(process.env.PGDATABASE || '') ? 'dev' : 'prd';

function envConfig(env) {
    const p = `DBMON_${env.toUpperCase()}_`;
    const host = process.env[`${p}PGHOST`];
    if (!host) return null;
    return {
        host,
        port: Number(process.env[`${p}PGPORT`] || 5432),
        database: process.env[`${p}PGDATABASE`],
        user: process.env[`${p}PGUSER`],
        password: process.env[`${p}PGPASSWORD`],
    };
}

const extraPools = {};
function poolFor(env) {
    const cfg = envConfig(env);
    if (cfg) {
        if (!extraPools[env]) {
            extraPools[env] = new Pool({ ...cfg, max: 2, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 8_000, application_name: 'emami-hub-db-dashboard' });
            extraPools[env].on('error', (e) => console.error(`[db-monitor] ${env} pool error:`, e.message));
        }
        return { pool: extraPools[env], source: 'dbmon-credentials' };
    }
    if (env === OWN_ENV) return { pool: ownPool, source: 'own-pool' };
    return null;
}

/** Runs `fn(client)` inside a read-only transaction with a statement timeout. */
async function readOnly(pool, fn) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN READ ONLY');
        await client.query(`SET LOCAL statement_timeout = ${QUERY_TIMEOUT_MS}`);
        const out = await fn(client);
        await client.query('COMMIT');
        return out;
    } catch (err) {
        try { await client.query('ROLLBACK'); } catch { /* connection may be gone */ }
        throw err;
    } finally {
        client.release();
    }
}

/** One query that is allowed to fail on its own (a missing extension / privilege) without sinking the whole report. */
async function soft(client, sql, params, fallback) {
    try {
        await client.query('SAVEPOINT s');
        const r = await client.query(sql, params);
        await client.query('RELEASE SAVEPOINT s');
        return r.rows;
    } catch (err) {
        try { await client.query('ROLLBACK TO SAVEPOINT s'); } catch { /* ignore */ }
        return fallback === undefined ? { error: err.message } : fallback;
    }
}

const num = (v) => (v === null || v === undefined ? 0 : Number(v));

async function collectDatabase(env) {
    const target = poolFor(env);
    if (!target) return { env, configured: false, error: `Not configured. Add DBMON_${env.toUpperCase()}_PGHOST / PGPORT / PGDATABASE / PGUSER / PGPASSWORD to this backend's .env (a read-only monitoring role is enough).` };
    const started = Date.now();
    try {
        const data = await readOnly(target.pool, async (c) => {
            const q = async (sql, params) => (await c.query(sql, params)).rows;

            const [core] = await q(`
                SELECT current_database() AS database, version() AS version, pg_postmaster_start_time() AS started_at,
                       pg_database_size(current_database()) AS size_bytes, pg_is_in_recovery() AS in_recovery,
                       (SELECT setting::int FROM pg_settings WHERE name = 'max_connections') AS max_connections,
                       (SELECT setting::int FROM pg_settings WHERE name = 'superuser_reserved_connections') AS reserved_connections`);
            const settings = await q(`SELECT name, setting, unit FROM pg_settings WHERE name IN
                ('shared_buffers','work_mem','maintenance_work_mem','effective_cache_size','max_wal_size','checkpoint_timeout',
                 'autovacuum','autovacuum_vacuum_scale_factor','autovacuum_max_workers','random_page_cost','max_worker_processes','wal_level','timezone')`);

            const [stat] = await q(`
                SELECT numbackends, xact_commit, xact_rollback, blks_read, blks_hit, tup_returned, tup_fetched, tup_inserted,
                       tup_updated, tup_deleted, conflicts, temp_files, temp_bytes, deadlocks, stats_reset
                  FROM pg_stat_database WHERE datname = current_database()`);
            const [age] = await q(`SELECT age(datfrozenxid) AS xid_age FROM pg_database WHERE datname = current_database()`);

            const connections = await q(`
                SELECT COALESCE(NULLIF(state, ''), 'background') AS state, count(*)::int AS n
                  FROM pg_stat_activity WHERE datname = current_database() GROUP BY 1 ORDER BY 2 DESC`);
            const [connTotals] = await q(`SELECT count(*)::int AS total_all_databases FROM pg_stat_activity WHERE backend_type = 'client backend'`);
            const connByApp = await q(`
                SELECT COALESCE(NULLIF(application_name, ''), '(unnamed)') AS application, usename AS role, count(*)::int AS n,
                       count(*) FILTER (WHERE state = 'active')::int AS active,
                       count(*) FILTER (WHERE state LIKE 'idle in transaction%')::int AS idle_in_tx
                  FROM pg_stat_activity WHERE datname = current_database() AND backend_type = 'client backend'
                 GROUP BY 1, 2 ORDER BY n DESC LIMIT 25`);
            const longRunning = await q(`
                SELECT pid, usename AS role, COALESCE(NULLIF(application_name, ''), '(unnamed)') AS application, state,
                       EXTRACT(EPOCH FROM (now() - query_start))::int AS seconds,
                       EXTRACT(EPOCH FROM (now() - xact_start))::int AS tx_seconds,
                       wait_event_type, wait_event, left(regexp_replace(query, '\\s+', ' ', 'g'), 220) AS query
                  FROM pg_stat_activity
                 WHERE datname = current_database() AND pid <> pg_backend_pid() AND backend_type = 'client backend'
                   AND ((state = 'active' AND now() - query_start > interval '10 seconds')
                     OR (state LIKE 'idle in transaction%' AND now() - xact_start > interval '30 seconds'))
                 ORDER BY COALESCE(xact_start, query_start) ASC LIMIT 15`);
            const [locks] = await q(`SELECT count(*) FILTER (WHERE NOT granted)::int AS waiting, count(*)::int AS total FROM pg_locks`);
            const blocked = await q(`
                SELECT blocked.pid AS blocked_pid, blocking.pid AS blocking_pid,
                       EXTRACT(EPOCH FROM (now() - blocked.query_start))::int AS waiting_seconds,
                       left(regexp_replace(blocked.query, '\\s+', ' ', 'g'), 160) AS blocked_query,
                       left(regexp_replace(blocking.query, '\\s+', ' ', 'g'), 160) AS blocking_query
                  FROM pg_stat_activity blocked
                  JOIN LATERAL unnest(pg_blocking_pids(blocked.pid)) AS b(pid) ON true
                  JOIN pg_stat_activity blocking ON blocking.pid = b.pid
                 WHERE blocked.datname = current_database() ORDER BY waiting_seconds DESC LIMIT 10`);

            // Size by schema (heap + indexes + TOAST), with the biggest relations rolled up.
            const schemas = await q(`
                SELECT n.nspname AS schema,
                       count(*) FILTER (WHERE c.relkind IN ('r','p','m'))::int AS tables,
                       COALESCE(sum(pg_total_relation_size(c.oid)) FILTER (WHERE c.relkind IN ('r','p','m')), 0)::bigint AS total_bytes,
                       COALESCE(sum(pg_table_size(c.oid)) FILTER (WHERE c.relkind IN ('r','p','m')), 0)::bigint AS table_bytes,
                       COALESCE(sum(pg_indexes_size(c.oid)) FILTER (WHERE c.relkind IN ('r','p','m')), 0)::bigint AS index_bytes,
                       COALESCE(sum(c.reltuples) FILTER (WHERE c.relkind IN ('r','p','m') AND c.reltuples > 0), 0)::bigint AS est_rows
                  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
                 WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_toast%' AND n.nspname NOT LIKE 'pg_temp%'
                   AND c.relkind IN ('r','p','m')
                 GROUP BY n.nspname ORDER BY total_bytes DESC`);

            const tables = await q(`
                SELECT s.schemaname AS schema, s.relname AS "table",
                       pg_total_relation_size(s.relid) AS total_bytes, pg_relation_size(s.relid) AS table_bytes,
                       pg_indexes_size(s.relid) AS index_bytes,
                       GREATEST(pg_total_relation_size(s.relid) - pg_relation_size(s.relid) - pg_indexes_size(s.relid), 0) AS toast_bytes,
                       s.n_live_tup AS live_rows, s.n_dead_tup AS dead_rows,
                       s.seq_scan, s.idx_scan, s.n_tup_ins AS inserts, s.n_tup_upd AS updates, s.n_tup_del AS deletes,
                       s.last_vacuum, s.last_autovacuum, s.last_analyze, s.last_autoanalyze
                  FROM pg_stat_user_tables s ORDER BY pg_total_relation_size(s.relid) DESC LIMIT 40`);

            // ---- optimisation findings -------------------------------------------------------------------------
            const bloat = await q(`
                SELECT schemaname AS schema, relname AS "table", n_live_tup AS live_rows, n_dead_tup AS dead_rows,
                       round(100.0 * n_dead_tup / NULLIF(n_live_tup + n_dead_tup, 0), 1) AS dead_pct,
                       pg_total_relation_size(relid) AS total_bytes, last_autovacuum, last_vacuum
                  FROM pg_stat_user_tables WHERE n_dead_tup > 5000 AND n_dead_tup > 0.1 * GREATEST(n_live_tup, 1)
                 ORDER BY n_dead_tup DESC LIMIT 20`);
            const unusedIndexes = await q(`
                SELECT s.schemaname AS schema, s.relname AS "table", s.indexrelname AS "index", s.idx_scan,
                       pg_relation_size(s.indexrelid) AS bytes, pg_get_indexdef(s.indexrelid) AS definition
                  FROM pg_stat_user_indexes s JOIN pg_index i ON i.indexrelid = s.indexrelid
                 WHERE s.idx_scan = 0 AND NOT i.indisunique AND NOT i.indisprimary AND pg_relation_size(s.indexrelid) > 1024 * 1024
                 ORDER BY pg_relation_size(s.indexrelid) DESC LIMIT 20`);
            const duplicateIndexes = await q(`
                SELECT n.nspname AS schema, t.relname AS "table",
                       array_agg(ic.relname ORDER BY ic.relname) AS indexes, sum(pg_relation_size(i.indexrelid))::bigint AS bytes
                  FROM pg_index i JOIN pg_class ic ON ic.oid = i.indexrelid JOIN pg_class t ON t.oid = i.indrelid
                  JOIN pg_namespace n ON n.oid = t.relnamespace
                 WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_toast%'
                 GROUP BY n.nspname, t.relname, i.indrelid, i.indkey::text, i.indclass::text, COALESCE(i.indpred::text, ''), COALESCE(i.indexprs::text, '')
                HAVING count(*) > 1 ORDER BY sum(pg_relation_size(i.indexrelid)) DESC LIMIT 15`);
            const seqScanHeavy = await q(`
                SELECT schemaname AS schema, relname AS "table", seq_scan, COALESCE(idx_scan, 0) AS idx_scan, n_live_tup AS live_rows,
                       pg_total_relation_size(relid) AS total_bytes
                  FROM pg_stat_user_tables WHERE seq_scan > 1000 AND n_live_tup > 10000 AND seq_scan > 5 * COALESCE(idx_scan, 0)
                 ORDER BY seq_scan * n_live_tup DESC LIMIT 15`);
            const neverVacuumed = await q(`
                SELECT schemaname AS schema, relname AS "table", n_live_tup AS live_rows, pg_total_relation_size(relid) AS total_bytes
                  FROM pg_stat_user_tables WHERE last_vacuum IS NULL AND last_autovacuum IS NULL AND n_live_tup > 10000
                 ORDER BY n_live_tup DESC LIMIT 15`);
            const hitRatios = await q(`
                SELECT schemaname AS schema, relname AS "table", heap_blks_read, heap_blks_hit,
                       round(100.0 * heap_blks_hit / NULLIF(heap_blks_hit + heap_blks_read, 0), 1) AS hit_pct
                  FROM pg_statio_user_tables WHERE heap_blks_read > 1000 ORDER BY heap_blks_read DESC LIMIT 10`);

            const slowQueries = await soft(c, `
                SELECT calls, round(total_exec_time::numeric / 1000, 1) AS total_seconds, round(mean_exec_time::numeric, 1) AS mean_ms,
                       round(max_exec_time::numeric, 0) AS max_ms, rows, left(regexp_replace(query, '\\s+', ' ', 'g'), 240) AS query
                  FROM pg_stat_statements WHERE dbid = (SELECT oid FROM pg_database WHERE datname = current_database())
                 ORDER BY total_exec_time DESC LIMIT 12`, [], null);

            const replication = await soft(c, `
                SELECT application_name, client_addr::text AS client, state, sync_state,
                       pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn)::bigint AS lag_bytes, replay_lag::text AS replay_lag
                  FROM pg_stat_replication`, [], []);
            const databases = await soft(c, `SELECT datname AS name, pg_database_size(datname) AS size_bytes FROM pg_database WHERE NOT datistemplate ORDER BY 2 DESC`, [], []);
            const extensions = await soft(c, `SELECT extname AS name, extversion AS version FROM pg_extension ORDER BY 1`, [], []);

            return {
                core, settings, stat, xidAge: num(age?.xid_age), connections, connTotals, connByApp, longRunning, locks, blocked,
                schemas, tables, bloat, unusedIndexes, duplicateIndexes, seqScanHeavy, neverVacuumed, hitRatios, slowQueries,
                replication, databases, extensions,
            };
        });
        return shape(env, target.source, data, Date.now() - started);
    } catch (err) {
        console.error(`[db-monitor] ${env} failed:`, err.message);
        return { env, configured: true, error: `Could not read the ${env.toUpperCase()} database: ${err.message}` };
    }
}

function shape(env, source, d, ms) {
    const maxConn = num(d.core.max_connections);
    const usedConn = num(d.connTotals?.total_all_databases);
    const hit = num(d.stat.blks_hit), read = num(d.stat.blks_read);
    const commits = num(d.stat.xact_commit), rollbacks = num(d.stat.xact_rollback);
    const cacheHitPct = hit + read > 0 ? (100 * hit) / (hit + read) : null;
    const rollbackPct = commits + rollbacks > 0 ? (100 * rollbacks) / (commits + rollbacks) : 0;
    const totalBytes = d.schemas.reduce((s, r) => s + num(r.total_bytes), 0);

    const apps = {};
    const schemas = d.schemas.map((s) => {
        const known = SCHEMA_APPS[s.schema];
        const row = {
            schema: s.schema, app: known?.app || null, note: known?.note || null, tables: num(s.tables), estRows: num(s.est_rows),
            totalBytes: num(s.total_bytes), tableBytes: num(s.table_bytes), indexBytes: num(s.index_bytes),
            sharePct: totalBytes ? (100 * num(s.total_bytes)) / totalBytes : 0,
        };
        const key = row.app || `Unmapped schema: ${s.schema}`;
        apps[key] = apps[key] || { app: key, mapped: !!row.app, schemas: [], tables: 0, estRows: 0, totalBytes: 0, tableBytes: 0, indexBytes: 0 };
        const a = apps[key];
        a.schemas.push(s.schema); a.tables += row.tables; a.estRows += row.estRows; a.totalBytes += row.totalBytes; a.tableBytes += row.tableBytes; a.indexBytes += row.indexBytes;
        return row;
    });
    const appList = Object.values(apps).sort((a, b) => b.totalBytes - a.totalBytes).map((a) => ({ ...a, sharePct: totalBytes ? (100 * a.totalBytes) / totalBytes : 0 }));

    const tables = d.tables.map((t) => ({
        schema: t.schema, table: t.table, app: SCHEMA_APPS[t.schema]?.app || null,
        totalBytes: num(t.total_bytes), tableBytes: num(t.table_bytes), indexBytes: num(t.index_bytes), toastBytes: num(t.toast_bytes),
        liveRows: num(t.live_rows), deadRows: num(t.dead_rows),
        deadPct: num(t.live_rows) + num(t.dead_rows) > 0 ? (100 * num(t.dead_rows)) / (num(t.live_rows) + num(t.dead_rows)) : 0,
        seqScan: num(t.seq_scan), idxScan: num(t.idx_scan), inserts: num(t.inserts), updates: num(t.updates), deletes: num(t.deletes),
        lastVacuum: t.last_autovacuum || t.last_vacuum || null, lastAnalyze: t.last_autoanalyze || t.last_analyze || null,
    }));

    const settings = Object.fromEntries(d.settings.map((s) => [s.name, s.unit ? `${s.setting} ${s.unit}` : s.setting]));
    const connByState = Object.fromEntries(d.connections.map((r) => [r.state, r.n]));
    const idleInTx = Object.entries(connByState).filter(([k]) => k.startsWith('idle in transaction')).reduce((s, [, v]) => s + v, 0);
    const unusedBytes = d.unusedIndexes.reduce((s, r) => s + num(r.bytes), 0);
    const dupBytes = d.duplicateIndexes.reduce((s, r) => s + num(r.bytes), 0);
    const bloatDead = d.bloat.reduce((s, r) => s + num(r.dead_rows), 0);

    // ---- health score & alerts ------------------------------------------------------------------------------------
    const alerts = [];
    const add = (level, title, detail) => alerts.push({ level, title, detail });
    const connPct = maxConn ? (100 * usedConn) / maxConn : 0;
    if (connPct >= 90) add('critical', 'Connections nearly exhausted', `${usedConn} of ${maxConn} slots in use (${connPct.toFixed(0)}%). New logins will start failing.`);
    else if (connPct >= 70) add('warning', 'High connection usage', `${usedConn} of ${maxConn} slots in use (${connPct.toFixed(0)}%).`);
    if (cacheHitPct !== null && cacheHitPct < 90) add('critical', 'Low cache hit ratio', `${cacheHitPct.toFixed(1)}% of reads came from cache; aim for 99%. Consider more shared_buffers / RAM or fixing seq scans.`);
    else if (cacheHitPct !== null && cacheHitPct < 97) add('warning', 'Cache hit ratio below target', `${cacheHitPct.toFixed(1)}% (target 99%).`);
    if (d.xidAge > 1_500_000_000) add('critical', 'Transaction ID wraparound risk', `Oldest unfrozen XID age is ${d.xidAge.toLocaleString()} (limit ~2.1 billion). Run VACUUM FREEZE.`);
    else if (d.xidAge > 1_000_000_000) add('warning', 'Transaction ID age is high', `${d.xidAge.toLocaleString()} - make sure autovacuum is keeping up.`);
    if (num(d.stat.deadlocks) > 0) add('warning', 'Deadlocks recorded', `${d.stat.deadlocks} since stats reset.`);
    if (d.blocked.length) add('critical', 'Queries blocked on locks', `${d.blocked.length} waiting; longest ${d.blocked[0].waiting_seconds}s.`);
    if (idleInTx > 0 && d.longRunning.some((r) => String(r.state).startsWith('idle in transaction'))) add('warning', 'Sessions idle in transaction', 'They hold locks and stop vacuum from cleaning dead rows. Look for code that forgets COMMIT/ROLLBACK.');
    if (d.longRunning.some((r) => r.state === 'active' && r.seconds > 60)) add('warning', 'Long-running queries', `${d.longRunning.filter((r) => r.state === 'active' && r.seconds > 60).length} active over 60 seconds.`);
    if (rollbackPct > 5) add('warning', 'High rollback rate', `${rollbackPct.toFixed(1)}% of transactions roll back.`);
    if (d.bloat.length) add('warning', 'Tables with dead-row bloat', `${d.bloat.length} tables carry ${bloatDead.toLocaleString()} dead rows. See Optimization.`);
    if (unusedBytes > 50 * 1024 * 1024) add('info', 'Unused indexes', `${d.unusedIndexes.length} indexes never used, ${(unusedBytes / 1048576).toFixed(0)} MB reclaimable (check they are not needed for rare reports first).`);
    if (d.duplicateIndexes.length) add('info', 'Duplicate indexes', `${d.duplicateIndexes.length} tables carry identical indexes (${(dupBytes / 1048576).toFixed(0)} MB across the set).`);
    if (d.replication.length === 0 && !d.core.in_recovery) add('info', 'No streaming replica attached', 'No standby is replicating from this server (fine for dev; for production confirm backups/DR elsewhere).');

    let score = 100;
    for (const a of alerts) score -= a.level === 'critical' ? 25 : a.level === 'warning' ? 8 : 2;
    score = Math.max(0, score);

    return {
        env, configured: true, source, queryMs: ms, status: score >= 85 ? 'healthy' : score >= 60 ? 'attention' : 'critical', score, alerts,
        database: d.core.database, version: String(d.core.version).replace(/\s+on\s+.*/, ''), startedAt: d.core.started_at, inRecovery: !!d.core.in_recovery,
        sizeBytes: num(d.core.size_bytes), userDataBytes: totalBytes, statsResetAt: d.stat.stats_reset,
        connections: { used: usedConn, max: maxConn, pct: connPct, thisDatabase: num(d.stat.numbackends), byState: connByState, byApp: d.connByApp, idleInTx },
        throughput: {
            cacheHitPct, commits, rollbacks, rollbackPct, deadlocks: num(d.stat.deadlocks), tempFiles: num(d.stat.temp_files), tempBytes: num(d.stat.temp_bytes),
            rowsReturned: num(d.stat.tup_returned), rowsFetched: num(d.stat.tup_fetched), inserts: num(d.stat.tup_inserted), updates: num(d.stat.tup_updated), deletes: num(d.stat.tup_deleted),
        },
        xidAge: d.xidAge, locks: { waiting: num(d.locks.waiting), total: num(d.locks.total) }, blocked: d.blocked, longRunning: d.longRunning,
        settings, apps: appList, schemas, tables,
        optimization: {
            reclaimableIndexBytes: unusedBytes, duplicateIndexBytes: dupBytes, deadRows: bloatDead,
            bloat: d.bloat.map((r) => ({ schema: r.schema, table: r.table, liveRows: num(r.live_rows), deadRows: num(r.dead_rows), deadPct: num(r.dead_pct), totalBytes: num(r.total_bytes), lastVacuum: r.last_autovacuum || r.last_vacuum || null, fix: `VACUUM (ANALYZE) "${r.schema}"."${r.table}";` })),
            unusedIndexes: d.unusedIndexes.map((r) => ({ schema: r.schema, table: r.table, index: r.index, bytes: num(r.bytes), definition: r.definition, fix: `DROP INDEX CONCURRENTLY "${r.schema}"."${r.index}";` })),
            duplicateIndexes: d.duplicateIndexes.map((r) => ({ schema: r.schema, table: r.table, indexes: r.indexes, bytes: num(r.bytes) })),
            seqScanHeavy: d.seqScanHeavy.map((r) => ({ schema: r.schema, table: r.table, seqScan: num(r.seq_scan), idxScan: num(r.idx_scan), liveRows: num(r.live_rows), totalBytes: num(r.total_bytes) })),
            neverVacuumed: d.neverVacuumed.map((r) => ({ schema: r.schema, table: r.table, liveRows: num(r.live_rows), totalBytes: num(r.total_bytes), fix: `VACUUM (ANALYZE) "${r.schema}"."${r.table}";` })),
            lowCacheTables: d.hitRatios.filter((r) => r.hit_pct !== null && num(r.hit_pct) < 95).map((r) => ({ schema: r.schema, table: r.table, hitPct: num(r.hit_pct), diskReads: num(r.heap_blks_read) })),
            slowQueries: Array.isArray(d.slowQueries) ? d.slowQueries : null,
        },
        replication: d.replication, databases: d.databases, extensions: d.extensions,
    };
}

// ---- host, PM2 and nginx ------------------------------------------------------------------------------------------
function run(cmd, args, timeout = 5000) {
    return new Promise((resolve) => {
        execFile(cmd, args, { timeout, maxBuffer: 8 * 1024 * 1024 }, (err, stdout) => resolve(err ? { error: err.code === 'ENOENT' ? `${cmd} not available on this host` : err.message } : { out: stdout }));
    });
}

async function collectHost() {
    const cpus = os.cpus();
    const load = os.loadavg();
    const mem = { totalBytes: os.totalmem(), freeBytes: os.freemem() };
    const df = await run('df', ['-kP', '-x', 'tmpfs', '-x', 'devtmpfs', '-x', 'squashfs', '-x', 'overlay']);
    let disks = [];
    if (df.out) {
        disks = df.out.trim().split('\n').slice(1).map((l) => l.trim().split(/\s+/)).filter((p) => p.length >= 6)
            .map((p) => ({ filesystem: p[0], totalBytes: Number(p[1]) * 1024, usedBytes: Number(p[2]) * 1024, availBytes: Number(p[3]) * 1024, pct: parseInt(p[4], 10), mount: p.slice(5).join(' ') }))
            .filter((d) => Number.isFinite(d.totalBytes) && d.totalBytes > 0);
    }
    return {
        hostname: os.hostname(), platform: `${os.type()} ${os.release()}`, uptimeSeconds: os.uptime(), cpuCount: cpus.length, cpuModel: cpus[0]?.model || null,
        loadAvg: load, loadPct: cpus.length ? (100 * load[0]) / cpus.length : null, memory: { ...mem, usedBytes: mem.totalBytes - mem.freeBytes },
        disks, node: process.version, process: { pid: process.pid, uptimeSeconds: Math.round(process.uptime()), rssBytes: process.memoryUsage().rss, heapUsedBytes: process.memoryUsage().heapUsed },
        ownEnvironment: OWN_ENV,
    };
}

async function collectPm2() {
    const r = await run('pm2', ['jlist'], 8000);
    if (r.error) return { available: false, error: r.error, processes: [] };
    try {
        const start = r.out.indexOf('[');
        const list = JSON.parse(start >= 0 ? r.out.slice(start) : '[]');
        const processes = list.map((p) => {
            const name = p.name || '';
            const env = /-dev(\b|$)/i.test(name) ? 'dev' : 'prd';
            return {
                name, env, pid: p.pid || null, status: p.pm2_env?.status || 'unknown', restarts: p.pm2_env?.restart_time ?? 0, unstableRestarts: p.pm2_env?.unstable_restarts ?? 0,
                uptimeMs: p.pm2_env?.pm_uptime ? Date.now() - p.pm2_env.pm_uptime : null, cpu: p.monit?.cpu ?? null, memoryBytes: p.monit?.memory ?? null,
                mode: p.pm2_env?.exec_mode || null, instances: p.pm2_env?.instances ?? 1, cwd: p.pm2_env?.pm_cwd || null, nodeVersion: p.pm2_env?.node_version || null,
            };
        }).sort((a, b) => a.name.localeCompare(b.name));
        return { available: true, processes };
    } catch (err) {
        return { available: false, error: `Could not read PM2 output: ${err.message}`, processes: [] };
    }
}

/** Reads nginx's site configs (if this user may) and extracts upstream pools, server_names and proxy_pass targets. */
function readNginx() {
    const dirs = ['/etc/nginx/sites-enabled', '/etc/nginx/conf.d'];
    const files = [];
    for (const d of dirs) {
        try { for (const f of fs.readdirSync(d)) files.push(`${d}/${f}`); } catch { /* not readable here */ }
    }
    if (!files.length) return { available: false, error: 'nginx config is not readable from this host/user.', upstreams: [], routes: [] };
    const upstreams = [];
    const routes = [];
    for (const file of files) {
        let text;
        try { text = fs.readFileSync(file, 'utf8'); } catch { continue; }
        const clean = text.replace(/#.*$/gm, '');
        for (const m of clean.matchAll(/upstream\s+([\w.-]+)\s*\{([^}]*)\}/g)) {
            const servers = [...m[2].matchAll(/server\s+([^;\s]+)([^;]*);/g)].map((s) => ({ address: s[1], options: s[2].trim() }));
            const method = /\b(least_conn|ip_hash|hash\s+[^;]+|random[^;]*)\s*;/.exec(m[2])?.[1] || 'round-robin';
            upstreams.push({ name: m[1], method, servers, file });
        }
        for (const sb of clean.matchAll(/server\s*\{([\s\S]*?)\n\}/g)) {
            const names = /server_name\s+([^;]+);/.exec(sb[1])?.[1].trim() || '';
            for (const lm of sb[1].matchAll(/location\s+([~*=^\s]*\s*)?(\S+)\s*\{[^}]*?proxy_pass\s+([^;]+);/g)) {
                routes.push({ server: names, path: lm[2], target: lm[3].trim(), file });
            }
        }
    }
    return { available: true, upstreams, routes };
}

function probePort(host, port, timeoutMs = 1500) {
    return new Promise((resolve) => {
        const t0 = Date.now();
        const sock = net.connect({ host, port });
        const done = (ok, error) => { sock.destroy(); resolve({ ok, ms: ok ? Date.now() - t0 : null, error }); };
        sock.setTimeout(timeoutMs);
        sock.on('connect', () => done(true));
        sock.on('timeout', () => done(false, 'timeout'));
        sock.on('error', (e) => done(false, e.code || e.message));
    });
}
function probeHttp(port, path, timeoutMs = 2500) {
    return new Promise((resolve) => {
        const t0 = Date.now();
        const req = http.get({ host: '127.0.0.1', port, path, timeout: timeoutMs }, (res) => { res.resume(); resolve({ ok: res.statusCode < 500, status: res.statusCode, ms: Date.now() - t0 }); });
        req.on('timeout', () => { req.destroy(); resolve({ ok: false, error: 'timeout' }); });
        req.on('error', (e) => resolve({ ok: false, error: e.code || e.message }));
    });
}

async function collectLoadBalancer() {
    const nginx = readNginx();
    // Distinct local backends behind nginx (host:port) — probe each so a dead upstream is visible.
    const targets = new Map();
    const add = (raw, via) => {
        const m = /^(?:https?:\/\/)?(127\.0\.0\.1|localhost|\[::1\]|[\w.-]+):(\d{2,5})/.exec(raw);
        if (!m) return;
        const key = `${m[1]}:${m[2]}`;
        if (!targets.has(key)) targets.set(key, { host: m[1] === 'localhost' || m[1] === '[::1]' ? '127.0.0.1' : m[1], port: Number(m[2]), via: new Set() });
        targets.get(key).via.add(via);
    };
    nginx.routes.forEach((r) => add(r.target, r.path));
    nginx.upstreams.forEach((u) => u.servers.forEach((s) => add(s.address, `upstream ${u.name}`)));
    const probes = await Promise.all([...targets.values()].slice(0, 30).map(async (t) => {
        const tcp = await probePort(t.host, t.port);
        const isLocal = t.host === '127.0.0.1';
        const httpProbe = tcp.ok && isLocal ? await probeHttp(t.port, '/api/health') : null;
        return { host: t.host, port: t.port, usedBy: [...t.via].slice(0, 8), tcp, http: httpProbe };
    }));
    return { ...nginx, backends: probes.sort((a, b) => a.port - b.port) };
}

// ---- history ------------------------------------------------------------------------------------------------------
let historyReady = null;
function ensureHistory() {
    if (!historyReady) {
        historyReady = ownPool.query(`
            CREATE TABLE IF NOT EXISTS emami_apps.dbmon_size_history (
                id bigserial PRIMARY KEY, env text NOT NULL, captured_at timestamptz NOT NULL DEFAULT now(),
                db_bytes bigint NOT NULL, schema_bytes jsonb NOT NULL DEFAULT '{}'::jsonb
            )`).then(() => ownPool.query('CREATE INDEX IF NOT EXISTS dbmon_size_history_env_time ON emami_apps.dbmon_size_history (env, captured_at DESC)'))
            .catch((err) => { console.error('[db-monitor] history table failed:', err.message); historyReady = null; throw err; });
    }
    return historyReady;
}
async function recordSnapshot(envs) {
    try {
        await ensureHistory();
        for (const e of Object.values(envs)) {
            if (!e || !e.configured || e.error) continue;
            const last = await ownPool.query('SELECT captured_at FROM emami_apps.dbmon_size_history WHERE env = $1 ORDER BY captured_at DESC LIMIT 1', [e.env]);
            if (last.rows[0] && Date.now() - new Date(last.rows[0].captured_at).getTime() < SNAPSHOT_EVERY_MS) continue;
            const schemaBytes = Object.fromEntries(e.schemas.map((s) => [s.schema, s.totalBytes]));
            await ownPool.query('INSERT INTO emami_apps.dbmon_size_history (env, db_bytes, schema_bytes) VALUES ($1, $2, $3)', [e.env, e.sizeBytes, JSON.stringify(schemaBytes)]);
        }
    } catch (err) {
        console.error('[db-monitor] snapshot failed:', err.message);
    }
}

// ---- router -------------------------------------------------------------------------------------------------------
let cache = { at: 0, body: null, inflight: null };

async function build() {
    const [prd, dev, host, pm2, loadBalancer] = await Promise.all([collectDatabase('prd'), collectDatabase('dev'), collectHost(), collectPm2(), collectLoadBalancer()]);
    const environments = { prd, dev };
    recordSnapshot(environments);
    return { success: true, generatedAt: new Date().toISOString(), ownEnvironment: OWN_ENV, environments, host, pm2, loadBalancer };
}

function dbMonitorRouter(requireAccessManager) {
    const router = express.Router();

    router.get('/admin/db-monitor', requireAccessManager, async (req, res) => {
        try {
            const force = req.query.refresh === '1';
            if (!force && cache.body && Date.now() - cache.at < CACHE_MS) return res.json({ ...cache.body, cached: true });
            if (!cache.inflight) cache.inflight = build().finally(() => { cache.inflight = null; });
            const body = await cache.inflight;
            cache = { ...cache, at: Date.now(), body };
            res.json({ ...body, cached: false });
        } catch (err) {
            console.error('[db-monitor] build failed:', err.message);
            res.status(500).json({ success: false, error: 'Could not build the DB dashboard.' });
        }
    });

    router.get('/admin/db-monitor/history', requireAccessManager, async (req, res) => {
        try {
            await ensureHistory();
            const days = Math.min(Math.max(parseInt(req.query.days, 10) || 90, 1), 365);
            const { rows } = await ownPool.query(
                `SELECT env, captured_at, db_bytes, schema_bytes FROM emami_apps.dbmon_size_history
                  WHERE captured_at > now() - ($1 || ' days')::interval ORDER BY captured_at ASC`, [String(days)]);
            res.json({ success: true, points: rows.map((r) => ({ env: r.env, at: r.captured_at, dbBytes: Number(r.db_bytes), schemaBytes: r.schema_bytes })) });
        } catch (err) {
            res.status(500).json({ success: false, error: 'Could not load size history.' });
        }
    });

    // Keep a size history even when nobody opens the page: first snapshot a minute after start, then every 6 h.
    if (process.env.DBMON_HISTORY !== 'off' && require.main !== module && !process.env.JEST_WORKER_ID && !process.env.AWS_LAMBDA_FUNCTION_NAME) {
        setTimeout(() => { build().then((b) => { cache = { ...cache, at: Date.now(), body: b }; }).catch(() => {}); }, 60_000).unref();
        setInterval(() => { build().then((b) => { cache = { ...cache, at: Date.now(), body: b }; }).catch(() => {}); }, SNAPSHOT_EVERY_MS).unref();
    }
    return router;
}

module.exports = { dbMonitorRouter, SCHEMA_APPS, _test: { shape, SYSTEM_SCHEMAS } };
