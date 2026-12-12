'use strict';
const { ready } = require('../db/ready');
const { pool } = require('../db/pool');
const { MIN } = require('../constants');
const { ruleApplies, ruleMatches, rulesFor } = require('./automation');
const { ring } = require('./bell');
const { ingestMail } = require('./mailIngest');
const { loadTicket, notifyAgents } = require('./notify');
const { runActions } = require('./tickets');
const { setting, updateRow } = require('./util');

// ---------- Scheduled checks ----------

async function runSlaChecks(now = new Date()) {
    const lead = Number((await setting('sla.reminderMinutes')) ?? 30) * MIN;
    // Only tickets with something to do are loaded: a reminder that is due (not sent, due within the lead time, not yet
    // late) or a breach not yet flagged - exactly the four cases below. (Earlier, a late ticket whose reminder was never
    // sent - it was already late - matched every run and was reloaded every 5 minutes for nothing.)
    const { rows } = await pool.query(
        `SELECT t.id FROM samadhan.tickets t JOIN samadhan.ticket_statuses s ON s.id = t."statusId"
         WHERE NOT s."pausesSla" AND NOT t.spam AND t."deletedAt" IS NULL AND (
               (t."firstRespondedAt" IS NULL AND ((NOT t."frReminded" AND t."firstResponseDueAt" > $1 AND t."firstResponseDueAt" <= $2)
                                                  OR (NOT t."frViolated" AND t."firstResponseDueAt" < $1)))
            OR (t."resolvedAt" IS NULL AND ((NOT t."resReminded" AND t."resolutionDueAt" > $1 AND t."resolutionDueAt" <= $2)
                                            OR (NOT t."resViolated" AND t."resolutionDueAt" < $1))))`,
        [now, new Date(now.getTime() + lead)],
    );
    for (const { id } of rows) {
        const t = await loadTicket(id);
        const to = t.agentId ? 'assignee' : 'group';
        const fr = t.firstResponseDueAt && new Date(t.firstResponseDueAt);
        const res = t.resolutionDueAt && new Date(t.resolutionDueAt);
        if (!t.firstRespondedAt && !t.frReminded && fr && now < fr && fr - now <= lead) {
            await updateRow('tickets', id, { frReminded: true });
            await notifyAgents(t, 'agent.first_response_reminder', to);
            await ring(t, 'sla_warning', { title: `First response due soon: #${t.id}`, body: t.subject });
        }
        if (!t.resolvedAt && !t.resReminded && res && now < res && res - now <= lead) {
            await updateRow('tickets', id, { resReminded: true });
            await notifyAgents(t, 'agent.resolution_reminder', to);
            await ring(t, 'sla_warning', { title: `Resolution due soon: #${t.id}`, body: t.subject });
        }
        if (!t.firstRespondedAt && !t.frViolated && fr && now > fr) {
            await updateRow('tickets', id, { frViolated: true });
            await notifyAgents(t, 'agent.first_response_violated', to);
            await ring(t, 'sla_breach', { title: `First response overdue: #${t.id}`, body: t.subject });
        }
        if (!t.resolvedAt && !t.resViolated && res && now > res) {
            await updateRow('tickets', id, { resViolated: true });
            await notifyAgents(t, 'agent.resolution_violated', to);
            await ring(t, 'sla_breach', { title: `Resolution overdue: #${t.id}`, body: t.subject });
        }
    }
}

/** External references with no update for 2 business days (§P): one bell nudge per day to the ticket's agent. */
async function externalRefNudges() {
    const { loadCalendar, minutesBetween } = require('./businessHours');
    const { BH_DAY } = require('./sapSeed');
    const cal = await loadCalendar();
    const { rows } = await pool.query(
        `SELECT r.id, r.system, r.ref, r."lastUpdateAt", t.id AS "ticketId" FROM samadhan.ticket_external_refs r
         JOIN samadhan.tickets t ON t.id = r."ticketId" JOIN samadhan.ticket_statuses s ON s.id = t."statusId"
         WHERE NOT s."isResolved" AND t."deletedAt" IS NULL AND COALESCE(r.status, '') NOT IN ('Closed', 'Confirmed')
           AND (r."nudgedAt" IS NULL OR r."nudgedAt" < now() - interval '1 day')`);
    const { loadTicket } = require('./notify');
    let n = 0;
    for (const r of rows) {
        if (minutesBetween(new Date(r.lastUpdateAt), new Date(), true, cal) < 2 * BH_DAY) continue;
        const t = await loadTicket(r.ticketId);
        await ring(t, 'external_ref', { title: `No update from ${r.system} ${r.ref} for 2+ business days: #${t.id}`, body: t.subject });
        await pool.query('UPDATE samadhan.ticket_external_refs SET "nudgedAt" = now() WHERE id = $1', [r.id]);
        n++;
    }
    return n;
}

async function runTimeTriggers(now = new Date()) {
    const rules = await rulesFor('TIME');
    if (!rules.length) return 0;
    const { rows } = await pool.query(
        `SELECT t.* FROM samadhan.tickets t JOIN samadhan.ticket_statuses s ON s.id = t."statusId" WHERE NOT s."isClosed"${require('./openSet').ACTIVE()} AND NOT t.spam AND t."deletedAt" IS NULL`,
    );
    let fired = 0;
    for (const r of rules) {
        for (const ticket of rows) {
            if (ruleApplies(r, ticket) && ruleMatches(r.conditions, { ticket, now })) {
                await runActions(ticket.id, r.actions, r.name);
                fired++;
            }
        }
    }
    return fired;
}

let jobsRunning = null;
let lastJobsAt = 0;
// The backend can run as several copies at once (Lambda instances); a Postgres advisory lock makes sure only one
// copy runs the checks at a time, so nobody gets duplicate reminders or double automation actions.
const JOBS_LOCK = "hashtext('samadhan.scheduled_jobs')";

async function runJobs({ force = false } = {}) {
    if (jobsRunning) return jobsRunning;
    jobsRunning = (async () => {
        const client = await pool.connect();
        let locked = false;
        try {
            locked = (await client.query(`SELECT pg_try_advisory_lock(${JOBS_LOCK}) AS ok`)).rows[0].ok;
            if (!locked) return { skipped: 'another copy of the backend is running the checks' };
            const last = (await client.query(`SELECT value FROM samadhan.settings WHERE key = 'jobs.lastRunAt'`)).rows[0]?.value;
            if (!force && last && Date.now() - Number(last) < JOB_INTERVAL_MS - MIN) return { skipped: 'ran recently' };
            const out = {};
            try { out.mail = await ingestMail(); } catch (err) { out.mail = { error: 'failed - see the server log' }; console.error('[samadhan] mail ingest:', err.message); }
            try { await runSlaChecks(); out.sla = 'ok'; } catch (err) { out.sla = { error: 'failed - see the server log' }; console.error('[samadhan] sla checks:', err.message); }
            try { out.timeRules = await runTimeTriggers(); } catch (err) { out.timeRules = { error: 'failed - see the server log' }; console.error('[samadhan] time rules:', err.message); }
            // v7 Authorization cockpit: temporary access ends by itself; Admins get a quarterly access-review reminder.
            try { const authz = require('./authz'); out.accessExpired = await authz.revokeExpired(); out.recertReminder = await authz.recertificationReminder(); } catch (err) { if (err.code !== '42P01') console.error('[samadhan] authz jobs:', err.message); }
            // v7 Phase 4: external cases (SAP, vendors) without an update for 2 business days nudge the ticket's agent.
            try { out.externalNudges = await externalRefNudges(); } catch (err) { if (err.code !== '42P01') console.error('[samadhan] external refs:', err.message); }
            try { out.approvalReminders = await require('./change').approvalReminders(); } catch (err) { console.error('[samadhan] approval reminders:', err.message); }
            try { out.majorReminders = await require('./problem').majorReminders(); } catch (err) { console.error('[samadhan] major reminders:', err.message); }
            try { out.problemCandidates = await require('./problem').detectCandidates(); } catch (err) { console.error('[samadhan] problem candidates:', err.message); }
            // ITSM support model (7.11): overdue tickets climb the escalation matrix (hierarchical escalation).
            try { out.escalations = await require('./itsm').runEscalations(); } catch (err) { if (!['42P01', '42703'].includes(err.code)) console.error('[samadhan] escalations:', err.message); }
            // Someone made a Requester in the hub's Manage Access keeps no live agent account (no tickets, no internal mail).
            // Only people whose grant says Requester - agents without any grant (e.g. imported engineers) are untouched.
            try {
                out.requestersDeactivated = (await pool.query(
                    `UPDATE samadhan.agents a SET active = false, availability = 'UNAVAILABLE' WHERE a.active
                       AND EXISTS (SELECT 1 FROM emami_apps.authorized_user_apps x WHERE lower(x.email) = lower(a.email) AND x.app_id = ANY($1::text[]) AND x.role = 'Requester')
                       AND NOT EXISTS (SELECT 1 FROM emami_apps.authorized_user_apps x WHERE lower(x.email) = lower(a.email) AND x.app_id = ANY($1::text[]) AND x.role <> 'Requester')`,
                    [require('../constants').APP_IDS])).rowCount;
            } catch (err) { if (err.code !== '42P01') console.error('[samadhan] requester sync:', err.message); }
            // Bell entries are kept for 30 days.
            try { out.bellPurged = (await pool.query(`DELETE FROM samadhan.notifications WHERE "createdAt" < now() - interval '30 days'`)).rowCount; } catch (err) { console.error('[samadhan] bell purge:', err.message); }
            // 7.20 housekeeping: short-lived data (AI insight cache, integration call log, parked mail, presence, codes) once a day.
            try { out.retention = await require('./retention').runDaily(); } catch (err) { console.error('[samadhan] retention:', err.message); }
            await client.query(
                `INSERT INTO samadhan.settings (key, value) VALUES ('jobs.lastRunAt', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
                [JSON.stringify(Date.now())],
            );
            return out;
        } finally {
            if (locked) await client.query(`SELECT pg_advisory_unlock(${JOBS_LOCK})`).catch(() => {});
            client.release();
            lastJobsAt = Date.now();
        }
    })().finally(() => { jobsRunning = null; });
    return jobsRunning;
}

/** True when this copy has not tried the scheduled checks for a while (normal traffic then kicks them off). */
const jobsDue = () => Date.now() - lastJobsAt > JOB_INTERVAL_MS;
const JOB_INTERVAL_MS = 5 * MIN;
setInterval(() => { ready.then(runJobs).catch(() => {}); }, JOB_INTERVAL_MS).unref();

module.exports = { jobsDue, runJobs };
