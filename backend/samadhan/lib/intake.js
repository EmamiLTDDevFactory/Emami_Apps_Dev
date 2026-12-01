'use strict';
const { pool } = require('../db/pool');
const { setting } = require('./util');

/*
   Centralised intake (7.16): a ticket that arrives without a category (mail, WhatsApp, portal, self-service, an agent
   who leaves it empty) gets one from the intake classifier (lib/classifier.js) when it is sure enough, BEFORE severity,
   priority, routing, round robin, SLA and the acknowledgement - so the ticket reaches the right team and agent and
   the requester is told the right SLA. Below the threshold nothing is guessed: the ticket waits in "Needs
   classification" for the central desk, who confirm or correct it (and every confirmation teaches the classifier).

   - The desk / application a person chose (New ticket, a subject tag, a sender rule) is kept; the classifier then only
     looks inside that desk. An application that was only guessed (keywords / default) is replaced when the
     classifier is surer.
   - Never for tickets moved from another tool (quiet) or before migration 7.16 (no "item" / "categorySource").
*/

const PERSON_SET = ['manual', 'subject_tag', 'sender_rule'];

let cols = null;
/** Are the 7.16 columns there (item, categorySource, categoryConfidence)? Checked once per process (db/ready.js). */
async function detect() {
    try {
        const { rows } = await pool.query(`SELECT count(*)::int AS n FROM pg_attribute WHERE attrelid = to_regclass('samadhan.tickets')
                                           AND attname IN ('item', 'categorySource', 'categoryConfidence') AND NOT attisdropped`);
        cols = rows[0].n === 3;
    } catch { cols = false; }
    require('./classifier').refresh();
    return cols;
}
const enabled = () => cols === true;

async function threshold() {
    const v = Number(await setting('classification.autoThreshold'));
    return Number.isFinite(v) && v > 0 && v <= 1 ? v : 0.6;
}

/**
 * For createTicket: { cls?, fields, meta, groupId } to apply, or null. `cls` is the application classification so far
 * (lib/tickets.js classificationFor), `f` the fields given.
 */
async function forNewTicket(input, cls, f) {
    if (!enabled() || !cls || input.quiet) return null;
    if (f.category) return { fields: {}, meta: { categorySource: input.categorySource ?? 'manual' }, groupId: null };
    if ((await setting('classification.autoCategory')) === false) return null;
    const personSet = PERSON_SET.includes(cls.source);
    const { suggest, confident } = require('./classifier');
    const th = await threshold();
    // A guessed desk may be replaced: search everywhere first, then inside the guessed desk.
    let s = personSet ? null : await suggest({ subject: input.subject, description: input.description });
    let next = cls;
    if (s?.best && s.best.categoryConfidence >= th && s.best.workspaceId !== cls.workspaceId) {
        const apps = (await require('./workspaces').catalog()).byId;
        const app = apps.get(Number(s.best.applicationId));
        const usable = app?.active && (await require('./workspaces').availableWorkspaceIds()).has(app.workspaceId);
        if (usable && (cls.source === 'default' || s.best.categoryConfidence > (cls.confidence ?? 0))) {
            next = { applicationId: app.id, workspaceId: app.workspaceId, source: 'similar', confidence: s.best.categoryConfidence };
        }
    }
    if (!s?.best || s.best.workspaceId !== next.workspaceId) s = await suggest({ subject: input.subject, description: input.description, workspaceId: next.workspaceId });
    const pick = confident(s?.best, th);
    if (!pick.category) return { cls: next, fields: {}, meta: { categoryConfidence: s?.best?.categoryConfidence ?? null }, groupId: null };
    const fields = { category: pick.category };
    if (pick.function) fields.function = pick.function;
    if (pick.item) fields.item = pick.item;
    if (!f.recordClass && !f.type) {
        if (pick.type) fields.type = pick.type;
        if (pick.recordClass) fields.recordClass = pick.recordClass;
    }
    // Same desk: the application the neighbours used for this category (e.g. Infra: Network vs End-user IT).
    if (next.source !== 'manual' && pick.applicationId && pick.workspaceId === next.workspaceId && Number(pick.applicationId) !== next.applicationId) {
        const app = (await require('./workspaces').catalog()).byId.get(Number(pick.applicationId));
        if (app?.active) next = { ...next, applicationId: app.id };
    }
    return {
        cls: next, fields,
        meta: { categorySource: 'suggested', categoryConfidence: s.best.categoryConfidence },
        groupId: pick.groupId ? Number(pick.groupId) || null : null,
    };
}

module.exports = { detect, enabled, forNewTicket, threshold };
