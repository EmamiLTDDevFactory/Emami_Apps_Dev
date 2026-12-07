'use strict';
/*
   Parent and child tickets (2026-12-06), the way the common ITSM tools handle a mass outage: one parent incident, every
   report of the same issue is a child of it. Resolving the parent resolves its open children with the parent's
   resolution (root cause category, resolution code, RCA / solution), and one message written on the parent can go to
   every child's requester ("the issue is fixed, please check and confirm"). Each requester then confirms or replies
   (reopens) on their own ticket - nobody on the central team closes children one by one.

   - Setting tickets.parentResolvesChildren (default true). Change requests keep the old rule: their children are
     tasks that must be finished first, so a change cannot be resolved while a child is open.
   - Children of a parent that is reopened are not reopened (the requesters were told; new reports become new children).
   - Existing tickets can be made children of a parent (one level only, never trashed / merged / itself a parent).
*/
const { pool } = require('../db/pool');
const { fail, setting } = require('./util');

const MAX_CHILDREN = 2000;

/** 'cascade' (resolving the parent resolves the children) or 'block' (children first). */
async function childMode(parent) {
    if ((parent?.recordClass ?? 'INCIDENT') === 'CHANGE') return 'block';
    const on = await setting('tickets.parentResolvesChildren').catch(() => null);
    return on === false ? 'block' : 'cascade';
}

async function openChildren(parentId) {
    return (await pool.query(
        `SELECT t.id FROM samadhan.tickets t JOIN samadhan.ticket_statuses s ON s.id = t."statusId"
         WHERE t."parentId" = $1 AND NOT s."isResolved" AND t."deletedAt" IS NULL ORDER BY t.id LIMIT ${MAX_CHILDREN}`, [parentId])).rows.map((r) => r.id);
}

/** After the parent moved to a resolved status: resolve its open children with the parent's resolution. */
async function afterParentResolved(parent, actorAgentId) {
    if (parent.parentId || (await childMode(parent)) !== 'cascade') return 0;
    const ids = await openChildren(parent.id);
    if (!ids.length) return 0;
    const { updateTicket } = require('./tickets');
    const { logActivity } = require('./util');
    let n = 0;
    for (const id of ids) {
        try {
            const child = (await pool.query('SELECT "rootCauseCategory", "resolutionCode", "rcaSolution" FROM samadhan.tickets WHERE id = $1', [id])).rows[0];
            if (!child) continue;
            const patch = { statusId: parent.statusId };
            // The child keeps what an agent already wrote on it; empty fields take the parent's resolution.
            for (const k of ['rootCauseCategory', 'resolutionCode', 'rcaSolution']) if (!child[k] && parent[k]) patch[k] = parent[k];
            await updateTicket(id, patch, actorAgentId);
            await logActivity(id, 'resolved_with_parent', { ticket: parent.id }, actorAgentId ?? null);
            n++;
        } catch (e) {
            console.error('[samadhan] resolve child', id, 'of', parent.id, e.message);
        }
    }
    if (n) await logActivity(parent.id, 'children_resolved', { count: n }, actorAgentId ?? null);
    return n;
}

/** One reply on the parent sent to every open (or just resolved) child's requester, on that child's own thread. */
async function replyToChildren(parentId, html, agent) {
    const ids = (await pool.query(
        `SELECT t.id FROM samadhan.tickets t JOIN samadhan.ticket_statuses s ON s.id = t."statusId"
         WHERE t."parentId" = $1 AND NOT s."isClosed" AND t."deletedAt" IS NULL ORDER BY t.id LIMIT ${MAX_CHILDREN}`, [parentId])).rows.map((r) => r.id);
    const { addAgentMessage } = require('./tickets');
    let sent = 0;
    for (const id of ids) {
        try { await addAgentMessage(id, { kind: 'REPLY', html, to: [], cc: [] }, agent); sent++; } catch (e) { console.error('[samadhan] reply to child', id, e.message); }
    }
    if (ids.length) await require('./util').logActivity(parentId, 'children_messaged', { count: sent }, agent?.id ?? null);
    return sent;
}

/** Makes existing tickets children of a parent (mass outage: attach the reports that came in before the parent). */
async function adopt(parentId, ids, agent) {
    const { loadTicket } = require('./notify');
    const { logActivity } = require('./util');
    const parent = await loadTicket(parentId);
    if (parent.parentId) throw fail(400, `#${parentId} is itself a child ticket - use #${parent.parentId} as the parent.`);
    if (parent.deletedAt || parent.mergedIntoId) throw fail(400, `#${parentId} is in the trash or merged.`);
    const want = [...new Set((Array.isArray(ids) ? ids : []).map(Number).filter((n) => Number.isInteger(n) && n > 0 && n <= 2147483647 && n !== Number(parentId)))].slice(0, 200);
    if (!want.length) throw fail(400, 'Enter the ticket numbers to add as children.');
    const rows = (await pool.query(`SELECT t.id, t."parentId", t."deletedAt", t."mergedIntoId", (SELECT count(*) FROM samadhan.tickets c WHERE c."parentId" = t.id AND c."deletedAt" IS NULL)::int AS kids
        FROM samadhan.tickets t WHERE t.id = ANY($1::int[])`, [want])).rows;
    const added = [];
    const skipped = [];
    for (const id of want) {
        const r = rows.find((x) => x.id === id);
        const why = !r ? 'not found' : r.deletedAt || r.mergedIntoId ? 'in the trash or merged' : r.kids ? 'it has children of its own' : r.parentId === Number(parentId) ? 'already a child' : r.parentId ? `already a child of #${r.parentId}` : null;
        if (why) { skipped.push({ id, why }); continue; }
        await pool.query('UPDATE samadhan.tickets SET "parentId" = $2, "updatedAt" = now() WHERE id = $1', [id, Number(parentId)]);
        await logActivity(id, 'child_of', { ticket: Number(parentId) }, agent?.id ?? null);
        added.push(id);
    }
    if (added.length) await logActivity(Number(parentId), 'child_added', { tickets: added }, agent?.id ?? null);
    return { added, skipped };
}

module.exports = { MAX_CHILDREN, adopt, afterParentResolved, childMode, openChildren, replyToChildren };
