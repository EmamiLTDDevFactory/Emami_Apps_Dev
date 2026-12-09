'use strict';
const { pool } = require('../db/pool');
const { setting } = require('./util');

/*
   Once a day (from the scheduled checks in lib/jobs.js): removes short-lived data that has served its purpose, so these
   tables stay small for ever. 2026-12-09, plan A2 in docs/v7/Samadhan-DB-Size-and-Performance-Plan.pdf.
   Tickets, conversations, history, audit and CSAT are never touched here. Days can be changed with the setting
   retention.days, e.g. {"aiInsights": 60}. The bell (notifications, 30 days) is purged by lib/jobs.js as before.
*/
const DEFAULT_DAYS = { aiInsights: 30, integrationCalls: 180, parkedMail: 90 };
const DAY_MS = 24 * 3600 * 1000;

const STEPS = [
    ['aiInsights', (d) => [`DELETE FROM samadhan.ai_insights WHERE "createdAt" < now() - make_interval(days => $1)`, [d]]],
    ['integrationCalls', (d) => [`DELETE FROM samadhan.integration_calls WHERE "createdAt" < now() - make_interval(days => $1)`, [d]]],
    ['parkedMail', (d) => [`DELETE FROM samadhan.parked_mail WHERE "receivedAt" < now() - make_interval(days => $1)`, [d]]],
    // Fixed: these are only useful for minutes or hours.
    ['presence', () => [`DELETE FROM samadhan.ticket_presence WHERE at < now() - interval '1 day'`, []]],
    ['idempotency', () => [`DELETE FROM samadhan.idempotency_keys WHERE "createdAt" < now() - interval '24 hours'`, []]],
    ['portalCodes', () => [`DELETE FROM samadhan.portal_codes WHERE expires < now() - interval '1 hour'`, []]],
];

const days = (v, fallback) => (Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 3650 ? Number(v) : fallback);

/** Runs the clean-up when the last run is a day old (or force). Returns rows removed per step. */
async function runDaily({ force = false } = {}) {
    const last = Number(await setting('retention.lastRunAt')) || 0;
    if (!force && Date.now() - last < DAY_MS - 10 * 60 * 1000) return { skipped: 'ran today' };
    const conf = { ...DEFAULT_DAYS, ...((await setting('retention.days')) || {}) };
    const out = {};
    for (const [name, sql] of STEPS) {
        try {
            const [text, params] = sql(days(conf[name], DEFAULT_DAYS[name]));
            out[name] = (await pool.query(text, params)).rowCount;
        } catch (err) {
            if (err.code !== '42P01') { out[name] = 'failed'; console.error(`[samadhan] retention ${name}:`, err.message); }
        }
    }
    await pool.query(`INSERT INTO samadhan.settings (key, value) VALUES ('retention.lastRunAt', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify(Date.now())]);
    return out;
}

module.exports = { DEFAULT_DAYS, runDaily };
