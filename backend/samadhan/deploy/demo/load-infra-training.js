'use strict';
/*
   Infra & IT TRAINING data on the dev backend server: the support vendor's ticket export (ADiTaaS / Allied Digital,
   turned into infra-training.json by extract-infra-training.js) loaded into the Infra & IT desk, so the central desk
   team can practise on real-looking history and the intake classifier learns the Infra categories.

     bash ~/samadhan-demo/run.sh load-infra-training      (needs ~/samadhan-demo/infra-training.json; migrations 7.11-7.16)
     bash ~/samadhan-demo/run.sh remove-infra-training    (puts everything back exactly)

   What it does (all recorded in settings 'training.infra.manifest'; nothing else is touched):
   - switches the service desks and the Infra & IT desk (and its portal) on;
   - the vendor's Category > Sub category > Item tree becomes the Infra desk's category list (the seeded Infra
     categories are switched off - not deleted - while training is loaded), plus its resolution methods and causes;
   - the 12 site support groups (round robin) with the engineers who worked them (addresses on the reserved domain
     training.samadhan.local - nobody can receive mail there; they cannot sign in);
   - every ticket, tagged 'training', with its old number as the legacy reference, status, priority, channel, SLA
     results, resolution, cause, site and asset. Written straight into the tables: no e-mail, bell or automation runs,
     and SLA reminders / escalations are marked as already handled so the scheduled checks do not fire for history.
*/
const fs = require('fs');
const path = require('path');
const APP = process.env.SAMADHAN_APP_DIR || '/home/emamiadmin/apps/emami-apps-hub-backend-dev';
require(`${APP}/node_modules/dotenv`).config({ path: `${APP}/.env`, quiet: true });
const { pool, resolveSchema, sharedPool } = require(`${APP}/samadhan/db/pool`);

const KEY = 'training.infra.manifest';
const DOMAIN = 'training.samadhan.local';
const DATA = process.argv[2] || path.join(__dirname, 'infra-training.json');

// Vendor category -> Infra application code (Samadhan's apps of the Infra & IT desk).
const APP_FOR = (cat) => {
    const c = cat.toUpperCase();
    if (c.startsWith('ACCOUNTS')) return 'M365';
    if (c.startsWith('NETWORK') || c.startsWith('INTERNET')) return 'NET';
    if (c.startsWith('COMPLIANCE') || c === 'SCCM' || c.startsWith('SECURITY')) return 'SEC';
    if (c === 'SERVER') return 'INFRA';
    if (c === 'N/A') return 'GEN';
    return 'EUC';
};
// Item / sub-category wording -> record type (IT desk Types: Incident, Service Request, Access Request ...).
// The Item decides (a sub-category name like "SAP ... INSTALLATION AND CONFIGURATION" says nothing about the call).
function typeFor(t) {
    const item = String(t.item ?? '').toUpperCase();
    const cat = String(t.category ?? '').toUpperCase();
    if (/(ERROR|FAILURE|NOT WORKING|ISSUE|UNABLE|DOWN|SLOW|HANG|BSOD|JAM|NOT PRINTING|NOT SCANNING|NO POWER|DISCONNECTION)/.test(item)) return ['Incident', 'INCIDENT'];
    if (cat.startsWith('ACCOUNTS') && /(PASSWORD|UNLOCK|ENABLE|DISABLE|CREATION|DELETION|ADD|REMOVE|MODIFY|UPDATE PROFILE)/.test(item)) return ['Access Request', 'ACCESS_REQUEST'];
    if (/GENERAL QUESTION|GENRAL INFORMATION|GENERAL INFORMATON/.test(item)) return ['Query / How-to', 'QUERY'];
    if (/^ASSET HANDOVER|^VIDEO CONFERENCING|^CONFERENCE ROOMS|^ONLINE MEETING/.test(cat)
        || /(CREATION|^INSTALL|INSTALLATION|MEETING SUPPORT|VC SETUP|GUEST WIFI|EMPLOYEE CARD|PROJECTOR SET UP|BACKUP ENGINEER|ROOM BOOKING|SOFTWARE|ASSET VERIFICATION|MOVEMENT|WEBSITE ACCESS AND DOWNLOAD REQUEST|PERMANENT|LOANER|TEMPORARY|UPGRADE|DATA BACKUP|DATA TRANSFER)/.test(item)) return ['Service Request', 'SERVICE_REQUEST'];
    return ['Incident', 'INCIDENT'];
}
const PRIORITY = { P1: 4, P2: 3, P3: 2, P4: 1, VIP: 3 };
const SEVERITY = (t) => (t.priority === 'P1' ? 'FATAL' : t.severity === 'HIGH' || t.priority === 'P2' ? 'SERIOUS' : 'NORMAL');
const SOURCE = { EMAIL: 'Email', PHONE: 'Phone', CHAT: 'Chat', 'SELF SERVICE': 'Portal', 'MOBILE APP': 'Portal' };
// Vendor status -> Samadhan status name (first one that exists).
const STATUS = {
    CLOSED: ['Closed'], REJECTED: ['Closed'], RESOLVED: ['Resolved'], FULFILLED: ['Resolved'], PROGRESSING: ['Open'],
    'PENDING WITH EMAMI': ['Pending'], 'PENDING FROM USER': ['Confirmation / Information pending from User', 'Pending'],
    'PEND 3RDPARTY VENDOR': ['Pending with Vendor / AMS', 'Pending'], 'FUTURE DATE EXECUTION': ['Scheduled', 'Pending'],
    'DECISION PENDING FROM CUSTOMER IT': ['Pending'], 'WIP CUSTOMER IT': ['Pending'], 'PENDING HARDWARE': ['Pending'],
    'UNDER OBSERVATION': ['Resolved but confirmation pending from User', 'Pending'],
};
const slug = (name) => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '') || 'engineer';
const cap = (s, n) => (s == null ? null : String(s).slice(0, n));

async function main() {
    await resolveSchema();
    if (!fs.existsSync(DATA)) throw new Error(`No data file ${DATA} - make it with extract-infra-training.js and copy it here.`);
    const need = (await pool.query(`SELECT count(*)::int n FROM pg_attribute WHERE attrelid = to_regclass('samadhan.tickets') AND attname IN ('legacyRef', 'item', 'isOpen') AND NOT attisdropped`)).rows[0].n;
    if (need < 3) throw new Error('Migrations 7.11, 7.15 and 7.16 must have run on this database - deploy the backend first.');
    if ((await pool.query(`SELECT 1 FROM samadhan.settings WHERE key = $1`, [KEY])).rows.length) { console.log('Infra training data is already loaded. Run remove-infra-training first to reload.'); return; }
    const { tickets } = JSON.parse(fs.readFileSync(DATA, 'utf8'));
    const ws = (await pool.query(`SELECT id, enabled, "portalEnabled" FROM samadhan.workspaces WHERE key = 'INFRA_IT'`)).rows[0];
    if (!ws) throw new Error('No Infra & IT desk.');
    const apps = new Map((await pool.query(`SELECT code, id FROM samadhan.applications WHERE "workspaceId" = $1`, [ws.id])).rows.map((r) => [r.code, r.id]));
    const statusId = new Map((await pool.query(`SELECT id, name FROM samadhan.ticket_statuses`)).rows.map((r) => [r.name, r.id]));
    const statusFor = (s) => { for (const n of STATUS[s] ?? ['Open']) if (statusId.has(n)) return statusId.get(n); return statusId.get('Open') ?? 2; };
    const field = async (key) => (await pool.query(`SELECT id FROM samadhan.field_definitions WHERE key = $1`, [key])).rows[0]?.id;
    const [catField, resField, causeField] = [await field('category'), await field('resolutionCode'), await field('rootCauseCategory')];
    if (!catField) throw new Error('No category field.');
    const flag = (await pool.query(`SELECT value FROM samadhan.settings WHERE key = 'workspaces.enabled'`)).rows[0]?.value ?? null;
    const m = { flag, wsEnabled: ws.enabled, wsPortal: ws.portalEnabled, offChoiceIds: [], choiceIds: [], agentIds: [], groupIds: [], contactIds: [], tickets: 0 };

    const client = await sharedPool.connect();
    const q = (sql, params) => client.query(sql.replace(/(?<![\w."])samadhan\./g, `${require(`${APP}/samadhan/db/pool`).activeSchema()}.`), params);
    try {
        await q('BEGIN');
        // Desks on.
        await q(`INSERT INTO samadhan.settings (key, value) VALUES ('workspaces.enabled', 'true') ON CONFLICT (key) DO UPDATE SET value = 'true'`);
        await q(`UPDATE samadhan.workspaces SET enabled = true, "portalEnabled" = true WHERE id = $1`, [ws.id]);
        // The vendor's category tree replaces the seeded Infra categories while training is loaded.
        m.offChoiceIds = (await q(`UPDATE samadhan.field_choices SET active = false WHERE "fieldId" = $1 AND "workspaceId" = $2 AND active RETURNING id`, [catField, ws.id])).rows.map((r) => r.id);
        const tree = new Map();
        for (const t of tickets) {
            if (!t.category || t.category === 'N/A') continue;
            if (!tree.has(t.category)) tree.set(t.category, new Map());
            const subs = tree.get(t.category);
            if (!subs.has(t.subCategory)) subs.set(t.subCategory, new Map());
            const items = subs.get(t.subCategory);
            items.set(t.item, (items.get(t.item) || 0) + 1);
        }
        const addChoice = async (fieldId, value, parentId, pos) => {
            const id = (await q(`INSERT INTO samadhan.field_choices ("fieldId", "parentId", value, position, "workspaceId", active) VALUES ($1, $2, $3, $4, $5, true) RETURNING id`,
                [fieldId, parentId, value, pos, ws.id])).rows[0].id;
            m.choiceIds.push(id);
            return id;
        };
        const byCount = (mp) => [...mp.entries()].sort((a, b) => (typeof b[1] === 'number' ? b[1] - a[1] : 0));
        let pos = 0;
        for (const [cat, subs] of tree) {
            const cid = await addChoice(catField, cat, null, ++pos);
            let sp = 0;
            for (const [sub, items] of subs) {
                if (!sub) continue;
                const sid = await addChoice(catField, sub, cid, ++sp);
                let ip = 0;
                for (const [item] of byCount(items)) if (item) await addChoice(catField, item, sid, ++ip);
            }
        }
        // Resolution methods and causes as the Infra desk's resolution code / root cause lists.
        for (const [fid, key] of [[resField, 'resolutionMethod'], [causeField, 'causedBy']]) {
            if (!fid) continue;
            const have = new Set((await q(`SELECT lower(value) v FROM samadhan.field_choices WHERE "fieldId" = $1 AND ("workspaceId" IS NULL OR "workspaceId" = $2)`, [fid, ws.id])).rows.map((r) => r.v));
            let p = 100;
            for (const v of [...new Set(tickets.map((t) => t[key]).filter((v) => v && v !== 'N/A'))]) if (!have.has(v.toLowerCase())) await addChoice(fid, v, null, ++p);
        }
        // Engineers and the site groups (round robin among the engineers who worked each site).
        const people = [...new Set(tickets.flatMap((t) => [t.assignedTo, t.resolvedBy]).filter(Boolean))];
        const agentId = new Map();
        for (const name of people) {
            const r = await q(`INSERT INTO samadhan.agents (email, name, role, active, availability) VALUES ($1, $2, 'Agent', true, 'AVAILABLE')
                               ON CONFLICT (email) DO NOTHING RETURNING id`, [`${slug(name)}@${DOMAIN}`, name]);
            const id = r.rows[0]?.id ?? (await q(`SELECT id FROM samadhan.agents WHERE email = $1`, [`${slug(name)}@${DOMAIN}`])).rows[0].id;
            if (r.rows.length) m.agentIds.push(id);
            agentId.set(name, id);
        }
        const groupId = new Map();
        for (const g of [...new Set(tickets.map((t) => t.group).filter(Boolean))]) {
            const found = (await q(`SELECT id FROM samadhan.groups WHERE name = $1 AND "workspaceId" = $2`, [g, ws.id])).rows[0];
            const id = found?.id ?? (await q(`INSERT INTO samadhan.groups (name, "workspaceId", assignment) VALUES ($1, $2, 'ROUND_ROBIN') RETURNING id`, [g, ws.id])).rows[0].id;
            if (!found) m.groupIds.push(id);
            groupId.set(g, id);
            for (const a of [...new Set(tickets.filter((t) => t.group === g && t.assignedTo).map((t) => t.assignedTo))]) {
                await q(`INSERT INTO samadhan.group_members ("groupId", "agentId") VALUES ($1, $2) ON CONFLICT DO NOTHING`, [id, agentId.get(a)]);
            }
        }
        // Requesters (by name - the export has no addresses).
        const contactId = new Map();
        for (const name of [...new Set(tickets.map((t) => t.contact || 'Unknown requester'))]) {
            const id = (await q(`INSERT INTO samadhan.contacts (name) VALUES ($1) RETURNING id`, [cap(name, 200)])).rows[0].id;
            m.contactIds.push(id);
            contactId.set(name, id);
        }
        // Tickets, in batches.
        const cols = ['subject', 'description', 'requesterId', 'statusId', 'priority', 'severity', 'source', 'category', 'function', 'item', 'type', 'recordClass',
            'groupId', 'agentId', 'workspaceId', 'applicationId', 'createdAt', 'updatedAt', 'statusChangedAt', 'firstResponseDueAt', 'resolutionDueAt',
            'firstRespondedAt', 'resolvedAt', 'closedAt', 'frViolated', 'resViolated', 'frReminded', 'resReminded', 'rcaSolution', 'resolutionCode',
            'rootCauseCategory', 'tags', 'legacyRef', 'classificationSource', 'categorySource', 'escalationLevel', 'lastActivityAt', 'lastActivityKind', 'lastActivityBy'];
        const TYPES = { tags: 'text[]', createdAt: 'timestamptz', updatedAt: 'timestamptz', statusChangedAt: 'timestamptz', firstResponseDueAt: 'timestamptz', resolutionDueAt: 'timestamptz',
            firstRespondedAt: 'timestamptz', resolvedAt: 'timestamptz', closedAt: 'timestamptz', lastActivityAt: 'timestamptz', frViolated: 'boolean', resViolated: 'boolean',
            frReminded: 'boolean', resReminded: 'boolean', requesterId: 'int', statusId: 'int', priority: 'int', groupId: 'int', agentId: 'int', workspaceId: 'int',
            applicationId: 'int', escalationLevel: 'int' };
        const it = [];
        for (let i = 0; i < tickets.length; i += 500) {
            const batch = tickets.slice(i, i + 500).filter((t) => t.createdAt);
            const rows = batch.map((t) => {
                const created = new Date(t.createdAt);
                const [type, recordClass] = typeFor(t);
                const resolved = t.resolvedAt ? new Date(t.resolvedAt) : null;
                const done = ['CLOSED', 'REJECTED', 'RESOLVED', 'FULFILLED'].includes(t.status);
                const responded = t.responseMins !== null && t.responseMins !== undefined ? new Date(created.getTime() + t.responseMins * 60000) : (done ? resolved : null);
                const tags = ['training', ...(t.vip ? ['vip'] : []), ...(t.status === 'REJECTED' ? ['rejected'] : [])];
                const desc = `${t.subject}\n\nSite: ${t.site ?? '-'}${t.city && !/NO CITY|N\/A/.test(t.city) ? `, ${t.city}` : ''} · Channel: ${t.channel ?? '-'} · Logged by: ${t.createdBy ?? '-'}\n(Training data from the support vendor's tool, ${t.ref}.)`;
                return {
                    subject: cap(t.subject, 500), description: desc, requesterId: contactId.get(t.contact || 'Unknown requester'), statusId: statusFor(t.status),
                    priority: PRIORITY[t.priority] ?? 1, severity: SEVERITY(t), source: SOURCE[t.channel] ?? 'Email',
                    category: t.category === 'N/A' ? null : t.category, function: t.category === 'N/A' ? null : t.subCategory, item: t.category === 'N/A' ? null : t.item,
                    type, recordClass, groupId: groupId.get(t.group) ?? null, agentId: agentId.get(t.assignedTo) ?? null, workspaceId: ws.id,
                    applicationId: apps.get(APP_FOR(t.category || 'N/A')) ?? apps.get('GEN'),
                    createdAt: created, updatedAt: t.modifiedAt ? new Date(t.modifiedAt) : created, statusChangedAt: t.modifiedAt ? new Date(t.modifiedAt) : created,
                    firstResponseDueAt: new Date(created.getTime() + 60 * 60000), resolutionDueAt: t.dueAt ? new Date(t.dueAt) : null,
                    firstRespondedAt: responded, resolvedAt: done ? resolved ?? (t.closedAt ? new Date(t.closedAt) : created) : null, closedAt: t.closedAt ? new Date(t.closedAt) : null,
                    frViolated: t.responseViolated, resViolated: t.resolutionViolated || (!done && t.dueAt && new Date(t.dueAt) < new Date()), frReminded: true, resReminded: true,
                    rcaSolution: cap(t.resolutionComments, 4000), resolutionCode: t.resolutionMethod && t.resolutionMethod !== 'N/A' ? t.resolutionMethod : null,
                    rootCauseCategory: t.causedBy && t.causedBy !== 'N/A' ? t.causedBy : null, tags, legacyRef: t.ref, classificationSource: 'manual', categorySource: 'manual',
                    escalationLevel: done ? 0 : 6, lastActivityAt: t.modifiedAt ? new Date(t.modifiedAt) : created, lastActivityKind: 'created', lastActivityBy: cap(t.createdBy, 200),
                };
            });
            const vals = cols.map((c) => rows.map((r) => r[c]));
            const ids = (await q(`INSERT INTO samadhan.tickets (${cols.map((c) => `"${c}"`).join(', ')})
                                  SELECT ${cols.map((c, k) => (TYPES[c] === 'text[]' ? `u.c${k}::text[]` : `u.c${k}`)).join(', ')}
                                  FROM unnest(${cols.map((c, k) => `$${k + 1}::${TYPES[c] === 'text[]' ? 'text' : (TYPES[c] ?? 'text')}[]`).join(', ')}) AS u(${cols.map((_, k) => `c${k}`).join(', ')}) RETURNING id`,
            vals.map((v, k) => (TYPES[cols[k]] === 'text[]' ? v.map((x) => `{${x.map((y) => `"${y}"`).join(',')}}`) : v)))).rows.map((r) => r.id);
            ids.forEach((id, k) => { const t = batch[k]; if ((t.site && t.site !== 'N/A') || (t.asset && t.asset !== 'N/A')) it.push([id, t.site && t.site !== 'N/A' ? t.site : null, t.asset && t.asset !== 'N/A' ? t.asset : null]); });
            await q(`INSERT INTO samadhan.activities ("ticketId", action, details, "createdAt") SELECT id, 'created', $2::jsonb, t."createdAt" FROM samadhan.tickets t WHERE id = ANY($1::int[])`,
                [ids, JSON.stringify({ source: 'Training import' })]);
            m.tickets += ids.length;
        }
        if (it.length && (await q(`SELECT to_regclass('samadhan.ticket_it_details') t`)).rows[0].t) {
            await q(`INSERT INTO samadhan.ticket_it_details ("ticketId", "siteLocation", "assetTag") SELECT * FROM unnest($1::int[], $2::text[], $3::text[]) ON CONFLICT ("ticketId") DO NOTHING`,
                [it.map((x) => x[0]), it.map((x) => x[1]), it.map((x) => x[2])]);
        }
        await q(`INSERT INTO samadhan.settings (key, value) VALUES ($1, $2)`, [KEY, JSON.stringify(m)]);
        await q('COMMIT');
    } catch (err) {
        await q('ROLLBACK').catch(() => {});
        throw err;
    } finally {
        client.release();
    }
    console.log(`Infra training data loaded: ${m.tickets} tickets, ${m.choiceIds.length} list values, ${m.groupIds.length} groups, ${m.agentIds.length} engineers, ${m.contactIds.length} requesters.`);
    console.log('Restart the backend (or wait 30 min) so the intake classifier learns from them.');
}

async function remove() {
    await resolveSchema();
    const m = (await pool.query(`SELECT value FROM samadhan.settings WHERE key = $1`, [KEY])).rows[0]?.value;
    if (!m) { console.log('No Infra training data loaded.'); return; }
    const client = await sharedPool.connect();
    const q = (sql, params) => client.query(sql.replace(/(?<![\w."])samadhan\./g, `${require(`${APP}/samadhan/db/pool`).activeSchema()}.`), params);
    try {
        await q('BEGIN');
        const t = await q(`DELETE FROM samadhan.tickets WHERE 'training' = ANY(tags) AND "legacyRef" IS NOT NULL RETURNING id`);
        // Tickets the engine routed to the training groups / engineers since: unassign (the tickets stay).
        await q(`UPDATE samadhan.tickets SET "agentId" = NULL WHERE "agentId" = ANY($1::int[])`, [m.agentIds]);
        await q(`UPDATE samadhan.tickets SET "groupId" = NULL WHERE "groupId" = ANY($1::int[])`, [m.groupIds]);
        await q(`DELETE FROM samadhan.group_members WHERE "groupId" = ANY($1::int[]) OR "agentId" = ANY($2::int[])`, [m.groupIds, m.agentIds]);
        await q(`DELETE FROM samadhan.groups WHERE id = ANY($1::int[])`, [m.groupIds]);
        await q(`DELETE FROM samadhan.agents a WHERE id = ANY($1::int[]) AND NOT EXISTS (SELECT 1 FROM samadhan.activities x WHERE x."actorAgentId" = a.id)`, [m.agentIds]);
        await q(`UPDATE samadhan.agents SET active = false WHERE id = ANY($1::int[])`, [m.agentIds]);
        await q(`DELETE FROM samadhan.contacts c WHERE id = ANY($1::int[]) AND NOT EXISTS (SELECT 1 FROM samadhan.tickets x WHERE x."requesterId" = c.id)`, [m.contactIds]);
        await q(`DELETE FROM samadhan.field_choices WHERE id = ANY($1::int[])`, [m.choiceIds]);
        await q(`UPDATE samadhan.field_choices SET active = true WHERE id = ANY($1::int[])`, [m.offChoiceIds]);
        await q(`UPDATE samadhan.workspaces SET enabled = $1, "portalEnabled" = $2 WHERE key = 'INFRA_IT'`, [m.wsEnabled, m.wsPortal]);
        if (m.flag === null) await q(`DELETE FROM samadhan.settings WHERE key = 'workspaces.enabled'`);
        else await q(`UPDATE samadhan.settings SET value = $1 WHERE key = 'workspaces.enabled'`, [JSON.stringify(m.flag)]);
        await q(`DELETE FROM samadhan.settings WHERE key = $1`, [KEY]);
        await q('COMMIT');
        console.log(`Infra training data removed: ${t.rowCount} tickets.`);
    } catch (err) {
        await q('ROLLBACK').catch(() => {});
        throw err;
    } finally {
        client.release();
    }
}

(process.argv.includes('--remove') ? remove() : main())
    .catch((e) => { console.error('FAILED:', e.message); process.exitCode = 1; })
    .finally(() => sharedPool.end().then(() => process.exit()));
