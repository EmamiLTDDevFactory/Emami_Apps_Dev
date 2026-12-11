'use strict';
/*
   Samadhan v7 migrations: each step runs in ONE transaction and has a tested down script. Applied steps are recorded
   in samadhan.schema_migrations. Steps marked `explicit` never run on their own at start-up - an operator runs them:

     node backend/samadhan/db/migrate.js status
     node backend/samadhan/db/migrate.js up   <id> --yes
     node backend/samadhan/db/migrate.js down <id> --yes

   The command uses the backend's own PG* settings (backend/.env) and prints only the host and database name.
   Steps that are not `explicit` run by themselves at start-up (db/schema.js), in order.
*/
// As a command, read backend/.env first (the shared pool reads PG* when it is loaded). Values already set win.
if (require.main === module) require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env'), quiet: true });
const shared = require('../../db');
const { CONFIGURED, activeSchema } = require('./pool');

const q = (client, text, params) => client.query(text, params);
const ident = (s) => `"${String(s).replace(/"/g, '""')}"`;

// 7.14-perf: tables whose changes move the shared-cache counter (lib/sharedCache.js), new indexes and autovacuum settings.
const PERF_GEN_TABLES = ['tickets', 'ticket_statuses', 'activities', 'csat_responses', 'ticket_watchers', 'group_members', 'groups', 'workspaces', 'applications'];
const PERF_INDEXES = [
    ['tickets_resolved_at_idx', 'tickets', '("resolvedAt") WHERE "resolvedAt" IS NOT NULL'],
    ['tickets_first_responded_at_idx', 'tickets', '("firstRespondedAt") WHERE "firstRespondedAt" IS NOT NULL'],
    ['activities_created_idx', 'activities', '("createdAt")'],
    ['notifications_created_idx', 'notifications', '("createdAt")'],
    ['csat_responses_created_idx', 'csat_responses', '("createdAt")'],
];
// 7.15-open-set: partial indexes on the open / active tickets (live = not spam, not in trash) and the covering count index.
const LIVE_SET = 'NOT spam AND "deletedAt" IS NULL';
// Every column the open views, the dashboard, the Overview and the data scopes read: with them all in the index the
// open-queue counts and dashboards are index-only scans and never read the (wide) ticket rows.
const OPEN_SET_COLS = 'id, "workspaceId", "applicationId", "agentId", "groupId", severity, priority, "createdAt", "resolutionDueAt", "firstResponseDueAt", "firstRespondedAt", "classificationSource", "classificationConfidence", category, region, confidential';
const OPEN_SET_INDEXES = [
    ['tickets_open_set_idx', `("statusId") INCLUDE (${OPEN_SET_COLS}) WHERE "isOpen" AND ${LIVE_SET}`],
    ['tickets_active_set_idx', `("statusId") INCLUDE ("isOpen", ${OPEN_SET_COLS}) WHERE "isActive" AND ${LIVE_SET}`],
    ['tickets_open_agent_idx', `("agentId") WHERE "isActive" AND ${LIVE_SET}`],
    ['tickets_open_group_idx', `("groupId") WHERE "isOpen" AND ${LIVE_SET}`],
    ['tickets_open_due_idx', `("resolutionDueAt") WHERE "isOpen" AND ${LIVE_SET}`],
    ['tickets_unresolved_created_idx', '("createdAt") INCLUDE (spam, "deletedAt", id, "workspaceId", "applicationId", "agentId", "groupId", confidential) WHERE "resolvedAt" IS NULL'],
    ['tickets_counts_idx', '("isOpen", spam, "deletedAt") INCLUDE (id, "workspaceId", "applicationId", "agentId", "groupId", confidential)'],
];
const HIST_GEN_TABLES = ['ticket_statuses', 'ticket_watchers', 'group_members', 'workspaces', 'applications'];
// 7.16-intake: Secondary Sales fields no longer needed to resolve (type, category + function and RCA stay required).
const INTAKE_OPTIONAL = ['region', 'distributorCode', 'distributorName', 'salesOrg', 'state', 'depot', 'asmName', 'depotCoordinator', 'l2Agent'];
const PERF_VACUUM = [
    ['tickets', { autovacuum_vacuum_scale_factor: 0.05, autovacuum_analyze_scale_factor: 0.02 }],
    ['notifications', { autovacuum_vacuum_scale_factor: 0.05 }],
    ['agents', { autovacuum_vacuum_scale_factor: 0.1 }],
    ['ticket_presence', { autovacuum_vacuum_scale_factor: 0.02 }],
];

async function ensureTable(client, schema) {
    await q(client, `CREATE TABLE IF NOT EXISTS ${ident(schema)}.schema_migrations (
        id text PRIMARY KEY, "appliedAt" timestamptz NOT NULL DEFAULT now(), note text)`);
    // A step an operator rolled back stays down: start-up skips it until it is applied again by hand.
    await q(client, `CREATE TABLE IF NOT EXISTS ${ident(schema)}.schema_migrations_held (id text PRIMARY KEY, "heldAt" timestamptz NOT NULL DEFAULT now())`);
}

async function schemas(client) {
    const { rows } = await q(client, 'SELECT nspname FROM pg_namespace WHERE nspname = $1', [CONFIGURED]);
    return new Set(rows.map((r) => r.nspname));
}

const MIGRATIONS = [
    {
        // Phase 2: Authorization cockpit (master prompt §K). New tables only; nothing existing is changed. Runs by
        // itself at start-up. Down drops exactly these tables (and with them every cockpit row - the base roles in
        // Manage Access are untouched, so everyone falls back to today's Agent / Supervisor / Admin behaviour).
        id: '7.1-auth',
        describe: 'Authorization cockpit tables (auth_profiles, auth_user_profiles, auth_user_scope, auth_permission_overrides, auth_change_log, auth_permission_usage) + 8 seeded custom profiles',
        async up(client) {
            const S = ident(activeSchema());
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.auth_profiles (
                id serial PRIMARY KEY,
                code text NOT NULL UNIQUE,
                name text NOT NULL,
                description text,
                mode text NOT NULL DEFAULT 'add' CHECK (mode IN ('add', 'restrict')),
                keys text[] NOT NULL DEFAULT '{}',
                "scopePreset" jsonb NOT NULL DEFAULT '{}',
                active boolean NOT NULL DEFAULT true,
                "seedKey" text,
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.auth_user_profiles (
                id serial PRIMARY KEY,
                "agentId" int NOT NULL REFERENCES ${S}.agents(id) ON DELETE CASCADE,
                "profileId" int NOT NULL REFERENCES ${S}.auth_profiles(id) ON DELETE CASCADE,
                "validFrom" timestamptz,
                "validTo" timestamptz,
                reason text NOT NULL,
                "createdBy" text,
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                UNIQUE ("agentId", "profileId"))`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.auth_user_scope (
                "agentId" int PRIMARY KEY REFERENCES ${S}.agents(id) ON DELETE CASCADE,
                visibility text NOT NULL DEFAULT 'all' CHECK (visibility IN ('all', 'groups', 'own')),
                workspaces jsonb NOT NULL DEFAULT '"all"',
                applications jsonb NOT NULL DEFAULT '"all"',
                "updatedBy" text,
                "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.auth_permission_overrides (
                id serial PRIMARY KEY,
                "agentId" int NOT NULL REFERENCES ${S}.agents(id) ON DELETE CASCADE,
                key text NOT NULL,
                effect text NOT NULL CHECK (effect IN ('grant', 'deny')),
                "expiresAt" timestamptz,
                reason text NOT NULL,
                "createdBy" text,
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                UNIQUE ("agentId", key))`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.auth_change_log (
                id serial PRIMARY KEY,
                "actorEmail" text,
                action text NOT NULL,
                target text,
                before jsonb,
                after jsonb,
                reason text,
                "createdAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE INDEX IF NOT EXISTS auth_change_log_created_idx ON ${S}.auth_change_log ("createdAt")`);
            // Last use of each permission per person (Access review: "unused in 90 days"); written in batches.
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.auth_permission_usage (
                "agentId" int NOT NULL REFERENCES ${S}.agents(id) ON DELETE CASCADE,
                key text NOT NULL,
                "lastUsedAt" timestamptz NOT NULL,
                PRIMARY KEY ("agentId", key))`);
            const { SEED_PROFILES } = require('../lib/authSeed');
            for (const p of SEED_PROFILES) {
                await q(client, `INSERT INTO ${S}.auth_profiles (code, name, description, mode, keys, "scopePreset", "seedKey")
                                 VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (code) DO NOTHING`,
                [p.code, p.name, p.description, p.mode, p.keys, JSON.stringify(p.scopePreset), `7.1-auth:${p.code}`]);
            }
            return `tables created, ${SEED_PROFILES.length} custom profiles seeded`;
        },
        async down(client) {
            const S = ident(activeSchema());
            for (const t of ['auth_permission_usage', 'auth_change_log', 'auth_permission_overrides', 'auth_user_scope', 'auth_user_profiles', 'auth_profiles']) {
                await q(client, `DROP TABLE IF EXISTS ${S}.${t}`);
            }
            return 'cockpit tables dropped';
        },
    },
    {
        // Phase 2: attachments (master prompt §L). A new table plus one new counter column on tickets (default 0, so
        // existing rows and every existing query are unaffected). The unused v1 table "attachments" is left untouched.
        // Down drops the metadata only - the files on the SFTP server stay where they are (list them first
        // with: SELECT "storageRef" FROM <schema>.ticket_attachments if they should be removed too).
        id: '7.1-attachments',
        describe: 'ticket_attachments table + tickets."attachmentCount"',
        async up(client) {
            const S = ident(activeSchema());
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.ticket_attachments (
                id serial PRIMARY KEY,
                "ticketId" int NOT NULL REFERENCES ${S}.tickets(id) ON DELETE CASCADE,
                "conversationId" int REFERENCES ${S}.conversations(id) ON DELETE SET NULL,
                "fileName" text NOT NULL,
                "contentType" text NOT NULL,
                size bigint NOT NULL CHECK (size >= 0),
                sha256 text,
                "storageAdapter" text NOT NULL,
                "storageKey" text NOT NULL,
                "storageRef" text NOT NULL,
                channel text NOT NULL CHECK (channel IN ('agent', 'portal', 'email')),
                "uploadedByAgentId" int REFERENCES ${S}.agents(id) ON DELETE SET NULL,
                "inlineCid" text,
                "scanStatus" text NOT NULL DEFAULT 'not_scanned' CHECK ("scanStatus" IN ('not_scanned', 'clean', 'infected', 'failed')),
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                "deletedAt" timestamptz,
                "deletedReason" text)`);
            await q(client, `CREATE INDEX IF NOT EXISTS ticket_attachments_ticket_idx ON ${S}.ticket_attachments ("ticketId") WHERE "deletedAt" IS NULL`);
            await q(client, `CREATE INDEX IF NOT EXISTS ticket_attachments_conv_idx ON ${S}.ticket_attachments ("conversationId") WHERE "conversationId" IS NOT NULL`);
            await q(client, `ALTER TABLE ${S}.tickets ADD COLUMN IF NOT EXISTS "attachmentCount" int NOT NULL DEFAULT 0`);
            return 'ticket_attachments created, tickets."attachmentCount" added';
        },
        async down(client) {
            const S = ident(activeSchema());
            await q(client, `DROP TABLE IF EXISTS ${S}.ticket_attachments`);
            await q(client, `ALTER TABLE ${S}.tickets DROP COLUMN IF EXISTS "attachmentCount"`);
            return 'ticket_attachments dropped, tickets."attachmentCount" dropped (files on the storage server are not touched)';
        },
    },
    {
        // Phase 3: workspaces (service desks) and applications (master prompt §H 6 / 7, §I). Additive: new tables, nullable
        // columns, then the backfill of every existing ticket per the approved docs/v7/APP-MAPPING.md §0 (category /
        // function / type are never changed), then "applicationId" / "workspaceId" get a default (SS / SEC_SALES) and
        // NOT NULL, so every insert path - including old scripts that do not know the columns - stays valid.
        // Only Secondary Sales is enabled; the other workspaces stay off until an Admin turns them on.
        id: '7.2-workspaces',
        describe: 'workspaces, applications, priority_matrix, status/field workspace mapping, mail classification tables; workspace / application columns; ticket backfill',
        async up(client) {
            const S = ident(activeSchema());
            const { WORKSPACES, APPLICATIONS, MATRIX, RECORD_CLASSES, CLASSIFICATION_SOURCES, BACKFILL_SQL } = require('../lib/workspaceSeed');
            const list = (a) => a.map((v) => `'${v}'`).join(', ');
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.workspaces (
                id serial PRIMARY KEY,
                key text NOT NULL UNIQUE CHECK (key ~ '^[A-Z][A-Z0-9_]{1,19}$'),
                name text NOT NULL,
                "shortCode" text NOT NULL,
                icon text,
                color text,
                description text,
                enabled boolean NOT NULL DEFAULT false,
                "portalEnabled" boolean NOT NULL DEFAULT false,
                position int NOT NULL DEFAULT 0,
                "priorityMode" text NOT NULL DEFAULT 'SEVERITY_MATRIX' CHECK ("priorityMode" IN ('SEVERITY_MATRIX', 'IMPACT_URGENCY', 'BOTH')),
                "categoryLabel" text NOT NULL DEFAULT 'Category',
                "functionLabel" text NOT NULL DEFAULT 'Function',
                "defaultGroupId" int REFERENCES ${S}.groups(id) ON DELETE SET NULL,
                "defaultSlaPolicyId" int REFERENCES ${S}.sla_policies(id) ON DELETE SET NULL,
                settings jsonb NOT NULL DEFAULT '{}',
                "seedKey" text,
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.applications (
                id serial PRIMARY KEY,
                code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9]{2,8}$'),
                name text NOT NULL,
                "workspaceId" int NOT NULL REFERENCES ${S}.workspaces(id),
                description text,
                icon text,
                aliases text[] NOT NULL DEFAULT '{}',
                "techStack" text[] NOT NULL DEFAULT '{}',
                hosting text[] NOT NULL DEFAULT '{}',
                "database" text[] NOT NULL DEFAULT '{}',
                criticality text,
                "businessOwner" text,
                "itOwnerAgentId" int REFERENCES ${S}.agents(id) ON DELETE SET NULL,
                "supportGroupId" int REFERENCES ${S}.groups(id) ON DELETE SET NULL,
                "defaultSlaPolicyId" int REFERENCES ${S}.sla_policies(id) ON DELETE SET NULL,
                "portalVisible" boolean NOT NULL DEFAULT true,
                active boolean NOT NULL DEFAULT true,
                position int NOT NULL DEFAULT 0,
                "seedKey" text,
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.priority_matrix (
                id serial PRIMARY KEY,
                "workspaceId" int NOT NULL REFERENCES ${S}.workspaces(id) ON DELETE CASCADE,
                impact smallint NOT NULL CHECK (impact BETWEEN 1 AND 4),
                urgency smallint NOT NULL CHECK (urgency BETWEEN 1 AND 4),
                priority smallint NOT NULL CHECK (priority BETWEEN 1 AND 4),
                UNIQUE ("workspaceId", impact, urgency))`);
            // A status with no rows here is offered in every workspace (today's statuses keep working everywhere).
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.status_workspaces (
                "statusId" int NOT NULL REFERENCES ${S}.ticket_statuses(id) ON DELETE CASCADE,
                "workspaceId" int NOT NULL REFERENCES ${S}.workspaces(id) ON DELETE CASCADE,
                PRIMARY KEY ("statusId", "workspaceId"))`);
            // Per-workspace field settings. A field with no row for a workspace behaves as today (field_definitions).
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.field_workspaces (
                id serial PRIMARY KEY,
                "fieldId" int NOT NULL REFERENCES ${S}.field_definitions(id) ON DELETE CASCADE,
                "workspaceId" int NOT NULL REFERENCES ${S}.workspaces(id) ON DELETE CASCADE,
                "labelOverride" text,
                "requiredOnCreate" boolean NOT NULL DEFAULT false,
                "requiredBeforeResolve" boolean NOT NULL DEFAULT false,
                visible boolean NOT NULL DEFAULT true,
                position int,
                section text,
                "helpText" text,
                "visibleWhen" jsonb,
                "portalVisible" boolean NOT NULL DEFAULT false,
                UNIQUE ("fieldId", "workspaceId"))`);
            await q(client, `ALTER TABLE ${S}.field_definitions ADD COLUMN IF NOT EXISTS storage text NOT NULL DEFAULT 'column' CHECK (storage IN ('column', 'sap', 'it', 'program', 'custom'))`);
            await q(client, `ALTER TABLE ${S}.field_choices ADD COLUMN IF NOT EXISTS "workspaceId" int REFERENCES ${S}.workspaces(id)`);
            await q(client, `ALTER TABLE ${S}.field_choices ADD COLUMN IF NOT EXISTS meta jsonb NOT NULL DEFAULT '{}'`);
            for (const t of ['groups', 'sla_policies', 'severity_rules', 'canned_responses', 'scenarios', 'automation_rules', 'articles', 'email_templates', 'saved_views']) {
                await q(client, `ALTER TABLE ${S}.${t} ADD COLUMN IF NOT EXISTS "workspaceId" int REFERENCES ${S}.workspaces(id)`);
            }
            for (const t of ['sla_policies', 'automation_rules']) {
                await q(client, `ALTER TABLE ${S}.${t} ADD COLUMN IF NOT EXISTS "applicationId" int REFERENCES ${S}.applications(id)`);
            }
            // Single mailbox classification (§J): Admin sender rules and the learning table (suggestions only).
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.mail_sender_rules (
                id serial PRIMARY KEY,
                kind text NOT NULL CHECK (kind IN ('domain', 'email')),
                pattern text NOT NULL,
                "applicationId" int NOT NULL REFERENCES ${S}.applications(id) ON DELETE CASCADE,
                note text,
                active boolean NOT NULL DEFAULT true,
                "createdBy" text,
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                UNIQUE (kind, pattern))`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.classification_learning (
                "applicationId" int NOT NULL REFERENCES ${S}.applications(id) ON DELETE CASCADE,
                keyword text NOT NULL,
                hits int NOT NULL DEFAULT 1,
                "lastSeenAt" timestamptz NOT NULL DEFAULT now(),
                PRIMARY KEY ("applicationId", keyword))`);

            // Seeds (once; tagged so down removes exactly these rows)
            for (const w of WORKSPACES) {
                await q(client, `INSERT INTO ${S}.workspaces (key, name, "shortCode", icon, color, description, enabled, "portalEnabled", position, "priorityMode", "categoryLabel", "functionLabel", "seedKey")
                                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) ON CONFLICT (key) DO NOTHING`,
                [w.key, w.name, w.shortCode, w.icon, w.color, w.description, w.enabled, w.portalEnabled, w.position, w.priorityMode, w.categoryLabel, w.functionLabel, `7.2:${w.key}`]);
            }
            const ws = Object.fromEntries((await q(client, `SELECT id, key FROM ${S}.workspaces`)).rows.map((r) => [r.key, r.id]));
            for (const [i, [code, name, wk, aliases, active]] of APPLICATIONS.entries()) {
                await q(client, `INSERT INTO ${S}.applications (code, name, "workspaceId", aliases, active, position, "seedKey") VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (code) DO NOTHING`,
                    [code, name, ws[wk], aliases, active, i + 1, `7.2:${code}`]);
            }
            for (const key of ['SAP', 'S4_PROGRAM', 'DIGITAL_APPS', 'INFRA_IT']) {
                for (const m of MATRIX) {
                    await q(client, `INSERT INTO ${S}.priority_matrix ("workspaceId", impact, urgency, priority) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`, [ws[key], m.impact, m.urgency, m.priority]);
                }
            }
            // Existing type choices: record class INCIDENT (§H 6); nothing else in Secondary Sales changes.
            await q(client, `UPDATE ${S}.field_choices c SET meta = c.meta || '{"recordClass": "INCIDENT"}'::jsonb
                             FROM ${S}.field_definitions d WHERE d.id = c."fieldId" AND d.key = 'type' AND NOT (c.meta ? 'recordClass')`);

            // Ticket columns, backfill, then the defaults and NOT NULL.
            await q(client, `ALTER TABLE ${S}.tickets
                ADD COLUMN IF NOT EXISTS "workspaceId" int REFERENCES ${S}.workspaces(id),
                ADD COLUMN IF NOT EXISTS "applicationId" int REFERENCES ${S}.applications(id),
                ADD COLUMN IF NOT EXISTS "recordClass" text NOT NULL DEFAULT 'INCIDENT' CHECK ("recordClass" IN (${list(RECORD_CLASSES)})),
                ADD COLUMN IF NOT EXISTS "classificationSource" text CHECK ("classificationSource" IN (${list(CLASSIFICATION_SOURCES)})),
                ADD COLUMN IF NOT EXISTS "classificationConfidence" real,
                ADD COLUMN IF NOT EXISTS impact smallint CHECK (impact BETWEEN 1 AND 4),
                ADD COLUMN IF NOT EXISTS urgency smallint CHECK (urgency BETWEEN 1 AND 4),
                ADD COLUMN IF NOT EXISTS custom jsonb NOT NULL DEFAULT '{}'`);
            const filled = await q(client, `UPDATE ${S}.tickets t SET "applicationId" = a.id, "workspaceId" = a."workspaceId", "classificationSource" = 'backfill'
                FROM ${S}.applications a WHERE t."applicationId" IS NULL AND a.code = (${BACKFILL_SQL})`);
            const ss = (await q(client, `SELECT id, "workspaceId" FROM ${S}.applications WHERE code = 'SS'`)).rows[0];
            await q(client, `ALTER TABLE ${S}.tickets ALTER COLUMN "applicationId" SET DEFAULT ${Number(ss.id)}, ALTER COLUMN "workspaceId" SET DEFAULT ${Number(ss.workspaceId)}`);
            await q(client, `ALTER TABLE ${S}.tickets ALTER COLUMN "applicationId" SET NOT NULL, ALTER COLUMN "workspaceId" SET NOT NULL`);
            for (const [name, cols] of [['ws_status', '"workspaceId", "statusId"'], ['ws_created', '"workspaceId", "createdAt"'], ['app_status', '"applicationId", "statusId"'],
                ['app_created', '"applicationId", "createdAt"'], ['ws_agent', '"workspaceId", "agentId"'], ['record_class', '"recordClass"']]) {
                await q(client, `CREATE INDEX IF NOT EXISTS tickets_${name}_idx ON ${S}.tickets (${cols})`);
            }
            await q(client, `CREATE INDEX IF NOT EXISTS tickets_custom_gin_idx ON ${S}.tickets USING gin (custom)`);
            return `${WORKSPACES.length} workspaces, ${APPLICATIONS.length} applications seeded; ${filled.rowCount} tickets backfilled`;
        },
        async down(client) {
            const S = ident(activeSchema());
            await q(client, `ALTER TABLE ${S}.tickets DROP COLUMN IF EXISTS "workspaceId", DROP COLUMN IF EXISTS "applicationId", DROP COLUMN IF EXISTS "recordClass",
                DROP COLUMN IF EXISTS "classificationSource", DROP COLUMN IF EXISTS "classificationConfidence", DROP COLUMN IF EXISTS impact,
                DROP COLUMN IF EXISTS urgency, DROP COLUMN IF EXISTS custom`);
            for (const t of ['sla_policies', 'automation_rules']) await q(client, `ALTER TABLE ${S}.${t} DROP COLUMN IF EXISTS "applicationId"`);
            for (const t of ['groups', 'sla_policies', 'severity_rules', 'canned_responses', 'scenarios', 'automation_rules', 'articles', 'email_templates', 'saved_views', 'field_choices']) {
                await q(client, `ALTER TABLE ${S}.${t} DROP COLUMN IF EXISTS "workspaceId"`);
            }
            await q(client, `ALTER TABLE ${S}.field_choices DROP COLUMN IF EXISTS meta`);
            await q(client, `ALTER TABLE ${S}.field_definitions DROP COLUMN IF EXISTS storage`);
            for (const t of ['classification_learning', 'mail_sender_rules', 'field_workspaces', 'status_workspaces', 'priority_matrix', 'applications', 'workspaces']) {
                await q(client, `DROP TABLE IF EXISTS ${S}.${t}`);
            }
            return 'workspace / application tables and columns dropped (category, function and type values were never changed)';
        },
    },
    {
        // Generic Samadhan (user, 2026-11-07): one app id 'samadhan' for the hub rows (grants, access history, usage,
        // inbox - only rows of this app); the catalogue for primary sales (SAP), secondary sales on Arteria today and
        // Salescode.AI going forward, digital apps and IT. Labels change only where they are still the seeded ones (an
        // Admin's own names stay). applications.vendor added. Down: removes the vendor column and the two new
        // applications when unused; the hub rows keep the 'samadhan' id.
        id: '7.3-generic',
        describe: "hub rows under app id 'samadhan'; generic catalogue (Arteria / Salescode.AI / SAP primary sales); applications.vendor",
        async up(client) {
            const S = ident(activeSchema());
            const { APPLICATIONS, SEC_SALES_DESC, SAP_DESC } = require('../lib/workspaceSeed');
            const has = async (table) => (await q(client, 'SELECT to_regclass($1) AS t', [table])).rows[0].t !== null;
            const col = async (table, c) => (await q(client, `SELECT 1 FROM information_schema.columns WHERE table_schema = 'emami_apps' AND table_name = $1 AND column_name = $2`, [table, c])).rows.length > 0;
            let hub = 0;
            if (await has('emami_apps.authorized_user_apps')) {
                await q(client, `DELETE FROM emami_apps.authorized_user_apps o WHERE o.app_id = 'setu'
                                 AND EXISTS (SELECT 1 FROM emami_apps.authorized_user_apps n WHERE n.app_id = 'samadhan' AND n.email = o.email)`);
                hub += (await q(client, `UPDATE emami_apps.authorized_user_apps SET app_id = 'samadhan' WHERE app_id = 'setu'`)).rowCount;
            }
            for (const t of ['access_change_history', 'events', 'notifications']) {
                if ((await has(`emami_apps.${t}`)) && (await col(t, 'app_id'))) hub += (await q(client, `UPDATE emami_apps.${t} SET app_id = 'samadhan' WHERE app_id = 'setu'`)).rowCount;
            }
            if ((await has('emami_apps.notifications')) && (await col('notifications', 'ref_key'))) {
                await q(client, `UPDATE emami_apps.notifications n SET ref_key = 'samadhan:' || substr(n.ref_key, 6) WHERE n.ref_key LIKE 'setu:%'
                                 AND NOT EXISTS (SELECT 1 FROM emami_apps.notifications x WHERE x.ref_key = 'samadhan:' || substr(n.ref_key, 6))`);
            }
            await q(client, `ALTER TABLE ${S}.applications ADD COLUMN IF NOT EXISTS vendor text`);
            const OLD = { MSFA: 'mSFA App', RMSFA: 'Rural mSFA App', SUP: 'Supervisor App', MR: 'SalesCode MR App', DMS: 'SalesCode DMS App', SCB2B: 'SalesCode B2B App', B2B: 'B2B App', B2C: 'B2C App' };
            const ws = Object.fromEntries((await q(client, `SELECT id, key FROM ${S}.workspaces`)).rows.map((r) => [r.key, r.id]));
            for (const [i, [code, name, wk, aliases, active, vendor]] of APPLICATIONS.entries()) {
                const ins = await q(client, `INSERT INTO ${S}.applications (code, name, "workspaceId", aliases, active, position, vendor, "seedKey") VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                                             ON CONFLICT (code) DO NOTHING RETURNING id`, [code, name, ws[wk], aliases, active, i + 1, vendor ?? null, `7.3:${code}`]);
                if (ins.rows.length) continue;
                if (OLD[code]) {
                    await q(client, `UPDATE ${S}.applications SET name = $3, aliases = $4, vendor = COALESCE(vendor, $5), position = $6, "updatedAt" = now()
                                     WHERE code = $1 AND name = $2`, [code, OLD[code], name, aliases, vendor ?? null, i + 1]);
                }
                if (vendor) await q(client, `UPDATE ${S}.applications SET vendor = COALESCE(vendor, $2) WHERE code = $1`, [code, vendor]);
            }
            // The in-house B2B / B2C codes: off unless tickets already use them.
            await q(client, `UPDATE ${S}.applications a SET active = false, aliases = '{}' WHERE a.code IN ('B2B', 'B2C')
                             AND NOT EXISTS (SELECT 1 FROM ${S}.tickets t WHERE t."applicationId" = a.id)`);
            await q(client, `UPDATE ${S}.applications SET aliases = array_remove(aliases, 'setu') WHERE 'setu' = ANY(aliases)`);
            await q(client, `UPDATE ${S}.workspaces SET name = 'SAP & Primary Sales', description = $1, "updatedAt" = now() WHERE key = 'SAP' AND name = 'SAP Support'`, [SAP_DESC]);
            await q(client, `UPDATE ${S}.workspaces SET description = $1, "updatedAt" = now() WHERE key = 'SEC_SALES' AND description LIKE 'Secondary sales and the sales apps%'`, [SEC_SALES_DESC]);
            // One name for the helpdesk in mail and on screens (only where it is still the old default text).
            await q(client, `UPDATE ${S}.email_templates SET subject = replace(subject, 'Emami Service Desk', 'Emami Service Desk'),
                             body = replace(body, 'Emami Service Desk', 'Emami Service Desk') WHERE subject LIKE '%Emami Service Desk%' OR body LIKE '%Emami Service Desk%'`);
            await q(client, `UPDATE ${S}.settings SET value = '"Samadhan – Emami Service Desk"' WHERE key = 'general.helpdeskName' AND value = '"Emami Service Desk"'`);
            return `hub rows moved to 'samadhan': ${hub}; catalogue made generic`;
        },
        async down(client) {
            const S = ident(activeSchema());
            await q(client, `DELETE FROM ${S}.applications a WHERE a."seedKey" IN ('7.3:SCSUP', '7.3:SCB2C')
                             AND NOT EXISTS (SELECT 1 FROM ${S}.tickets t WHERE t."applicationId" = a.id)`);
            await q(client, `ALTER TABLE ${S}.applications DROP COLUMN IF EXISTS vendor`);
            return 'vendor column and unused new applications removed (names and hub rows unchanged)';
        },
    },
    {
        // Phase 4: the SAP & Primary Sales desk (master prompt §H, §I, §O, §P). New tables (SAP details, reference masters,
        // external references), three ticket columns (confidential, root cause, resolution code), the SAP configuration
        // and the per-desk field rules. Secondary Sales is unchanged: its fields, statuses and rules stay as they are
        // (existing automation rules are marked as Secondary Sales rules so they no longer touch other desks).
        // Every row inserted is recorded in settings 'seed.7.4'; down removes exactly those plus the new tables / columns.
        id: '7.4-sap',
        describe: 'SAP details, reference masters, external references; confidential / root cause / resolution code; SAP types, Module -> Sub-process tree, groups, routing, statuses, SLA, canned, scenarios; per-desk field rules',
        async up(client) {
            const S = ident(activeSchema());
            const seed = require('../lib/sapSeed');
            const m = { choiceIds: [], fieldIds: [], groupIds: [], ruleIds: [], salesRuleIds: [], policyIds: [], cannedIds: [], scenarioIds: [], statusIds: [], fieldWsIds: [] };
            await q(client, `ALTER TABLE ${S}.tickets ADD COLUMN IF NOT EXISTS confidential boolean NOT NULL DEFAULT false,
                ADD COLUMN IF NOT EXISTS "rootCauseCategory" text, ADD COLUMN IF NOT EXISTS "resolutionCode" text`);
            await q(client, `CREATE INDEX IF NOT EXISTS tickets_confidential_idx ON ${S}.tickets (confidential) WHERE confidential`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.ref_masters (
                id serial PRIMARY KEY, kind text NOT NULL CHECK (kind ~ '^[A-Z_]{2,30}$'), code text NOT NULL, description text,
                "parentCode" text, attrs jsonb NOT NULL DEFAULT '{}', active boolean NOT NULL DEFAULT true,
                "updatedAt" timestamptz NOT NULL DEFAULT now(), UNIQUE (kind, code))`);
            await q(client, `CREATE INDEX IF NOT EXISTS ref_masters_kind_idx ON ${S}.ref_masters (kind, code)`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.ticket_sap_details (
                "ticketId" int PRIMARY KEY REFERENCES ${S}.tickets(id) ON DELETE CASCADE,
                landscape text, "sapSystem" text, "sapClient" text, environment text, tcode text, "fioriAppId" text, "programName" text,
                "errorMessageClass" text, "errorMessageNo" text, "errorText" text, "shortDumpId" text, "idocNumber" text, "idocMessageType" text,
                "batchJob" text, "companyCode" text, plant text, "salesOrg" text, "purchOrg" text, "documentNumbers" jsonb NOT NULL DEFAULT '[]',
                "usersAffected" int, "businessProcess" text, "workaroundAvailable" boolean, "workaroundText" text, reproducible boolean,
                "stepsToReproduce" text, "expectedResult" text, "actualResult" text, "sapNotes" text[] NOT NULL DEFAULT '{}', "sapComponent" text,
                "riseOwner" text, "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE INDEX IF NOT EXISTS ticket_sap_details_sys_idx ON ${S}.ticket_sap_details ("sapSystem", tcode)`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.ticket_external_refs (
                id serial PRIMARY KEY, "ticketId" int NOT NULL REFERENCES ${S}.tickets(id) ON DELETE CASCADE,
                system text NOT NULL, ref text NOT NULL, status text, priority text, url text, owner text, justification text,
                "openedAt" timestamptz NOT NULL DEFAULT now(), "lastUpdateAt" timestamptz NOT NULL DEFAULT now(), "nudgedAt" timestamptz,
                notes text, "createdBy" int REFERENCES ${S}.agents(id) ON DELETE SET NULL, "createdAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE INDEX IF NOT EXISTS ticket_external_refs_idx ON ${S}.ticket_external_refs (system, ref)`);
            await q(client, `CREATE INDEX IF NOT EXISTS ticket_external_refs_ticket_idx ON ${S}.ticket_external_refs ("ticketId")`);

            const ws = Object.fromEntries((await q(client, `SELECT id, key FROM ${S}.workspaces`)).rows.map((r) => [r.key, r.id]));
            const OTHER_DESKS = ['SAP', 'S4_PROGRAM', 'DIGITAL_APPS', 'INFRA_IT'].filter((k) => ws[k]);

            // Statuses (id >= 100) for the non-sales desks.
            const pos = Number((await q(client, `SELECT COALESCE(max(position), 0) AS p FROM ${S}.ticket_statuses`)).rows[0].p);
            for (const [i, [id, name, pauses]] of seed.NEW_STATUSES.entries()) {
                const r = await q(client, `INSERT INTO ${S}.ticket_statuses (id, name, "pausesSla", "isResolved", "isClosed", position) VALUES ($1, $2, $3, false, false, $4)
                                          ON CONFLICT DO NOTHING RETURNING id`, [id, name, pauses, pos + i + 1]);
                if (r.rows.length) m.statusIds.push(id);
                for (const k of OTHER_DESKS) await q(client, `INSERT INTO ${S}.status_workspaces ("statusId", "workspaceId") VALUES ($1, $2) ON CONFLICT DO NOTHING`, [id, ws[k]]);
            }
            const statusId = Object.fromEntries((await q(client, `SELECT id, name FROM ${S}.ticket_statuses`)).rows.map((r) => [r.name, r.id]));

            // Fields: root cause + resolution code (shared lists), and the per-desk rules.
            const maxPos = Number((await q(client, `SELECT COALESCE(max(position), 0) AS p FROM ${S}.field_definitions`)).rows[0].p);
            for (const [i, f] of seed.NEW_FIELDS.entries()) {
                const r = await q(client, `INSERT INTO ${S}.field_definitions (key, label, type, required, position) VALUES ($1, $2, $3, false, $4) ON CONFLICT (key) DO NOTHING RETURNING id`,
                    [f.key, f.label, f.type, maxPos + i + 1]);
                if (!r.rows.length) continue;
                m.fieldIds.push(r.rows[0].id);
                for (const [j, v] of seed.LISTS[f.list].entries()) {
                    m.choiceIds.push((await q(client, `INSERT INTO ${S}.field_choices ("fieldId", value, position) VALUES ($1, $2, $3) RETURNING id`, [r.rows[0].id, v, j + 1])).rows[0].id);
                }
            }
            const fields = (await q(client, `SELECT id, key FROM ${S}.field_definitions`)).rows;
            const newKeys = seed.NEW_FIELDS.map((f) => f.key);
            const REQUIRED = { SAP: ['category', 'rootCauseCategory', 'resolutionCode'], INFRA_IT: ['category', 'resolutionCode'], DIGITAL_APPS: ['category', 'resolutionCode'], S4_PROGRAM: [] };
            const LABEL = { helpdeskAnalysis: 'Analysis', rcaSolution: 'Root cause / solution' };
            for (const f of fields) {
                if (ws.SEC_SALES && newKeys.includes(f.key)) {
                    const r = await q(client, `INSERT INTO ${S}.field_workspaces ("fieldId", "workspaceId", visible, "requiredOnCreate", "requiredBeforeResolve") VALUES ($1, $2, false, false, false)
                                              ON CONFLICT ("fieldId", "workspaceId") DO NOTHING RETURNING id`, [f.id, ws.SEC_SALES]);
                    m.fieldWsIds.push(...r.rows.map((x) => x.id));
                }
                for (const k of OTHER_DESKS) {
                    const r = await q(client, `INSERT INTO ${S}.field_workspaces ("fieldId", "workspaceId", "labelOverride", visible, "requiredOnCreate", "requiredBeforeResolve")
                                              VALUES ($1, $2, $3, $4, false, $5) ON CONFLICT ("fieldId", "workspaceId") DO NOTHING RETURNING id`,
                    [f.id, ws[k], LABEL[f.key] ?? null, !seed.SALES_ONLY_FIELDS.includes(f.key), (REQUIRED[k] || []).includes(f.key)]);
                    m.fieldWsIds.push(...r.rows.map((x) => x.id));
                }
            }

            if (ws.SAP) {
                const field = Object.fromEntries(fields.map((f) => [f.key, f.id]));
                // SAP types with their record class
                for (const [i, [value, rc]] of seed.SAP_TYPES.entries()) {
                    m.choiceIds.push((await q(client, `INSERT INTO ${S}.field_choices ("fieldId", value, position, "workspaceId", meta) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
                        [field.type, value, i + 1, ws.SAP, JSON.stringify({ recordClass: rc })])).rows[0].id);
                }
                // Module -> Sub-process
                let i = 0;
                for (const [module, subs] of [...Object.entries(seed.SAP_TREE), ...seed.SAP_INACTIVE.map((x) => [x, []])]) {
                    const active = !seed.SAP_INACTIVE.includes(module);
                    const pid = (await q(client, `INSERT INTO ${S}.field_choices ("fieldId", value, position, "workspaceId", active) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
                        [field.category, module, ++i, ws.SAP, active])).rows[0].id;
                    m.choiceIds.push(pid);
                    for (const [j, sub] of subs.entries()) {
                        m.choiceIds.push((await q(client, `INSERT INTO ${S}.field_choices ("fieldId", "parentId", value, position, "workspaceId") VALUES ($1, $2, $3, $4, $5) RETURNING id`,
                            [field.category, pid, sub, j + 1, ws.SAP])).rows[0].id);
                    }
                }
                // Groups, the desk's default group, routing by module
                for (const name of seed.SAP_GROUPS) {
                    const r = await q(client, `INSERT INTO ${S}.groups (name, description, assignment, "workspaceId") VALUES ($1, $2, 'ROUND_ROBIN', $3) ON CONFLICT (name) DO NOTHING RETURNING id`,
                        [name, name === 'SAP Service Desk' ? 'SAP L1 triage - new SAP tickets without a module land here' : null, ws.SAP]);
                    m.groupIds.push(...r.rows.map((x) => x.id));
                }
                const group = Object.fromEntries((await q(client, `SELECT id, name FROM ${S}.groups`)).rows.map((r) => [r.name, r.id]));
                await q(client, `UPDATE ${S}.workspaces SET "defaultGroupId" = $2 WHERE id = $1 AND "defaultGroupId" IS NULL`, [ws.SAP, group['SAP Service Desk']]);
                // Existing rules belong to Secondary Sales from now on (they were written for it).
                m.salesRuleIds = (await q(client, `UPDATE ${S}.automation_rules SET "workspaceId" = $1 WHERE "workspaceId" IS NULL RETURNING id`, [ws.SEC_SALES])).rows.map((r) => r.id);
                let p = 0;
                for (const [module, g] of Object.entries(seed.MODULE_GROUP)) {
                    if (!group[g]) continue;
                    const r = await q(client, `INSERT INTO ${S}.automation_rules (name, trigger, active, position, conditions, actions, "workspaceId") VALUES ($1, 'ON_CREATE', true, $2, $3, $4, $5)
                                              ON CONFLICT (name) DO NOTHING RETURNING id`,
                    [`SAP: ${module} to ${g}`, p++, JSON.stringify({ all: [{ field: 'groupId', op: 'is_empty' }, { field: 'category', op: 'eq', value: module }] }),
                        JSON.stringify([{ type: 'setGroup', value: group[g] }]), ws.SAP]);
                    m.ruleIds.push(...r.rows.map((x) => x.id));
                }
            }
            // SLA policies for SAP / Infra / Digital incidents (§O)
            for (const [k, name] of seed.SLA_WORKSPACES) {
                if (!ws[k]) continue;
                const r = await q(client, `INSERT INTO ${S}.sla_policies (name, "isDefault", position, "workspaceId") VALUES ($1, false, 50, $2) ON CONFLICT (name) DO NOTHING RETURNING id`, [name, ws[k]]);
                if (!r.rows.length) continue;
                m.policyIds.push(r.rows[0].id);
                for (const [prio, fr, res, bh] of seed.SLA_TARGETS) {
                    await q(client, `INSERT INTO ${S}.sla_targets ("policyId", priority, "firstResponseMins", "resolutionMins", "businessHours", escalate) VALUES ($1, $2, $3, $4, $5, true)`,
                        [r.rows[0].id, prio, fr, res, bh]);
                }
                await q(client, `UPDATE ${S}.workspaces SET "defaultSlaPolicyId" = $2 WHERE id = $1 AND "defaultSlaPolicyId" IS NULL`, [ws[k], r.rows[0].id]);
            }
            // Canned responses and scenarios
            for (const [k, folder, title, code, body] of seed.CANNED) {
                if (!ws[k]) continue;
                const r = await q(client, `INSERT INTO ${S}.canned_responses (folder, title, "shortCode", body, "workspaceId")
                                          SELECT $1, $2, $3, $4, $5 WHERE NOT EXISTS (SELECT 1 FROM ${S}.canned_responses WHERE lower("shortCode") = lower($3))
                                          RETURNING id`, [folder, title, code, body.replace(/\n/g, '<br>'), ws[k]]);
                m.cannedIds.push(...r.rows.map((x) => x.id));
            }
            for (const [k, name, description, actions] of seed.SCENARIOS) {
                const resolved = actions.map((a) => (a.type === 'setStatus' ? { type: 'setStatus', value: statusId[a.status] } : a));
                if (resolved.some((a) => a.type === 'setStatus' && !a.value)) continue;
                const r = await q(client, `INSERT INTO ${S}.scenarios (name, description, actions, position, "workspaceId") VALUES ($1, $2, $3, 50, $4) ON CONFLICT (name) DO NOTHING RETURNING id`,
                    [name, description, JSON.stringify(resolved), k ? ws[k] ?? null : null]);
                m.scenarioIds.push(...r.rows.map((x) => x.id));
            }
            // Starter reference masters (the table goes with down, so nothing to record).
            for (const [kind, rows] of Object.entries(seed.STARTER_MASTERS)) {
                for (const [code, description, parentCode] of rows) {
                    await q(client, `INSERT INTO ${S}.ref_masters (kind, code, description, "parentCode") VALUES ($1, $2, $3, $4) ON CONFLICT (kind, code) DO NOTHING`, [kind, code, description, parentCode ?? null]);
                }
            }
            await q(client, `INSERT INTO ${S}.settings (key, value) VALUES ('seed.7.4', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify(m)]);
            return `SAP desk configured: ${m.choiceIds.length} choices, ${m.groupIds.length} groups, ${m.ruleIds.length} routing rules, ${m.policyIds.length} SLA policies, ${m.statusIds.length} statuses`;
        },
        async down(client) {
            const S = ident(activeSchema());
            const m = (await q(client, `SELECT value FROM ${S}.settings WHERE key = 'seed.7.4'`)).rows[0]?.value || {};
            const ids = (k) => m[k] || [];
            await q(client, `DELETE FROM ${S}.scenarios WHERE id = ANY($1::int[])`, [ids('scenarioIds')]);
            await q(client, `DELETE FROM ${S}.canned_responses WHERE id = ANY($1::int[])`, [ids('cannedIds')]);
            await q(client, `UPDATE ${S}.workspaces SET "defaultSlaPolicyId" = NULL WHERE "defaultSlaPolicyId" = ANY($1::int[])`, [ids('policyIds')]);
            await q(client, `DELETE FROM ${S}.sla_policies WHERE id = ANY($1::int[])`, [ids('policyIds')]);
            await q(client, `DELETE FROM ${S}.automation_rules WHERE id = ANY($1::int[])`, [ids('ruleIds')]);
            await q(client, `UPDATE ${S}.automation_rules SET "workspaceId" = NULL WHERE id = ANY($1::int[])`, [ids('salesRuleIds')]);
            await q(client, `UPDATE ${S}.workspaces SET "defaultGroupId" = NULL WHERE "defaultGroupId" = ANY($1::int[])`, [ids('groupIds')]);
            await q(client, `UPDATE ${S}.tickets SET "groupId" = NULL WHERE "groupId" = ANY($1::int[])`, [ids('groupIds')]);
            await q(client, `DELETE FROM ${S}.groups WHERE id = ANY($1::int[])`, [ids('groupIds')]);
            await q(client, `DELETE FROM ${S}.field_workspaces WHERE id = ANY($1::int[])`, [ids('fieldWsIds')]);
            await q(client, `DELETE FROM ${S}.field_choices WHERE id = ANY($1::int[])`, [ids('choiceIds')]);
            await q(client, `DELETE FROM ${S}.field_definitions WHERE id = ANY($1::int[])`, [ids('fieldIds')]);
            await q(client, `DELETE FROM ${S}.status_workspaces WHERE "statusId" = ANY($1::int[])`, [ids('statusIds')]);
            await q(client, `DELETE FROM ${S}.ticket_statuses s WHERE s.id = ANY($1::int[]) AND NOT EXISTS (SELECT 1 FROM ${S}.tickets t WHERE t."statusId" = s.id)`, [ids('statusIds')]);
            await q(client, `DROP TABLE IF EXISTS ${S}.ticket_external_refs`);
            await q(client, `DROP TABLE IF EXISTS ${S}.ticket_sap_details`);
            await q(client, `DROP TABLE IF EXISTS ${S}.ref_masters`);
            await q(client, `ALTER TABLE ${S}.tickets DROP COLUMN IF EXISTS confidential, DROP COLUMN IF EXISTS "rootCauseCategory", DROP COLUMN IF EXISTS "resolutionCode"`);
            await q(client, `DELETE FROM ${S}.settings WHERE key = 'seed.7.4'`);
            return 'SAP desk configuration and tables removed';
        },
    },
    {
        // v7 Phase 5 (master prompt §I, §O): IT details; Digital Apps and Infra & IT types, Category -> Sub-category trees,
        // groups, default groups and routing; two generic Sales-app sub-categories; desk canned responses; the Digital Apps
        // agent profile's scope preset fixed (it named a desk code that does not exist).
        // Every row inserted is recorded in settings 'seed.7.5'; down removes exactly those plus the new table.
        id: '7.5-it',
        describe: 'IT details table; Digital Apps / Infra & IT types, category trees, groups, routing; Sales-app sub-categories; canned responses',
        async up(client) {
            const S = ident(activeSchema());
            const seed = require('../lib/itSeed');
            const m = { choiceIds: [], groupIds: [], ruleIds: [], cannedIds: [], defaultGroups: [], profileFixed: false };
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.ticket_it_details (
                "ticketId" int PRIMARY KEY REFERENCES ${S}.tickets(id) ON DELETE CASCADE,
                layer text, environment text, platform text, "deviceModel" text, os text, browser text, "appVersion" text, url text,
                "apiEndpoint" text, "odataService" text, "httpStatus" text, "correlationId" text, database text, hosting text,
                "serverName" text, "ipOrHost" text, "assetTag" text, "siteLocation" text, "usersAffected" int,
                "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE INDEX IF NOT EXISTS ticket_it_details_layer_idx ON ${S}.ticket_it_details (layer)`);

            const ws = Object.fromEntries((await q(client, `SELECT id, key FROM ${S}.workspaces`)).rows.map((r) => [r.key, r.id]));
            const field = Object.fromEntries((await q(client, `SELECT id, key FROM ${S}.field_definitions`)).rows.map((r) => [r.key, r.id]));
            const hasOwn = async (fieldId, wsId) => Number((await q(client, `SELECT count(*) AS n FROM ${S}.field_choices WHERE "fieldId" = $1 AND "workspaceId" = $2`, [fieldId, wsId])).rows[0].n) > 0;
            const addChoice = async (fieldId, value, pos, wsId, parentId = null, meta = null) => {
                const r = await q(client, `INSERT INTO ${S}.field_choices ("fieldId", "parentId", value, position, "workspaceId", meta) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
                    [fieldId, parentId, value, pos, wsId, JSON.stringify(meta ?? {})]);
                m.choiceIds.push(r.rows[0].id);
                return r.rows[0].id;
            };
            for (const [key, types, tree] of [['DIGITAL_APPS', seed.DIGITAL_TYPES, seed.DIGITAL_TREE], ['INFRA_IT', seed.IT_TYPES, seed.INFRA_TREE]]) {
                if (!ws[key]) continue;
                // Only when an Admin has not already built this desk's lists.
                if (field.type && !(await hasOwn(field.type, ws[key]))) {
                    for (const [i, [value, rc]] of types.entries()) await addChoice(field.type, value, i + 1, ws[key], null, { recordClass: rc });
                }
                if (field.category && !(await hasOwn(field.category, ws[key]))) {
                    let i = 0;
                    for (const [cat, subs] of Object.entries(tree)) {
                        const pid = await addChoice(field.category, cat, ++i, ws[key]);
                        for (const [j, sub] of subs.entries()) await addChoice(field.category, sub, j + 1, ws[key], pid);
                    }
                }
                // Groups, the desk's triage group, routing by category.
                for (const name of key === 'DIGITAL_APPS' ? seed.DIGITAL_GROUPS : seed.INFRA_GROUPS) {
                    const r = await q(client, `INSERT INTO ${S}.groups (name, description, assignment, "workspaceId") VALUES ($1, $2, 'ROUND_ROBIN', $3) ON CONFLICT (name) DO NOTHING RETURNING id`,
                        [name, name === seed.DEFAULT_GROUP[key] ? 'Triage - new tickets of this desk without a matching category land here' : null, ws[key]]);
                    m.groupIds.push(...r.rows.map((x) => x.id));
                }
                const group = Object.fromEntries((await q(client, `SELECT id, name FROM ${S}.groups`)).rows.map((r) => [r.name, r.id]));
                const d = await q(client, `UPDATE ${S}.workspaces SET "defaultGroupId" = $2 WHERE id = $1 AND "defaultGroupId" IS NULL RETURNING id`, [ws[key], group[seed.DEFAULT_GROUP[key]]]);
                if (d.rows.length) m.defaultGroups.push(ws[key]);
                let p = 0;
                for (const [cat, g] of Object.entries(seed.CATEGORY_GROUP[key])) {
                    if (!group[g]) continue;
                    const prefix = key === 'DIGITAL_APPS' ? 'Digital' : 'Infra';
                    const r = await q(client, `INSERT INTO ${S}.automation_rules (name, trigger, active, position, conditions, actions, "workspaceId") VALUES ($1, 'ON_CREATE', true, $2, $3, $4, $5)
                                              ON CONFLICT (name) DO NOTHING RETURNING id`,
                    [`${prefix}: ${cat} to ${g}`, 100 + p++, JSON.stringify({ all: [{ field: 'groupId', op: 'is_empty' }, { field: 'category', op: 'eq', value: cat }] }),
                        JSON.stringify([{ type: 'setGroup', value: group[g] }]), ws[key]]);
                    m.ruleIds.push(...r.rows.map((x) => x.id));
                }
            }
            // Secondary Sales: one new category with the two sub-categories that had no equivalent (DISCOVERY §9.1).
            if (ws.SEC_SALES && field.category) {
                const exists = await q(client, `SELECT 1 FROM ${S}.field_choices WHERE "fieldId" = $1 AND "parentId" IS NULL AND value = $2`, [field.category, seed.SALES_APP_CATEGORY]);
                if (!exists.rows.length) {
                    const pos = Number((await q(client, `SELECT COALESCE(max(position), 0) AS p FROM ${S}.field_choices WHERE "fieldId" = $1 AND "parentId" IS NULL`, [field.category])).rows[0].p);
                    const pid = await addChoice(field.category, seed.SALES_APP_CATEGORY, pos + 1, ws.SEC_SALES);
                    for (const [j, sub] of seed.SALES_APP_SUBS.entries()) await addChoice(field.category, sub, j + 1, ws.SEC_SALES, pid);
                }
            }
            for (const [k, folder, title, code, body] of seed.CANNED) {
                if (!ws[k]) continue;
                const r = await q(client, `INSERT INTO ${S}.canned_responses (folder, title, "shortCode", body, "workspaceId")
                                          SELECT $1, $2, $3, $4, $5 WHERE NOT EXISTS (SELECT 1 FROM ${S}.canned_responses WHERE lower("shortCode") = lower($3))
                                          RETURNING id`, [folder, title, code, body.replace(/\n/g, '<br>'), ws[k]]);
                m.cannedIds.push(...r.rows.map((x) => x.id));
            }
            // The Digital Apps agent profile pointed at 'DIGITAL' (no such desk) - fix only an untouched preset.
            const fix = await q(client, `UPDATE ${S}.auth_profiles SET "scopePreset" = '{"workspaces":["DIGITAL_APPS"]}'::jsonb
                                         WHERE code = 'DIGITAL_APPS_AGENT' AND "scopePreset" = '{"workspaces":["DIGITAL"]}'::jsonb RETURNING id`).catch(() => ({ rows: [] }));
            m.profileFixed = fix.rows.length > 0;
            await q(client, `INSERT INTO ${S}.settings (key, value) VALUES ('seed.7.5', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify(m)]);
            return `IT desks configured: ${m.choiceIds.length} choices, ${m.groupIds.length} groups, ${m.ruleIds.length} routing rules, ${m.cannedIds.length} canned responses`;
        },
        async down(client) {
            const S = ident(activeSchema());
            const m = (await q(client, `SELECT value FROM ${S}.settings WHERE key = 'seed.7.5'`)).rows[0]?.value || {};
            const ids = (k) => m[k] || [];
            await q(client, `DELETE FROM ${S}.canned_responses WHERE id = ANY($1::int[])`, [ids('cannedIds')]);
            await q(client, `DELETE FROM ${S}.automation_rules WHERE id = ANY($1::int[])`, [ids('ruleIds')]);
            await q(client, `UPDATE ${S}.workspaces SET "defaultGroupId" = NULL WHERE id = ANY($1::int[])`, [ids('defaultGroups')]);
            await q(client, `UPDATE ${S}.workspaces SET "defaultGroupId" = NULL WHERE "defaultGroupId" = ANY($1::int[])`, [ids('groupIds')]);
            await q(client, `UPDATE ${S}.tickets SET "groupId" = NULL WHERE "groupId" = ANY($1::int[])`, [ids('groupIds')]);
            await q(client, `DELETE FROM ${S}.groups WHERE id = ANY($1::int[])`, [ids('groupIds')]);
            await q(client, `DELETE FROM ${S}.field_choices WHERE id = ANY($1::int[]) AND "parentId" IS NOT NULL`, [ids('choiceIds')]);
            await q(client, `DELETE FROM ${S}.field_choices WHERE id = ANY($1::int[])`, [ids('choiceIds')]);
            if (m.profileFixed) await q(client, `UPDATE ${S}.auth_profiles SET "scopePreset" = '{"workspaces":["DIGITAL"]}'::jsonb WHERE code = 'DIGITAL_APPS_AGENT'`);
            await q(client, `DROP TABLE IF EXISTS ${S}.ticket_it_details`);
            await q(client, `DELETE FROM ${S}.settings WHERE key = 'seed.7.5'`);
            return 'IT desk configuration and table removed';
        },
    },
    {
        // v7 Phase 6 (master prompt §I, §O, §P): transports, change details, approval chains + ticket approvals, the
        // service catalogue and change windows; seeds the six approval chains and the catalogue (§O).
        // Seeded rows are recorded in settings 'seed.7.6'; down drops the new tables (all rows go with them).
        id: '7.6-change',
        describe: 'Transports, change details, approval chains and ticket approvals, service catalogue, change windows; chain and catalogue seeds',
        async up(client) {
            const S = ident(activeSchema());
            const seed = require('../lib/changeSeed');
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.ticket_transports (
                id serial PRIMARY KEY, "ticketId" int NOT NULL REFERENCES ${S}.tickets(id) ON DELETE CASCADE,
                "trNumber" text NOT NULL, description text, "trType" text, owner text, "sourceSystem" text, status text NOT NULL DEFAULT 'Created',
                "targetSystems" text[] NOT NULL DEFAULT '{}', "importedQasAt" timestamptz, "testedOkBy" text, "testedOkById" int, "approvedForPrdBy" text,
                "importedPrdAt" timestamptz, "returnCode" int, notes text, "createdBy" int REFERENCES ${S}.agents(id) ON DELETE SET NULL,
                "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now(), UNIQUE ("ticketId", "trNumber"))`);
            await q(client, `CREATE INDEX IF NOT EXISTS ticket_transports_tr_idx ON ${S}.ticket_transports ("trNumber")`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.ticket_change_details (
                "ticketId" int PRIMARY KEY REFERENCES ${S}.tickets(id) ON DELETE CASCADE,
                "changeType" text, "changeRisk" text, "plannedStart" timestamptz, "plannedEnd" timestamptz, "transportsNa" boolean NOT NULL DEFAULT false,
                "testEvidence" text, "implementationPlan" text, "backoutPlan" text, "accessValidTo" timestamptz, "freezeOverrideReason" text,
                "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE INDEX IF NOT EXISTS ticket_change_planned_idx ON ${S}.ticket_change_details ("plannedStart")`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.approval_chains (
                id serial PRIMARY KEY, name text NOT NULL, "workspaceId" int REFERENCES ${S}.workspaces(id) ON DELETE SET NULL, "applicationId" int,
                "appliesTo" jsonb NOT NULL DEFAULT '{}', steps jsonb NOT NULL DEFAULT '[]', active boolean NOT NULL DEFAULT true, "seedKey" text,
                "createdAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.ticket_approvals (
                id serial PRIMARY KEY, "ticketId" int NOT NULL REFERENCES ${S}.tickets(id) ON DELETE CASCADE,
                "chainId" int REFERENCES ${S}.approval_chains(id) ON DELETE SET NULL, round int NOT NULL DEFAULT 1, "stepNo" int NOT NULL, "stepName" text NOT NULL,
                "approverType" text NOT NULL, "approverAgentId" int REFERENCES ${S}.agents(id) ON DELETE SET NULL, "approverEmail" text,
                state text NOT NULL CHECK (state IN ('Waiting', 'Pending', 'Approved', 'Rejected', 'Cancelled')), decision text, comment text,
                "decidedAt" timestamptz, "decidedBy" text, "dueAt" timestamptz, "remindedAt" timestamptz, "tokenHash" text, "tokenExpiresAt" timestamptz,
                "createdAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE INDEX IF NOT EXISTS ticket_approvals_ticket_idx ON ${S}.ticket_approvals ("ticketId")`);
            await q(client, `CREATE INDEX IF NOT EXISTS ticket_approvals_pending_idx ON ${S}.ticket_approvals (state) WHERE state = 'Pending'`);
            await q(client, `CREATE UNIQUE INDEX IF NOT EXISTS ticket_approvals_token_idx ON ${S}.ticket_approvals ("tokenHash") WHERE "tokenHash" IS NOT NULL`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.service_catalog_items (
                id serial PRIMARY KEY, name text NOT NULL, "workspaceId" int NOT NULL REFERENCES ${S}.workspaces(id) ON DELETE CASCADE, "applicationId" int,
                description text, icon text, "recordClass" text NOT NULL DEFAULT 'SERVICE_REQUEST', "defaultType" text, category text, "function" text,
                "formSchema" jsonb NOT NULL DEFAULT '[]', "approvalChainId" int REFERENCES ${S}.approval_chains(id) ON DELETE SET NULL,
                "fulfilGroupId" int REFERENCES ${S}.groups(id) ON DELETE SET NULL, "slaPolicyId" int, "portalVisible" boolean NOT NULL DEFAULT false,
                active boolean NOT NULL DEFAULT true, position int NOT NULL DEFAULT 100, "seedKey" text, "createdAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.change_windows (
                id serial PRIMARY KEY, "workspaceId" int REFERENCES ${S}.workspaces(id) ON DELETE CASCADE, kind text NOT NULL CHECK (kind IN ('FREEZE', 'MAINTENANCE')),
                name text NOT NULL, "startsAt" timestamptz NOT NULL, "endsAt" timestamptz NOT NULL, systems text[] NOT NULL DEFAULT '{}', note text,
                "createdAt" timestamptz NOT NULL DEFAULT now(), CHECK ("endsAt" > "startsAt"))`);
            await q(client, `CREATE INDEX IF NOT EXISTS change_windows_range_idx ON ${S}.change_windows ("startsAt", "endsAt")`);

            const ws = Object.fromEntries((await q(client, `SELECT id, key FROM ${S}.workspaces`)).rows.map((r) => [r.key, r.id]));
            const group = Object.fromEntries((await q(client, `SELECT id, name FROM ${S}.groups`)).rows.map((r) => [r.name, r.id]));
            const chain = {};
            for (const c of seed.CHAINS) {
                const have = (await q(client, `SELECT id FROM ${S}.approval_chains WHERE "seedKey" = $1`, [`7.6:${c.key}`])).rows[0];
                if (have) { chain[c.key] = have.id; continue; }
                if (c.workspace && !ws[c.workspace]) continue;
                chain[c.key] = (await q(client, `INSERT INTO ${S}.approval_chains (name, "workspaceId", "appliesTo", steps, "seedKey") VALUES ($1, $2, $3, $4, $5) RETURNING id`,
                    [c.name, c.workspace ? ws[c.workspace] : null, JSON.stringify(c.appliesTo), JSON.stringify(c.steps), `7.6:${c.key}`])).rows[0].id;
            }
            let n = 0;
            for (const [i, [k, name, description, icon, rc, category, fn, chainKey, portal, fulfil, form]] of seed.CATALOG.entries()) {
                if (!ws[k]) continue;
                const key = `7.6:${k}:${name}`;
                if ((await q(client, `SELECT 1 FROM ${S}.service_catalog_items WHERE "seedKey" = $1`, [key])).rows.length) continue;
                await q(client, `INSERT INTO ${S}.service_catalog_items (name, "workspaceId", description, icon, "recordClass", category, "function", "formSchema", "approvalChainId",
                    "fulfilGroupId", "portalVisible", position, "seedKey") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
                [name, ws[k], description, icon, rc, category, fn, JSON.stringify(form), chainKey ? chain[chainKey] ?? null : null, fulfil ? group[fulfil] ?? null : null, portal, i + 1, key]);
                n++;
            }
            await q(client, `INSERT INTO ${S}.settings (key, value) VALUES ('seed.7.6', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify({ chains: Object.keys(chain).length, catalog: n })]);
            return `Change & access: ${Object.keys(chain).length} approval chains, ${n} catalogue items`;
        },
        async down(client) {
            const S = ident(activeSchema());
            for (const t of ['service_catalog_items', 'ticket_approvals', 'approval_chains', 'change_windows', 'ticket_change_details', 'ticket_transports']) {
                await q(client, `DROP TABLE IF EXISTS ${S}.${t}`);
            }
            await q(client, `DELETE FROM ${S}.settings WHERE key = 'seed.7.6'`);
            return 'Change & access tables removed';
        },
    },
    {
        // v7 Phase 7 (master prompt §I, §P): major incidents, post-incident reviews, problems (tickets."problemId"),
        // known-error details (KEDB) and problem candidates. Down drops the new tables and columns.
        id: '7.7-problem',
        describe: 'Major-incident columns, problem link, post-incident reviews, known errors (KEDB), problem candidates',
        async up(client) {
            const S = ident(activeSchema());
            await q(client, `ALTER TABLE ${S}.tickets ADD COLUMN IF NOT EXISTS "isMajorIncident" boolean NOT NULL DEFAULT false,
                ADD COLUMN IF NOT EXISTS "majorDeclaredAt" timestamptz, ADD COLUMN IF NOT EXISTS "majorBridgeUrl" text,
                ADD COLUMN IF NOT EXISTS "majorNextUpdateAt" timestamptz, ADD COLUMN IF NOT EXISTS "majorRemindedAt" timestamptz,
                ADD COLUMN IF NOT EXISTS "problemId" int REFERENCES ${S}.tickets(id) ON DELETE SET NULL`);
            await q(client, `CREATE INDEX IF NOT EXISTS tickets_major_idx ON ${S}.tickets ("isMajorIncident") WHERE "isMajorIncident"`);
            await q(client, `CREATE INDEX IF NOT EXISTS tickets_problem_idx ON ${S}.tickets ("problemId") WHERE "problemId" IS NOT NULL`);
            await q(client, `CREATE INDEX IF NOT EXISTS tickets_record_class_idx ON ${S}.tickets ("recordClass")`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.post_incident_reviews (
                "ticketId" int PRIMARY KEY REFERENCES ${S}.tickets(id) ON DELETE CASCADE, summary text, "impactDescription" text, timeline jsonb NOT NULL DEFAULT '[]',
                "rootCause" text, "rootCauseCategory" text, "contributingFactors" text, "correctiveActions" jsonb NOT NULL DEFAULT '[]',
                "preventiveActions" jsonb NOT NULL DEFAULT '[]', "reviewedBy" text, "reviewedAt" timestamptz,
                "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.problem_details (
                "ticketId" int PRIMARY KEY REFERENCES ${S}.tickets(id) ON DELETE CASCADE, status text NOT NULL DEFAULT 'Under investigation',
                "knownError" boolean NOT NULL DEFAULT false, symptom text, workaround text, "rootCause" text, "permanentFix" text,
                "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.problem_candidates (
                id serial PRIMARY KEY, key text NOT NULL UNIQUE, "applicationId" int, category text, "function" text, "ticketIds" int[] NOT NULL,
                "problemTicketId" int REFERENCES ${S}.tickets(id) ON DELETE SET NULL, "dismissedAt" timestamptz, "dismissedBy" text,
                "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            return 'Major incident, PIR, problem / KEDB and candidates ready';
        },
        async down(client) {
            const S = ident(activeSchema());
            for (const t of ['problem_candidates', 'problem_details', 'post_incident_reviews']) await q(client, `DROP TABLE IF EXISTS ${S}.${t}`);
            await q(client, `ALTER TABLE ${S}.tickets DROP COLUMN IF EXISTS "problemId", DROP COLUMN IF EXISTS "isMajorIncident", DROP COLUMN IF EXISTS "majorDeclaredAt",
                DROP COLUMN IF EXISTS "majorBridgeUrl", DROP COLUMN IF EXISTS "majorNextUpdateAt", DROP COLUMN IF EXISTS "majorRemindedAt"`);
            return 'Major incident / problem tables and columns removed';
        },
    },
    {
        // v7 Phase 8 (master prompt §I, §O): S/4HANA Programme details per ticket; the programme desk's types (with record
        // class), Process area -> Sub-process tree, groups, triage default, routing, the defect SLA and canned responses.
        // Seeded rows are recorded in settings 'seed.7.8'; down removes exactly those plus the new table.
        id: '7.8-program',
        describe: 'Programme details table; S/4 Programme types, process-area tree, groups, routing, defect SLA, canned responses',
        async up(client) {
            const S = ident(activeSchema());
            const seed = require('../lib/programSeed');
            const m = { choiceIds: [], groupIds: [], ruleIds: [], policyIds: [], cannedIds: [], defaultGroup: false, defaultSla: false };
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.ticket_program_details (
                "ticketId" int PRIMARY KEY REFERENCES ${S}.tickets(id) ON DELETE CASCADE,
                "activatePhase" text, "releaseWave" text, "testCycle" text, "testCaseId" text, "testScenario" text, "processArea" text, "defectSeverity" text,
                "migrationObject" text, "mockCycle" text, "cutoverStepId" text, "plannedStart" timestamptz, "plannedEnd" timestamptz, "simplificationItem" text,
                "atcFinding" text, "ricefwId" text, "fitGapId" text, "retestStatus" text, "retestBy" text, "retestAt" timestamptz,
                "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE INDEX IF NOT EXISTS ticket_program_cycle_idx ON ${S}.ticket_program_details ("testCycle")`);
            const ws = Object.fromEntries((await q(client, `SELECT id, key FROM ${S}.workspaces`)).rows.map((r) => [r.key, r.id]));
            const W = ws.S4_PROGRAM;
            if (W) {
                const field = Object.fromEntries((await q(client, `SELECT id, key FROM ${S}.field_definitions`)).rows.map((r) => [r.key, r.id]));
                const own = async (fid) => Number((await q(client, `SELECT count(*) AS n FROM ${S}.field_choices WHERE "fieldId" = $1 AND "workspaceId" = $2`, [fid, W])).rows[0].n) > 0;
                const add = async (fid, value, pos, parentId = null, meta = {}) => {
                    const r = await q(client, `INSERT INTO ${S}.field_choices ("fieldId", "parentId", value, position, "workspaceId", meta) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
                        [fid, parentId, value, pos, W, JSON.stringify(meta)]);
                    m.choiceIds.push(r.rows[0].id);
                    return r.rows[0].id;
                };
                if (field.type && !(await own(field.type))) for (const [i, [v, rc]] of seed.S4_TYPES.entries()) await add(field.type, v, i + 1, null, { recordClass: rc });
                if (field.category && !(await own(field.category))) {
                    let i = 0;
                    for (const [area, subs] of Object.entries(seed.PROCESS_TREE)) {
                        const pid = await add(field.category, area, ++i);
                        for (const [j, sub] of subs.entries()) await add(field.category, sub, j + 1, pid);
                    }
                }
                for (const name of seed.GROUPS) {
                    const r = await q(client, `INSERT INTO ${S}.groups (name, description, assignment, "workspaceId") VALUES ($1, $2, 'ROUND_ROBIN', $3) ON CONFLICT (name) DO NOTHING RETURNING id`,
                        [name, name === seed.DEFAULT_GROUP ? 'Programme triage - new defects without a matching work stream land here' : null, W]);
                    m.groupIds.push(...r.rows.map((x) => x.id));
                }
                const group = Object.fromEntries((await q(client, `SELECT id, name FROM ${S}.groups`)).rows.map((r) => [r.name, r.id]));
                m.defaultGroup = (await q(client, `UPDATE ${S}.workspaces SET "defaultGroupId" = $2 WHERE id = $1 AND "defaultGroupId" IS NULL RETURNING id`, [W, group[seed.DEFAULT_GROUP]])).rows.length > 0;
                let p = 0;
                for (const [area, g] of Object.entries(seed.AREA_GROUP)) {
                    if (!group[g]) continue;
                    const r = await q(client, `INSERT INTO ${S}.automation_rules (name, trigger, active, position, conditions, actions, "workspaceId") VALUES ($1, 'ON_CREATE', true, $2, $3, $4, $5)
                                              ON CONFLICT (name) DO NOTHING RETURNING id`,
                    [`S/4: ${area} to ${g}`, 200 + p++, JSON.stringify({ all: [{ field: 'groupId', op: 'is_empty' }, { field: 'category', op: 'eq', value: area }] }), JSON.stringify([{ type: 'setGroup', value: group[g] }]), W]);
                    m.ruleIds.push(...r.rows.map((x) => x.id));
                }
                const pol = await q(client, `INSERT INTO ${S}.sla_policies (name, "isDefault", position, "workspaceId") VALUES ($1, false, 60, $2) ON CONFLICT (name) DO NOTHING RETURNING id`, [seed.SLA_NAME, W]);
                if (pol.rows.length) {
                    m.policyIds.push(pol.rows[0].id);
                    for (const [prio, fr, res, bh] of seed.SLA_TARGETS) {
                        await q(client, `INSERT INTO ${S}.sla_targets ("policyId", priority, "firstResponseMins", "resolutionMins", "businessHours", escalate) VALUES ($1, $2, $3, $4, $5, true)`, [pol.rows[0].id, prio, fr, res, bh]);
                    }
                    m.defaultSla = (await q(client, `UPDATE ${S}.workspaces SET "defaultSlaPolicyId" = $2 WHERE id = $1 AND "defaultSlaPolicyId" IS NULL RETURNING id`, [W, pol.rows[0].id])).rows.length > 0;
                }
                for (const [, folder, title, code, body] of seed.CANNED) {
                    const r = await q(client, `INSERT INTO ${S}.canned_responses (folder, title, "shortCode", body, "workspaceId")
                                              SELECT $1, $2, $3, $4, $5 WHERE NOT EXISTS (SELECT 1 FROM ${S}.canned_responses WHERE lower("shortCode") = lower($3)) RETURNING id`,
                    [folder, title, code, body.replace(/\n/g, '<br>'), W]);
                    m.cannedIds.push(...r.rows.map((x) => x.id));
                }
                m.workspaceId = W;
            }
            await q(client, `INSERT INTO ${S}.settings (key, value) VALUES ('seed.7.8', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify(m)]);
            return `S/4 Programme desk configured: ${m.choiceIds.length} choices, ${m.groupIds.length} groups, ${m.ruleIds.length} routing rules`;
        },
        async down(client) {
            const S = ident(activeSchema());
            const m = (await q(client, `SELECT value FROM ${S}.settings WHERE key = 'seed.7.8'`)).rows[0]?.value || {};
            const ids = (k) => m[k] || [];
            await q(client, `DELETE FROM ${S}.canned_responses WHERE id = ANY($1::int[])`, [ids('cannedIds')]);
            if (m.defaultSla) await q(client, `UPDATE ${S}.workspaces SET "defaultSlaPolicyId" = NULL WHERE id = $1`, [m.workspaceId]);
            await q(client, `UPDATE ${S}.workspaces SET "defaultSlaPolicyId" = NULL WHERE "defaultSlaPolicyId" = ANY($1::int[])`, [ids('policyIds')]);
            await q(client, `DELETE FROM ${S}.sla_policies WHERE id = ANY($1::int[])`, [ids('policyIds')]);
            await q(client, `DELETE FROM ${S}.automation_rules WHERE id = ANY($1::int[])`, [ids('ruleIds')]);
            if (m.defaultGroup) await q(client, `UPDATE ${S}.workspaces SET "defaultGroupId" = NULL WHERE id = $1`, [m.workspaceId]);
            await q(client, `UPDATE ${S}.workspaces SET "defaultGroupId" = NULL WHERE "defaultGroupId" = ANY($1::int[])`, [ids('groupIds')]);
            await q(client, `UPDATE ${S}.tickets SET "groupId" = NULL WHERE "groupId" = ANY($1::int[])`, [ids('groupIds')]);
            await q(client, `DELETE FROM ${S}.groups WHERE id = ANY($1::int[])`, [ids('groupIds')]);
            await q(client, `DELETE FROM ${S}.field_choices WHERE id = ANY($1::int[]) AND "parentId" IS NOT NULL`, [ids('choiceIds')]);
            await q(client, `DELETE FROM ${S}.field_choices WHERE id = ANY($1::int[])`, [ids('choiceIds')]);
            await q(client, `DROP TABLE IF EXISTS ${S}.ticket_program_details`);
            await q(client, `DELETE FROM ${S}.settings WHERE key = 'seed.7.8'`);
            return 'S/4 Programme desk configuration and table removed';
        },
    },
    {
        // v7 Phase 9 (master prompt §Q): integrations - settings (hashed keys), monitoring sources (hashed tokens), the
        // call log and the de-duplication table; the new sources (SAP Cloud ALM, Monitoring alert, Teams, Walk-in,
        // SolMan import) are appended to sources.extra. Everything stays off until an Admin switches it on.
        id: '7.9-integrations',
        describe: 'Integrations (Cloud ALM, monitoring, Teams, SolMan import): settings, sources, call log, de-duplication; new ticket sources',
        async up(client) {
            const S = ident(activeSchema());
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.integrations (
                key text PRIMARY KEY, enabled boolean NOT NULL DEFAULT false, config jsonb NOT NULL DEFAULT '{}', "secretHash" text, "secretHint" text,
                "rotatedAt" timestamptz, "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.integration_sources (
                id serial PRIMARY KEY, name text NOT NULL, "applicationId" int REFERENCES ${S}.applications(id) ON DELETE SET NULL, "defaultPriority" int NOT NULL DEFAULT 2,
                enabled boolean NOT NULL DEFAULT true, "requesterEmail" text, "tokenHash" text NOT NULL, "tokenHint" text, "createdAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.integration_calls (
                id bigserial PRIMARY KEY, integration text NOT NULL, source text, ok boolean NOT NULL, status int, summary text, "externalId" text,
                "ticketId" int REFERENCES ${S}.tickets(id) ON DELETE SET NULL, "createdAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE INDEX IF NOT EXISTS integration_calls_idx ON ${S}.integration_calls (integration, id DESC)`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.integration_events (
                integration text NOT NULL, "externalId" text NOT NULL, "ticketId" int REFERENCES ${S}.tickets(id) ON DELETE CASCADE,
                "createdAt" timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (integration, "externalId"))`);
            for (const k of ['calm', 'monitoring', 'teams', 'solman']) {
                await q(client, `INSERT INTO ${S}.integrations (key, enabled, config) VALUES ($1, false, $2) ON CONFLICT (key) DO NOTHING`, [k, JSON.stringify(k === 'calm' ? { applicationCode: 'SAP' } : {})]);
            }
            const NEW = ['SAP Cloud ALM', 'Monitoring alert', 'Teams', 'Walk-in', 'SolMan import'];
            const cur = (await q(client, `SELECT value FROM ${S}.settings WHERE key = 'sources.extra'`)).rows[0]?.value;
            const list = Array.isArray(cur) ? cur : [];
            const added = NEW.filter((x) => !list.includes(x));
            await q(client, `INSERT INTO ${S}.settings (key, value) VALUES ('sources.extra', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify([...list, ...added])]);
            await q(client, `INSERT INTO ${S}.settings (key, value) VALUES ('seed.7.9', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify({ sourcesAdded: added })]);
            return `Integrations ready (all off); ${added.length} ticket sources added`;
        },
        async down(client) {
            const S = ident(activeSchema());
            const m = (await q(client, `SELECT value FROM ${S}.settings WHERE key = 'seed.7.9'`)).rows[0]?.value || {};
            const cur = (await q(client, `SELECT value FROM ${S}.settings WHERE key = 'sources.extra'`)).rows[0]?.value;
            if (Array.isArray(cur)) await q(client, `UPDATE ${S}.settings SET value = $1 WHERE key = 'sources.extra'`, [JSON.stringify(cur.filter((x) => !(m.sourcesAdded || []).includes(x)))]);
            for (const t of ['integration_events', 'integration_calls', 'integration_sources', 'integrations']) await q(client, `DROP TABLE IF EXISTS ${S}.${t}`);
            await q(client, `DELETE FROM ${S}.settings WHERE key = 'seed.7.9'`);
            return 'Integrations removed';
        },
    },
    {
        // Security review 2026-11-08: CSAT survey links were stored as sent. Each stored link becomes 'h:' + its SHA-256
        // (constants.csatKey), so a database read cannot rebuild a working link. Links already emailed keep working.
        // Down cannot bring the plain links back (one-way); it only records the step as rolled back. Code older than
        // this step answers 404 for converted links, so roll the code back only knowing that.
        id: '7.10-csat-hash',
        describe: 'CSAT survey links stored as SHA-256 hashes only',
        async up(client) {
            const S = ident(activeSchema());
            if (!(await q(client, 'SELECT to_regclass($1) AS t', [`${activeSchema()}.csat_requests`])).rows[0].t) return 'No survey links table yet';
            const r = await q(client, `UPDATE ${S}.csat_requests SET token = 'h:' || encode(sha256(convert_to(token, 'UTF8')), 'hex') WHERE token NOT LIKE 'h:%'`);
            return `${r.rowCount} survey links hashed`;
        },
        async down() {
            return 'Survey links stay hashed (one-way)';
        },
    },
    {
        // ITSM support model (2026-11-26): client / ITSM support vendor / hyperscaler lists (Admin > Support model), the
        // support vendor on each ticket, a hierarchical escalation matrix (levels climbed once resolution is overdue,
        // or by hand), the legacy ticket number of tickets moved from the vendor's old tool, more cloud categories for
        // Infra & IT. Rows inserted into existing tables are recorded in settings 'seed.7.11'; down removes exactly
        // those, the new tables and the new ticket columns.
        id: '7.11-itsm',
        describe: 'ITSM support model: support partners, ticket support vendor / legacy number / escalation level, escalation matrix, cloud categories',
        async up(client) {
            const S = ident(activeSchema());
            const seed = require('../lib/itsmSeed');
            const m = { choiceIds: [], ruleIds: [], templateAdded: false, sourcesAdded: [], settingsAdded: [] };
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.support_partners (
                id serial PRIMARY KEY,
                kind text NOT NULL CHECK (kind IN ('CLIENT', 'ITSM_VENDOR', 'HYPERSCALER')),
                name text NOT NULL,
                "shortName" text,
                active boolean NOT NULL DEFAULT true,
                "contactName" text, "contactEmail" text, "contactPhone" text,
                "contractRef" text, "contractStart" date, "contractEnd" date,
                "slaTargetPct" numeric(5,2) CHECK ("slaTargetPct" IS NULL OR "slaTargetPct" BETWEEN 0 AND 100),
                notes text,
                position int NOT NULL DEFAULT 0,
                "seedKey" text,
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE UNIQUE INDEX IF NOT EXISTS support_partners_name_uq ON ${S}.support_partners (kind, lower(name))`);
            for (const [kind, list] of [['CLIENT', seed.CLIENTS], ['ITSM_VENDOR', seed.ITSM_VENDORS], ['HYPERSCALER', seed.HYPERSCALERS]]) {
                for (const [i, [name, shortName]] of list.entries()) {
                    await q(client, `INSERT INTO ${S}.support_partners (kind, name, "shortName", position, "seedKey") VALUES ($1, $2, $3, $4, '7.11')
                                     ON CONFLICT (kind, lower(name)) DO NOTHING`, [kind, name, shortName, i + 1]);
                }
            }
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.escalation_contacts (
                id serial PRIMARY KEY,
                level int NOT NULL CHECK (level BETWEEN 1 AND 6),
                party text NOT NULL DEFAULT 'VENDOR' CHECK (party IN ('VENDOR', 'CLIENT')),
                "workspaceId" int REFERENCES ${S}.workspaces(id) ON DELETE CASCADE,
                name text NOT NULL,
                designation text,
                email text NOT NULL,
                phone text,
                "afterHours" numeric(6,2) NOT NULL DEFAULT 0 CHECK ("afterHours" >= 0),
                priorities int[] NOT NULL DEFAULT '{}',
                active boolean NOT NULL DEFAULT true,
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.ticket_escalations (
                id bigserial PRIMARY KEY,
                "ticketId" int NOT NULL REFERENCES ${S}.tickets(id) ON DELETE CASCADE,
                level int NOT NULL,
                manual boolean NOT NULL DEFAULT false,
                reason text,
                notified text[] NOT NULL DEFAULT '{}',
                "byAgentId" int REFERENCES ${S}.agents(id) ON DELETE SET NULL,
                "createdAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE INDEX IF NOT EXISTS ticket_escalations_ticket_idx ON ${S}.ticket_escalations ("ticketId", level)`);
            await q(client, `ALTER TABLE ${S}.tickets
                ADD COLUMN IF NOT EXISTS "supportPartnerId" int REFERENCES ${S}.support_partners(id) ON DELETE SET NULL,
                ADD COLUMN IF NOT EXISTS "legacyRef" text,
                ADD COLUMN IF NOT EXISTS "escalationLevel" int NOT NULL DEFAULT 0,
                ADD COLUMN IF NOT EXISTS "escalationLevelAt" timestamptz`);
            await q(client, `CREATE INDEX IF NOT EXISTS tickets_support_partner_idx ON ${S}.tickets ("supportPartnerId")`);
            await q(client, `CREATE INDEX IF NOT EXISTS tickets_legacy_ref_idx ON ${S}.tickets (lower("legacyRef")) WHERE "legacyRef" IS NOT NULL`);

            // Today's choices: Emami (client), Allied Digital (vendor of Infra & IT and Digital Apps), Azure.
            const idOf = async (kind, name) => (await q(client, `SELECT id FROM ${S}.support_partners WHERE kind = $1 AND lower(name) = lower($2)`, [kind, name])).rows[0]?.id ?? null;
            const vendorId = await idOf('ITSM_VENDOR', seed.ITSM_VENDORS[0][0]);
            const settings = [
                ['itsm.clientId', await idOf('CLIENT', seed.CLIENTS[0][0])],
                ['itsm.vendorId', vendorId],
                ['itsm.hyperscalerId', await idOf('HYPERSCALER', seed.HYPERSCALERS[0][0])],
                ['itsm.vendorDesks', seed.VENDOR_DESKS],
                ['itsm.autoEscalate', true],
            ];
            for (const [key, value] of settings) {
                const r = await q(client, `INSERT INTO ${S}.settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING RETURNING key`, [key, JSON.stringify(value)]);
                m.settingsAdded.push(...r.rows.map((x) => x.key));
            }
            // Tickets of the vendor's desks are the vendor's (history included), so its scorecard starts complete.
            if (vendorId) {
                await q(client, `UPDATE ${S}.tickets t SET "supportPartnerId" = $1 FROM ${S}.workspaces w
                                 WHERE w.id = t."workspaceId" AND w.key = ANY($2::text[]) AND t."supportPartnerId" IS NULL`, [vendorId, seed.VENDOR_DESKS]);
            }

            // Email for an escalation level.
            const tpl = seed.ESCALATION_TEMPLATE;
            const tr = await q(client, `INSERT INTO ${S}.email_templates (key, audience, subject, body) VALUES ($1, $2, $3, $4) ON CONFLICT (key) DO NOTHING RETURNING key`,
                [tpl.key, tpl.audience, tpl.subject, tpl.body]);
            m.templateAdded = tr.rows.length > 0;

            // Infra & IT: categories for the other hyperscalers, routed like AWS / Azure.
            const ws = (await q(client, `SELECT id FROM ${S}.workspaces WHERE key = 'INFRA_IT'`)).rows[0]?.id;
            const field = (await q(client, `SELECT id FROM ${S}.field_definitions WHERE key = 'category'`)).rows[0]?.id;
            if (ws && field && Number((await q(client, `SELECT count(*) AS n FROM ${S}.field_choices WHERE "fieldId" = $1 AND "workspaceId" = $2`, [field, ws])).rows[0].n) > 0) {
                let pos = Number((await q(client, `SELECT COALESCE(max(position), 0) AS p FROM ${S}.field_choices WHERE "fieldId" = $1 AND "parentId" IS NULL AND "workspaceId" = $2`, [field, ws])).rows[0].p);
                const cloudGroup = (await q(client, `SELECT id FROM ${S}.groups WHERE name = 'Cloud Ops (AWS / Azure)'`)).rows[0]?.id;
                for (const cat of seed.EXTRA_CLOUD_CATEGORIES) {
                    const exists = await q(client, `SELECT 1 FROM ${S}.field_choices WHERE "fieldId" = $1 AND "parentId" IS NULL AND "workspaceId" = $2 AND lower(value) = lower($3)`, [field, ws, cat]);
                    if (exists.rows.length) continue;
                    const pid = (await q(client, `INSERT INTO ${S}.field_choices ("fieldId", "parentId", value, position, "workspaceId", meta) VALUES ($1, NULL, $2, $3, $4, '{}') RETURNING id`, [field, cat, ++pos, ws])).rows[0].id;
                    m.choiceIds.push(pid);
                    for (const [j, sub] of seed.CLOUD_SUBS.entries()) {
                        const c = await q(client, `INSERT INTO ${S}.field_choices ("fieldId", "parentId", value, position, "workspaceId", meta) VALUES ($1, $2, $3, $4, $5, '{}') RETURNING id`, [field, pid, sub, j + 1, ws]);
                        m.choiceIds.push(c.rows[0].id);
                    }
                    if (cloudGroup) {
                        const r = await q(client, `INSERT INTO ${S}.automation_rules (name, trigger, active, position, conditions, actions, "workspaceId") VALUES ($1, 'ON_CREATE', true, $2, $3, $4, $5)
                                                  ON CONFLICT (name) DO NOTHING RETURNING id`,
                        [`Infra: ${cat} to Cloud Ops (AWS / Azure)`, 150 + m.ruleIds.length, JSON.stringify({ all: [{ field: 'groupId', op: 'is_empty' }, { field: 'category', op: 'eq', value: cat }] }),
                            JSON.stringify([{ type: 'setGroup', value: cloudGroup }]), ws]);
                        m.ruleIds.push(...r.rows.map((x) => x.id));
                    }
                }
            }
            // Ticket source for tickets moved from another tool.
            const cur = (await q(client, `SELECT value FROM ${S}.settings WHERE key = 'sources.extra'`)).rows[0]?.value;
            const list = Array.isArray(cur) ? cur : [];
            m.sourcesAdded = ['Migration import'].filter((x) => !list.some((y) => String(y).toLowerCase() === x.toLowerCase()));
            await q(client, `INSERT INTO ${S}.settings (key, value) VALUES ('sources.extra', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify([...list, ...m.sourcesAdded])]);
            await q(client, `INSERT INTO ${S}.settings (key, value) VALUES ('seed.7.11', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify(m)]);
            return `Support model ready: ${seed.ITSM_VENDORS.length} vendors, ${seed.HYPERSCALERS.length} hyperscalers; ${m.choiceIds.length} cloud choices, ${m.ruleIds.length} routing rules`;
        },
        async down(client) {
            const S = ident(activeSchema());
            const m = (await q(client, `SELECT value FROM ${S}.settings WHERE key = 'seed.7.11'`)).rows[0]?.value || {};
            const ids = (k) => m[k] || [];
            await q(client, `DELETE FROM ${S}.automation_rules WHERE id = ANY($1::int[])`, [ids('ruleIds')]);
            await q(client, `DELETE FROM ${S}.field_choices WHERE id = ANY($1::int[]) AND "parentId" IS NOT NULL`, [ids('choiceIds')]);
            await q(client, `DELETE FROM ${S}.field_choices WHERE id = ANY($1::int[])`, [ids('choiceIds')]);
            if (m.templateAdded) await q(client, `DELETE FROM ${S}.email_templates WHERE key = 'agent.escalation_level'`);
            const cur = (await q(client, `SELECT value FROM ${S}.settings WHERE key = 'sources.extra'`)).rows[0]?.value;
            if (Array.isArray(cur)) await q(client, `UPDATE ${S}.settings SET value = $1 WHERE key = 'sources.extra'`, [JSON.stringify(cur.filter((x) => !ids('sourcesAdded').includes(x)))]);
            await q(client, `DELETE FROM ${S}.settings WHERE key = ANY($1::text[])`, [ids('settingsAdded')]);
            await q(client, `ALTER TABLE ${S}.tickets DROP COLUMN IF EXISTS "supportPartnerId", DROP COLUMN IF EXISTS "legacyRef",
                             DROP COLUMN IF EXISTS "escalationLevel", DROP COLUMN IF EXISTS "escalationLevelAt"`);
            for (const t of ['ticket_escalations', 'escalation_contacts', 'support_partners']) await q(client, `DROP TABLE IF EXISTS ${S}.${t}`);
            await q(client, `DELETE FROM ${S}.settings WHERE key = 'seed.7.11'`);
            return 'Support model removed';
        },
    },
    {
        // Configuration management / CMDB (2026-11-27): configuration items with identity, class, lifecycle status,
        // owner / user, site, support vendor and hosting; relationships between CIs; a history of every change (status
        // accounting and audit); the CIs a ticket affects. Starts filled from the ASSET and SERVER masters and one
        // "Application / Service" CI per active application (copies - the masters stay as they are).
        // Down drops the four new tables (the copies go with them).
        id: '7.12-cmdb',
        describe: 'CMDB: configuration items, relationships, history, ticket links; seeded from the asset / server masters and applications',
        async up(client) {
            const S = ident(activeSchema());
            const { classFromTag } = require('../lib/cmdbSeed');
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.config_items (
                id serial PRIMARY KEY,
                code text NOT NULL,
                name text NOT NULL,
                "ciClass" text NOT NULL DEFAULT 'Other',
                status text NOT NULL DEFAULT 'In use',
                criticality text NOT NULL DEFAULT 'Medium',
                environment text,
                "siteLocation" text,
                department text,
                "assignedName" text,
                "assignedEmail" text,
                "ownerGroupId" int REFERENCES ${S}.groups(id) ON DELETE SET NULL,
                "supportPartnerId" int REFERENCES ${S}.support_partners(id) ON DELETE SET NULL,
                "hostingPartnerId" int REFERENCES ${S}.support_partners(id) ON DELETE SET NULL,
                "applicationId" int REFERENCES ${S}.applications(id) ON DELETE SET NULL,
                manufacturer text, model text, "serialNo" text, "ipAddress" text, version text,
                "purchaseDate" date, "warrantyEnd" date,
                notes text,
                "lastVerifiedAt" timestamptz, "lastVerifiedBy" text,
                "seedKey" text,
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE UNIQUE INDEX IF NOT EXISTS config_items_code_uq ON ${S}.config_items (lower(code))`);
            await q(client, `CREATE INDEX IF NOT EXISTS config_items_class_idx ON ${S}.config_items ("ciClass", status)`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.ci_relations (
                id serial PRIMARY KEY,
                "fromId" int NOT NULL REFERENCES ${S}.config_items(id) ON DELETE CASCADE,
                "toId" int NOT NULL REFERENCES ${S}.config_items(id) ON DELETE CASCADE,
                kind text NOT NULL,
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                UNIQUE ("fromId", "toId", kind), CHECK ("fromId" <> "toId"))`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.ci_history (
                id bigserial PRIMARY KEY,
                "ciId" int NOT NULL REFERENCES ${S}.config_items(id) ON DELETE CASCADE,
                action text NOT NULL,
                details jsonb NOT NULL DEFAULT '{}',
                "byAgentId" int REFERENCES ${S}.agents(id) ON DELETE SET NULL,
                "createdAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE INDEX IF NOT EXISTS ci_history_ci_idx ON ${S}.ci_history ("ciId", id DESC)`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.ticket_cis (
                "ticketId" int NOT NULL REFERENCES ${S}.tickets(id) ON DELETE CASCADE,
                "ciId" int NOT NULL REFERENCES ${S}.config_items(id) ON DELETE CASCADE,
                "addedBy" int REFERENCES ${S}.agents(id) ON DELETE SET NULL,
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                PRIMARY KEY ("ticketId", "ciId"))`);
            await q(client, `CREATE INDEX IF NOT EXISTS ticket_cis_ci_idx ON ${S}.ticket_cis ("ciId")`);
            // Start from what Samadhan already knows (copies; the masters are untouched).
            let n = 0;
            const hasMasters = (await q(client, 'SELECT to_regclass($1) AS t', [`${activeSchema()}.ref_masters`])).rows[0].t;
            if (hasMasters) {
                const rows = (await q(client, `SELECT kind, code, description, "parentCode" FROM ${S}.ref_masters WHERE kind IN ('ASSET', 'SERVER') AND active`)).rows;
                for (const r of rows) {
                    const cls = r.kind === 'SERVER' ? 'Server (physical)' : classFromTag(r.code);
                    const x = await q(client, `INSERT INTO ${S}.config_items (code, name, "ciClass", "siteLocation", "seedKey") VALUES ($1, $2, $3, $4, '7.12')
                                               ON CONFLICT (lower(code)) DO NOTHING RETURNING id`, [r.code, (r.description || r.code).slice(0, 300), cls, r.parentCode]);
                    n += x.rowCount;
                }
            }
            const apps = (await q(client, `SELECT id, code, name, criticality FROM ${S}.applications WHERE active`)).rows;
            for (const a of apps) {
                const crit = ['Low', 'Medium', 'High', 'Critical'].find((c) => c.toLowerCase() === String(a.criticality || '').toLowerCase()) || 'Medium';
                const x = await q(client, `INSERT INTO ${S}.config_items (code, name, "ciClass", criticality, "applicationId", "seedKey") VALUES ($1, $2, 'Application / Service', $3, $4, '7.12')
                                           ON CONFLICT (lower(code)) DO NOTHING RETURNING id`, [`APP-${a.code}`, a.name, crit, a.id]);
                n += x.rowCount;
            }
            return `CMDB ready: ${n} configuration items from the masters and applications`;
        },
        async down(client) {
            const S = ident(activeSchema());
            for (const t of ['ticket_cis', 'ci_history', 'ci_relations', 'config_items']) await q(client, `DROP TABLE IF EXISTS ${S}.${t}`);
            return 'CMDB removed';
        },
    },
    {
        // Emami One (2026-11-30): the Salescode.AI apps are renamed Emami One (same codes, so references keep working;
        // only names still equal to the seeded ones change), their vendor becomes Emami One and they get Emami One
        // search keywords; three new Secondary Sales apps (Merchandising, Rural, D2R); the desk description, the
        // external-system value and the two interface masters drop the old name. Every changed row is recorded in
        // settings 'seed.7.13'; down puts each one back. A new app that tickets already use is switched off instead.
        id: '7.13-emami-one',
        describe: 'Emami One: Salescode.AI apps renamed (DMS, Market B2B, Supervisor, SFA, B2C); new Merchandising, Rural, D2R apps; SalesCode dropdown values renamed',
        async up(client) {
            const S = ident(activeSchema());
            const { EMAMI_ONE_APPS, EMAMI_ONE_DESC, EMAMI_ONE_RENAMES, SEC_SALES_DESC } = require('../lib/workspaceSeed');
            const ws = (await q(client, `SELECT id FROM ${S}.workspaces WHERE key = 'SEC_SALES'`)).rows[0]?.id;
            if (!ws) return 'No Secondary Sales desk - nothing to change';
            const m = { renamed: [], appIds: [], ciIds: [], desc: false, refs: 0, masters: [] };
            const hasVendor = (await q(client, `SELECT 1 FROM information_schema.columns WHERE table_schema = $1 AND table_name = 'applications' AND column_name = 'vendor'`, [activeSchema()])).rows.length > 0;
            for (const [code, seeded, name, aliases] of EMAMI_ONE_RENAMES) {
                const cur = (await q(client, `SELECT id, name, aliases${hasVendor ? ', vendor' : ''} FROM ${S}.applications WHERE code = $1`, [code])).rows[0];
                if (!cur || cur.name !== seeded) continue;
                const add = aliases.filter((a) => !(cur.aliases || []).includes(a));
                await q(client, `UPDATE ${S}.applications SET name = $2, aliases = aliases || $3::text[]${hasVendor ? ", vendor = CASE WHEN vendor = 'Salescode.AI' THEN 'Emami One' ELSE vendor END" : ''} WHERE id = $1`, [cur.id, name, add]);
                m.renamed.push({ id: cur.id, name: seeded, vendor: cur.vendor ?? null, added: add });
            }
            let pos = Number((await q(client, `SELECT COALESCE(max(position), 0) AS p FROM ${S}.applications`)).rows[0].p);
            for (const [code, name, aliases] of EMAMI_ONE_APPS) {
                const r = await q(client, `INSERT INTO ${S}.applications (code, name, "workspaceId", aliases, active, position, "seedKey"${hasVendor ? ', vendor' : ''})
                                           VALUES ($1, $2, $3, $4, true, $5, $6${hasVendor ? ", 'Emami One'" : ''}) ON CONFLICT (code) DO NOTHING RETURNING id`, [code, name, ws, aliases, ++pos, `7.13:${code}`]);
                m.appIds.push(...r.rows.map((x) => x.id));
            }
            const d = await q(client, `UPDATE ${S}.workspaces SET description = $2 WHERE id = $1 AND description = $3 RETURNING id`, [ws, EMAMI_ONE_DESC, SEC_SALES_DESC]);
            m.desc = d.rows.length > 0;
            const has = async (t) => (await q(client, 'SELECT to_regclass($1) AS t', [`${activeSchema()}.${t}`])).rows[0].t;
            if (await has('ticket_external_refs')) {
                m.refs = (await q(client, `UPDATE ${S}.ticket_external_refs SET system = 'App Vendor (Emami One, Arteria etc.)' WHERE system = 'App Vendor (Salescode.AI, Arteria etc.)'`)).rowCount;
            }
            if (await has('ref_masters')) {
                for (const [code, from, to] of [['SC-SFA', 'Salescode.AI SFA order inbound', 'Emami One SFA order inbound'], ['SC-DMS', 'Salescode.AI DMS sync', 'Emami One DMS sync']]) {
                    const r = await q(client, `UPDATE ${S}.ref_masters SET description = $3 WHERE kind = 'INTERFACE' AND code = $1 AND description = $2 RETURNING id`, [code, from, to]);
                    if (r.rows.length) m.masters.push([code, from]);
                }
            }
            if (await has('config_items')) {
                for (const id of m.appIds) {
                    const r = await q(client, `INSERT INTO ${S}.config_items (code, name, "ciClass", "applicationId", "seedKey")
                                               SELECT 'APP-' || code, name, 'Application / Service', id, '7.13' FROM ${S}.applications WHERE id = $1
                                               ON CONFLICT (lower(code)) DO NOTHING RETURNING id`, [id]);
                    m.ciIds.push(...r.rows.map((x) => x.id));
                }
                // The CMDB service CIs of the renamed apps follow the new names.
                for (const r of m.renamed) await q(client, `UPDATE ${S}.config_items c SET name = a.name FROM ${S}.applications a WHERE a.id = $1 AND c."applicationId" = a.id AND c."ciClass" = 'Application / Service' AND c.name = $2`, [r.id, r.name]);
            }
            // SalesCode dropdown values -> Emami One, everywhere they are stored (choices, tickets, severity rules, and the
            // rules / views / variants that name them), so reports and history stay in one value.
            const { emamiOneValue } = require('../lib/workspaceSeed');
            const found = new Set();
            const collect = async (sql) => { for (const r of (await q(client, sql)).rows) if (r.v) found.add(r.v); };
            await collect(`SELECT DISTINCT value AS v FROM ${S}.field_choices WHERE value ~* '^sales ?code'`);
            for (const col of ['type', 'category', 'function', 'l2Agent']) await collect(`SELECT DISTINCT "${col}" AS v FROM ${S}.tickets WHERE "${col}" ~* '^sales ?code'`);
            await collect(`SELECT DISTINCT category AS v FROM ${S}.severity_rules WHERE category ~* '^sales ?code'`);
            m.values = [...found].map((v) => [v, emamiOneValue(v)]).filter(([, to]) => to);
            const jsonCols = [['saved_views', 'query'], ['variants', 'config'], ['automation_rules', 'conditions'], ['automation_rules', 'actions'], ['scenarios', 'actions']];
            for (const [from, to] of m.values) {
                await q(client, `UPDATE ${S}.field_choices c SET value = $2 WHERE value = $1
                                 AND NOT EXISTS (SELECT 1 FROM ${S}.field_choices x WHERE x."fieldId" = c."fieldId" AND x."parentId" IS NOT DISTINCT FROM c."parentId" AND x.value = $2)`, [from, to]);
                for (const col of ['type', 'category', 'function', 'l2Agent']) await q(client, `UPDATE ${S}.tickets SET "${col}" = $2 WHERE "${col}" = $1`, [from, to]);
                await q(client, `UPDATE ${S}.severity_rules r SET category = $2 WHERE category = $1 AND NOT EXISTS (SELECT 1 FROM ${S}.severity_rules x WHERE x.category = $2 AND x."function" = r."function")`, [from, to]);
                await q(client, `UPDATE ${S}.severity_rules r SET "function" = $2 WHERE "function" = $1 AND NOT EXISTS (SELECT 1 FROM ${S}.severity_rules x WHERE x."function" = $2 AND x.category = r.category)`, [from, to]);
                for (const [t, c] of jsonCols) {
                    await q(client, `UPDATE ${S}.${t} SET "${c}" = replace("${c}"::text, $1, $2)::jsonb WHERE "${c}"::text LIKE '%' || $1 || '%'`, [JSON.stringify(from), JSON.stringify(to)]);
                }
            }
            await q(client, `INSERT INTO ${S}.settings (key, value) VALUES ('seed.7.13', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify(m)]);
            return `Emami One: ${m.renamed.length} apps renamed, ${m.appIds.length} added, ${m.values.length} SalesCode values renamed`;
        },
        async down(client) {
            const S = ident(activeSchema());
            const { EMAMI_ONE_DESC, SEC_SALES_DESC } = require('../lib/workspaceSeed');
            const m = (await q(client, `SELECT value FROM ${S}.settings WHERE key = 'seed.7.13'`)).rows[0]?.value || {};
            const has = async (t) => (await q(client, 'SELECT to_regclass($1) AS t', [`${activeSchema()}.${t}`])).rows[0].t;
            const hasVendor = (await q(client, `SELECT 1 FROM information_schema.columns WHERE table_schema = $1 AND table_name = 'applications' AND column_name = 'vendor'`, [activeSchema()])).rows.length > 0;
            for (const [from, to] of m.values || []) {
                await q(client, `UPDATE ${S}.field_choices SET value = $1 WHERE value = $2`, [from, to]);
                for (const col of ['type', 'category', 'function', 'l2Agent']) await q(client, `UPDATE ${S}.tickets SET "${col}" = $1 WHERE "${col}" = $2`, [from, to]);
                await q(client, `UPDATE ${S}.severity_rules SET category = $1 WHERE category = $2`, [from, to]);
                await q(client, `UPDATE ${S}.severity_rules SET "function" = $1 WHERE "function" = $2`, [from, to]);
                for (const [t, c] of [['saved_views', 'query'], ['variants', 'config'], ['automation_rules', 'conditions'], ['automation_rules', 'actions'], ['scenarios', 'actions']]) {
                    await q(client, `UPDATE ${S}.${t} SET "${c}" = replace("${c}"::text, $2, $1)::jsonb WHERE "${c}"::text LIKE '%' || $2 || '%'`, [JSON.stringify(from), JSON.stringify(to)]);
                }
            }
            for (const r of m.renamed || []) {
                if (await has('config_items')) await q(client, `UPDATE ${S}.config_items c SET name = $2 FROM ${S}.applications a WHERE a.id = $1 AND c."applicationId" = a.id AND c."ciClass" = 'Application / Service' AND c.name = a.name`, [r.id, r.name]);
                await q(client, `UPDATE ${S}.applications SET name = $2, aliases = ARRAY(SELECT x FROM unnest(aliases) x WHERE NOT (x = ANY($3::text[])))${hasVendor ? ', vendor = $4' : ''} WHERE id = $1`,
                    hasVendor ? [r.id, r.name, r.added || [], r.vendor] : [r.id, r.name, r.added || []]);
            }
            if (await has('config_items')) await q(client, `DELETE FROM ${S}.config_items WHERE id = ANY($1::int[])`, [m.ciIds || []]);
            const ids = m.appIds || [];
            await q(client, `UPDATE ${S}.applications SET active = false WHERE id = ANY($1::int[]) AND EXISTS (SELECT 1 FROM ${S}.tickets t WHERE t."applicationId" = applications.id)`, [ids]);
            await q(client, `DELETE FROM ${S}.applications a WHERE a.id = ANY($1::int[]) AND NOT EXISTS (SELECT 1 FROM ${S}.tickets t WHERE t."applicationId" = a.id)`, [ids]);
            if (m.desc) await q(client, `UPDATE ${S}.workspaces SET description = $1 WHERE key = 'SEC_SALES' AND description = $2`, [SEC_SALES_DESC, EMAMI_ONE_DESC]);
            if (m.refs && await has('ticket_external_refs')) await q(client, `UPDATE ${S}.ticket_external_refs SET system = 'App Vendor (Salescode.AI, Arteria etc.)' WHERE system = 'App Vendor (Emami One, Arteria etc.)'`);
            if (await has('ref_masters')) for (const [code, from] of m.masters || []) await q(client, `UPDATE ${S}.ref_masters SET description = $2 WHERE kind = 'INTERFACE' AND code = $1`, [code, from]);
            await q(client, `DELETE FROM ${S}.settings WHERE key = 'seed.7.13'`);
            return 'Emami One changes put back';
        },
    },
    {
        // Database load for 1000+ signed-in users (2026-11-30). Nothing about the data changes:
        //  - tickets_gen: a sequence advanced by a statement trigger on every change to the tables the dashboards and
        //    view counts read (tickets, statuses, activities, CSAT, watchers, group members, groups, desks, apps).
        //    lib/sharedCache.js keeps those results in memory per data scope until the number moves, so many people
        //    viewing the same numbers cost one database run. nextval() takes no row lock and is not rolled back.
        //  - indexes for the time-window reads (resolved / first response today, last 3 days of activity, the
        //    30-day bell purge, CSAT by date) that otherwise scan whole tables;
        //  - autovacuum earlier on the tables updated all day (tickets, notifications, agents, ticket presence), so
        //    dead rows are reclaimed before the tables and indexes grow (storage and cache cost).
        id: '7.14-perf',
        describe: 'Performance: ticket change counter for the shared read cache, time-window indexes, earlier autovacuum on busy tables',
        async up(client) {
            const S = ident(activeSchema());
            const has = async (t) => (await q(client, 'SELECT to_regclass($1) AS t', [`${activeSchema()}.${t}`])).rows[0].t;
            await q(client, `CREATE SEQUENCE IF NOT EXISTS ${S}.tickets_gen`);
            await q(client, `CREATE OR REPLACE FUNCTION ${S}.bump_tickets_gen() RETURNS trigger LANGUAGE plpgsql AS $f$
                             BEGIN PERFORM nextval('${S}.tickets_gen'); RETURN NULL; END $f$`);
            let triggers = 0;
            for (const t of PERF_GEN_TABLES) {
                if (!(await has(t))) continue;
                await q(client, `DROP TRIGGER IF EXISTS samadhan_gen_bump ON ${S}.${t}`);
                await q(client, `CREATE TRIGGER samadhan_gen_bump AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON ${S}.${t}
                                 FOR EACH STATEMENT EXECUTE FUNCTION ${S}.bump_tickets_gen()`);
                triggers++;
            }
            for (const [name, table, def] of PERF_INDEXES) {
                if (await has(table)) await q(client, `CREATE INDEX IF NOT EXISTS ${name} ON ${S}.${table} ${def}`);
            }
            for (const [table, opts] of PERF_VACUUM) {
                if (await has(table)) await q(client, `ALTER TABLE ${S}.${table} SET (${Object.entries(opts).map(([k, v]) => `${k} = ${v}`).join(', ')})`);
            }
            return `Performance: change counter on ${triggers} tables, ${PERF_INDEXES.length} indexes, autovacuum tuned on ${PERF_VACUUM.length} tables`;
        },
        async down(client) {
            const S = ident(activeSchema());
            const has = async (t) => (await q(client, 'SELECT to_regclass($1) AS t', [`${activeSchema()}.${t}`])).rows[0].t;
            for (const t of PERF_GEN_TABLES) if (await has(t)) await q(client, `DROP TRIGGER IF EXISTS samadhan_gen_bump ON ${S}.${t}`);
            await q(client, `DROP FUNCTION IF EXISTS ${S}.bump_tickets_gen()`);
            await q(client, `DROP SEQUENCE IF EXISTS ${S}.tickets_gen`);
            for (const [name] of PERF_INDEXES) await q(client, `DROP INDEX IF EXISTS ${S}.${name}`);
            for (const [table, opts] of PERF_VACUUM) {
                if (await has(table)) await q(client, `ALTER TABLE ${S}.${table} RESET (${Object.keys(opts).join(', ')})`);
            }
            return 'Performance counter, indexes and autovacuum settings removed';
        },
    },
    {
        // The open working set (2026-12-01): what ServiceNow ("active"), Zendesk and Freshdesk (solved / unsolved) do so
        // queue screens stay fast with lakhs of tickets. tickets."isOpen" (status not resolved) and "isActive" (status
        // not closed) are kept by triggers - on a ticket's status change and when an Admin changes a status's flags -
        // and partial indexes cover only open tickets, so dashboards, counts, board, SLA and escalation read the open
        // tickets instead of the whole history. A covering index answers the whole-history counts (All, Resolved, Spam,
        // Trash) without reading ticket rows, and a second counter (tickets_hist_gen) moves only when those can change
        // (new / deleted tickets, status, spam, trash, scope columns), so they are not recounted on every edit.
        // lib/openSet.js adds the flags next to the existing status conditions; with this step rolled back the
        // queries are exactly the old ones. Columns, triggers, indexes and the counter are removed by down.
        id: '7.15-open-set',
        describe: 'Open working set: isOpen / isActive flags kept by triggers, partial indexes on open tickets, covering count index, history counter',
        async up(client) {
            const S = ident(activeSchema());
            const T = activeSchema();
            await q(client, `ALTER TABLE ${S}.tickets ADD COLUMN IF NOT EXISTS "isOpen" boolean NOT NULL DEFAULT true, ADD COLUMN IF NOT EXISTS "isActive" boolean NOT NULL DEFAULT true`);
            const r = await q(client, `UPDATE ${S}.tickets t SET "isOpen" = NOT s."isResolved", "isActive" = NOT s."isClosed" FROM ${S}.ticket_statuses s
                                       WHERE s.id = t."statusId" AND (t."isOpen" IS DISTINCT FROM NOT s."isResolved" OR t."isActive" IS DISTINCT FROM NOT s."isClosed")`);
            await q(client, `CREATE OR REPLACE FUNCTION ${S}.ticket_state_sync() RETURNS trigger LANGUAGE plpgsql AS $f$
                BEGIN
                    SELECT NOT s."isResolved", NOT s."isClosed" INTO NEW."isOpen", NEW."isActive" FROM ${S}.ticket_statuses s WHERE s.id = NEW."statusId";
                    NEW."isOpen" := COALESCE(NEW."isOpen", true); NEW."isActive" := COALESCE(NEW."isActive", true);
                    RETURN NEW;
                END $f$`);
            await q(client, `DROP TRIGGER IF EXISTS samadhan_state_sync ON ${S}.tickets`);
            await q(client, `CREATE TRIGGER samadhan_state_sync BEFORE INSERT OR UPDATE OF "statusId" ON ${S}.tickets FOR EACH ROW EXECUTE FUNCTION ${S}.ticket_state_sync()`);
            await q(client, `CREATE OR REPLACE FUNCTION ${S}.status_state_sync() RETURNS trigger LANGUAGE plpgsql AS $f$
                BEGIN
                    UPDATE ${S}.tickets SET "isOpen" = NOT NEW."isResolved", "isActive" = NOT NEW."isClosed" WHERE "statusId" = NEW.id;
                    RETURN NULL;
                END $f$`);
            await q(client, `DROP TRIGGER IF EXISTS samadhan_status_state_sync ON ${S}.ticket_statuses`);
            await q(client, `CREATE TRIGGER samadhan_status_state_sync AFTER UPDATE OF "isResolved", "isClosed" ON ${S}.ticket_statuses FOR EACH ROW
                             WHEN (OLD."isResolved" IS DISTINCT FROM NEW."isResolved" OR OLD."isClosed" IS DISTINCT FROM NEW."isClosed") EXECUTE FUNCTION ${S}.status_state_sync()`);
            for (const [name, def] of OPEN_SET_INDEXES) await q(client, `CREATE INDEX IF NOT EXISTS ${name} ON ${S}.tickets ${def}`);
            // History counter: moves only when whole-history counts (and data scopes) can change.
            await q(client, `CREATE SEQUENCE IF NOT EXISTS ${S}.tickets_hist_gen`);
            await q(client, `CREATE OR REPLACE FUNCTION ${S}.bump_tickets_hist_gen() RETURNS trigger LANGUAGE plpgsql AS $f$
                             BEGIN PERFORM nextval('${S}.tickets_hist_gen'); RETURN NULL; END $f$`);
            await q(client, `DROP TRIGGER IF EXISTS samadhan_hist_bump ON ${S}.tickets`);
            await q(client, `CREATE TRIGGER samadhan_hist_bump AFTER INSERT OR DELETE OR TRUNCATE ON ${S}.tickets FOR EACH STATEMENT EXECUTE FUNCTION ${S}.bump_tickets_hist_gen()`);
            await q(client, `DROP TRIGGER IF EXISTS samadhan_hist_bump_upd ON ${S}.tickets`);
            await q(client, `CREATE TRIGGER samadhan_hist_bump_upd AFTER UPDATE OF "statusId", spam, "deletedAt", "agentId", "groupId", "workspaceId", "applicationId", confidential
                             ON ${S}.tickets FOR EACH STATEMENT EXECUTE FUNCTION ${S}.bump_tickets_hist_gen()`);
            for (const t of HIST_GEN_TABLES) {
                if (!(await q(client, 'SELECT to_regclass($1) AS t', [`${T}.${t}`])).rows[0].t) continue;
                await q(client, `DROP TRIGGER IF EXISTS samadhan_hist_bump ON ${S}.${t}`);
                await q(client, `CREATE TRIGGER samadhan_hist_bump AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON ${S}.${t} FOR EACH STATEMENT EXECUTE FUNCTION ${S}.bump_tickets_hist_gen()`);
            }
            return `Open working set: ${r.rowCount} tickets flagged, ${OPEN_SET_INDEXES.length} indexes, history counter on ${HIST_GEN_TABLES.length + 1} tables`;
        },
        // The flags are filled in the same transaction that builds the indexes, so the build also had to index every
        // row's superseded version (on 3 lakh tickets: 35 MB instead of 2 MB per index). Once committed those versions
        // are gone: rebuild the indexes compactly without blocking anyone (REINDEX CONCURRENTLY, outside a transaction).
        async afterCommit(client) {
            const S = ident(activeSchema());
            for (const [name] of OPEN_SET_INDEXES) await q(client, `REINDEX INDEX CONCURRENTLY ${S}.${name}`);
        },
        async down(client) {
            const S = ident(activeSchema());
            const T = activeSchema();
            for (const t of HIST_GEN_TABLES) {
                if ((await q(client, 'SELECT to_regclass($1) AS t', [`${T}.${t}`])).rows[0].t) await q(client, `DROP TRIGGER IF EXISTS samadhan_hist_bump ON ${S}.${t}`);
            }
            await q(client, `DROP TRIGGER IF EXISTS samadhan_hist_bump ON ${S}.tickets`);
            await q(client, `DROP TRIGGER IF EXISTS samadhan_hist_bump_upd ON ${S}.tickets`);
            await q(client, `DROP FUNCTION IF EXISTS ${S}.bump_tickets_hist_gen()`);
            await q(client, `DROP SEQUENCE IF EXISTS ${S}.tickets_hist_gen`);
            for (const [name] of OPEN_SET_INDEXES) await q(client, `DROP INDEX IF EXISTS ${S}.${name}`);
            await q(client, `DROP TRIGGER IF EXISTS samadhan_status_state_sync ON ${S}.ticket_statuses`);
            await q(client, `DROP FUNCTION IF EXISTS ${S}.status_state_sync()`);
            await q(client, `DROP TRIGGER IF EXISTS samadhan_state_sync ON ${S}.tickets`);
            await q(client, `DROP FUNCTION IF EXISTS ${S}.ticket_state_sync()`);
            await q(client, `ALTER TABLE ${S}.tickets DROP COLUMN IF EXISTS "isOpen", DROP COLUMN IF EXISTS "isActive"`);
            return 'Open working set removed (queries fall back to the status join)';
        },
    },
    {
        // Centralised intake (2026-12-01): a third classification level (Category > Sub-category > Item, as in the
        // support vendor's tool and ServiceNow), where the category came from (a person or the intake classifier) and
        // how sure it was; fewer fields required to resolve on Secondary Sales (distributor / depot / ASM / coordinator
        // / L2 agent become optional - type, category and the RCA stay); and an acknowledgement that tells the
        // requester the type, category, priority, team and SLA times. Only values still equal to the seeded ones are
        // changed; settings 'seed.7.16' records them and down puts them back.
        id: '7.16-intake',
        describe: 'Intake: Item level, category source / confidence, fewer required fields on Secondary Sales, acknowledgement with priority and SLA',
        async up(client) {
            const S = ident(activeSchema());
            const m = { relaxed: [], template: false };
            await q(client, `ALTER TABLE ${S}.tickets ADD COLUMN IF NOT EXISTS item text, ADD COLUMN IF NOT EXISTS "categorySource" text, ADD COLUMN IF NOT EXISTS "categoryConfidence" numeric(4,2)`);
            await q(client, `CREATE INDEX IF NOT EXISTS tickets_category_path_idx ON ${S}.tickets ("workspaceId", category, "function", item)`);
            const r = await q(client, `UPDATE ${S}.field_definitions SET required = false WHERE key = ANY($1::text[]) AND required RETURNING key`, [INTAKE_OPTIONAL]);
            m.relaxed = r.rows.map((x) => x.key);
            const { ACK_OLD, ACK_NEW } = require('../lib/intakeSeed');
            const t = await q(client, `UPDATE ${S}.email_templates SET body = $2 WHERE key = 'requester.ticket_received' AND body = $1 RETURNING key`, [ACK_OLD, ACK_NEW]);
            m.template = t.rows.length > 0;
            for (const [key, value] of [['classification.autoThreshold', 0.6], ['classification.autoCategory', true]]) {
                await q(client, `INSERT INTO ${S}.settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING`, [key, JSON.stringify(value)]);
            }
            await q(client, `INSERT INTO ${S}.settings (key, value) VALUES ('seed.7.16', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify(m)]);
            return `Intake: Item level added, ${m.relaxed.length} Secondary Sales fields made optional, acknowledgement ${m.template ? 'updated' : 'kept (edited by an Admin)'}`;
        },
        async down(client) {
            const S = ident(activeSchema());
            const m = (await q(client, `SELECT value FROM ${S}.settings WHERE key = 'seed.7.16'`)).rows[0]?.value || {};
            if (m.relaxed?.length) await q(client, `UPDATE ${S}.field_definitions SET required = true WHERE key = ANY($1::text[])`, [m.relaxed]);
            if (m.template) {
                const { ACK_OLD, ACK_NEW } = require('../lib/intakeSeed');
                await q(client, `UPDATE ${S}.email_templates SET body = $1 WHERE key = 'requester.ticket_received' AND body = $2`, [ACK_OLD, ACK_NEW]);
            }
            await q(client, `DELETE FROM ${S}.settings WHERE key IN ('seed.7.16', 'classification.autoThreshold', 'classification.autoCategory')`);
            await q(client, `DROP INDEX IF EXISTS ${S}.tickets_category_path_idx`);
            await q(client, `ALTER TABLE ${S}.tickets DROP COLUMN IF EXISTS item, DROP COLUMN IF EXISTS "categorySource", DROP COLUMN IF EXISTS "categoryConfidence"`);
            return 'Intake changes put back';
        },
    },
    {
        // IT asset management (2026-12-06, approved by the user): custody of every asset. New columns on config_items
        // (employee code, company / subsidiary, handover date, cost, vendor, invoice / PO, condition, accessories, cost
        // centre) and asset_assignments - one row per handover (who, department, company, location, date, condition,
        // accessories, return date and condition, acknowledgement by the employee); at most one open row per asset.
        // Existing "User" values become an open handover row so the history starts complete. Setting assets.tagPrefix
        // (EML) is the prefix of generated asset tags (EML-LAP-00001). Down drops the table, the columns and the setting.
        id: '7.17-assets',
        describe: 'IT asset management: handover history, employee / company / cost / invoice fields, generated asset tags',
        async up(client) {
            const S = ident(activeSchema());
            await q(client, `ALTER TABLE ${S}.config_items
                ADD COLUMN IF NOT EXISTS "employeeCode" text, ADD COLUMN IF NOT EXISTS company text, ADD COLUMN IF NOT EXISTS "assignedAt" date,
                ADD COLUMN IF NOT EXISTS "costAmount" numeric(14,2), ADD COLUMN IF NOT EXISTS "vendorName" text, ADD COLUMN IF NOT EXISTS "invoiceNo" text,
                ADD COLUMN IF NOT EXISTS "poNumber" text, ADD COLUMN IF NOT EXISTS condition text, ADD COLUMN IF NOT EXISTS accessories text,
                ADD COLUMN IF NOT EXISTS "costCentre" text`);
            await q(client, `CREATE INDEX IF NOT EXISTS config_items_assignee_idx ON ${S}.config_items (lower("assignedEmail")) WHERE "assignedEmail" IS NOT NULL`);
            await q(client, `CREATE INDEX IF NOT EXISTS config_items_org_idx ON ${S}.config_items (company, department)`);
            await q(client, `CREATE INDEX IF NOT EXISTS config_items_serial_idx ON ${S}.config_items (lower("serialNo")) WHERE "serialNo" IS NOT NULL`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.asset_assignments (
                id serial PRIMARY KEY,
                "ciId" int NOT NULL REFERENCES ${S}.config_items(id) ON DELETE CASCADE,
                "employeeName" text NOT NULL,
                "employeeEmail" text,
                "employeeCode" text,
                department text,
                company text,
                location text,
                "assignedAt" date NOT NULL,
                "expectedReturn" date,
                "returnedAt" date,
                "conditionOut" text,
                "conditionIn" text,
                accessories text,
                notes text,
                "returnNotes" text,
                "issuedBy" int REFERENCES ${S}.agents(id) ON DELETE SET NULL,
                "receivedBy" int REFERENCES ${S}.agents(id) ON DELETE SET NULL,
                "acknowledgedAt" timestamptz,
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                CHECK ("returnedAt" IS NULL OR "returnedAt" >= "assignedAt"))`);
            await q(client, `CREATE INDEX IF NOT EXISTS asset_assignments_ci_idx ON ${S}.asset_assignments ("ciId", id DESC)`);
            await q(client, `CREATE INDEX IF NOT EXISTS asset_assignments_email_idx ON ${S}.asset_assignments (lower("employeeEmail"))`);
            await q(client, `CREATE INDEX IF NOT EXISTS asset_assignments_dates_idx ON ${S}.asset_assignments ("assignedAt", "returnedAt")`);
            await q(client, `CREATE UNIQUE INDEX IF NOT EXISTS asset_assignments_open_uq ON ${S}.asset_assignments ("ciId") WHERE "returnedAt" IS NULL`);
            // Existing users of assets become open handovers (date: purchase date, else when the item was recorded).
            const r = await q(client, `INSERT INTO ${S}.asset_assignments ("ciId", "employeeName", "employeeEmail", department, location, "assignedAt", notes)
                SELECT c.id, COALESCE(c."assignedName", c."assignedEmail"), c."assignedEmail", c.department, c."siteLocation", COALESCE(c."purchaseDate", c."createdAt"::date),
                       'Recorded from the existing user of the item (7.17)'
                FROM ${S}.config_items c
                WHERE COALESCE(c."assignedName", c."assignedEmail") IS NOT NULL AND c.status NOT IN ('Retired', 'Disposed')
                  AND NOT EXISTS (SELECT 1 FROM ${S}.asset_assignments a WHERE a."ciId" = c.id AND a."returnedAt" IS NULL)`);
            await q(client, `UPDATE ${S}.config_items c SET "assignedAt" = a."assignedAt" FROM ${S}.asset_assignments a WHERE a."ciId" = c.id AND a."returnedAt" IS NULL AND c."assignedAt" IS NULL`);
            await q(client, `INSERT INTO ${S}.settings (key, value) VALUES ('assets.tagPrefix', '"EML"') ON CONFLICT (key) DO NOTHING`);
            return `Asset management: handover history (${r.rowCount} current users recorded), asset fields, tag prefix EML`;
        },
        async down(client) {
            const S = ident(activeSchema());
            await q(client, `DROP TABLE IF EXISTS ${S}.asset_assignments`);
            await q(client, `DROP INDEX IF EXISTS ${S}.config_items_assignee_idx`);
            await q(client, `DROP INDEX IF EXISTS ${S}.config_items_org_idx`);
            await q(client, `DROP INDEX IF EXISTS ${S}.config_items_serial_idx`);
            await q(client, `ALTER TABLE ${S}.config_items DROP COLUMN IF EXISTS "employeeCode", DROP COLUMN IF EXISTS company, DROP COLUMN IF EXISTS "assignedAt",
                DROP COLUMN IF EXISTS "costAmount", DROP COLUMN IF EXISTS "vendorName", DROP COLUMN IF EXISTS "invoiceNo", DROP COLUMN IF EXISTS "poNumber",
                DROP COLUMN IF EXISTS condition, DROP COLUMN IF EXISTS accessories, DROP COLUMN IF EXISTS "costCentre"`);
            await q(client, `DELETE FROM ${S}.settings WHERE key = 'assets.tagPrefix'`);
            return 'Asset management removed (handover history, asset fields, tag prefix)';
        },
    },
    {
        // 2026-12-06: (1) ai_intake - Claude's second opinion on tickets the local intake classifier was not sure about
        // (lib/aiIntake.js): one row per ticket with the suggestion, whether it was applied, and the tokens used, so the
        // monthly AI cost can be shown and capped; text_hash lets identical reports (a mass outage) reuse one answer.
        // (2) portal_access - who may use the public portal when Admin sets portal.access = 'approved': an exact email
        // address or a whole email domain (partner company), optional expiry. Down drops both tables and the settings.
        id: '7.18-ai-portal',
        describe: 'AI second opinion log (cost tracking), public portal approved-access list, shared portal codes, idempotency keys, per-menu permission keys',
        async up(client) {
            const S = ident(activeSchema());
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.ai_intake (
                "ticketId" int PRIMARY KEY REFERENCES ${S}.tickets(id) ON DELETE CASCADE,
                "textHash" text NOT NULL,
                suggestion jsonb,
                applied boolean NOT NULL DEFAULT false,
                cached boolean NOT NULL DEFAULT false,
                model text,
                "inputTokens" int NOT NULL DEFAULT 0,
                "outputTokens" int NOT NULL DEFAULT 0,
                error text,
                "createdAt" timestamptz NOT NULL DEFAULT now())`);
            await q(client, `CREATE INDEX IF NOT EXISTS ai_intake_hash_idx ON ${S}.ai_intake ("textHash", "createdAt" DESC)`);
            await q(client, `CREATE INDEX IF NOT EXISTS ai_intake_created_idx ON ${S}.ai_intake ("createdAt")`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.portal_access (
                id serial PRIMARY KEY,
                kind text NOT NULL CHECK (kind IN ('email', 'domain')),
                value text NOT NULL,
                company text,
                note text,
                active boolean NOT NULL DEFAULT true,
                "validTo" date,
                "createdBy" text,
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                "updatedAt" timestamptz NOT NULL DEFAULT now(),
                CHECK (value = lower(value)))`);
            await q(client, `CREATE UNIQUE INDEX IF NOT EXISTS portal_access_value_uq ON ${S}.portal_access (kind, value)`);
            // (3) portal email codes in the database instead of process memory, so any backend copy behind the load
            // balancer can check a code another copy sent (lib/portalCode.js). Only a SHA-256 of email|code is kept.
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.portal_codes (
                email text PRIMARY KEY,
                hash bytea,
                expires timestamptz NOT NULL,
                tries int NOT NULL DEFAULT 0,
                sent timestamptz[] NOT NULL DEFAULT '{}')`);
            // (5) Idempotency keys (lib/idempotency.js): a repeated submit (double click, network retry) with the same
            // Idempotency-Key gets the first answer back instead of a second ticket / reply. Kept 24 h.
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.idempotency_keys (
                scope text NOT NULL,
                key text NOT NULL,
                status int NOT NULL DEFAULT 0,
                body jsonb,
                "createdAt" timestamptz NOT NULL DEFAULT now(),
                PRIMARY KEY (scope, key))`);
            await q(client, `CREATE INDEX IF NOT EXISTS idempotency_keys_created_idx ON ${S}.idempotency_keys ("createdAt")`);
            // (4) Every menu now has its own permission key. Profiles and personal overrides that had the key which used to
            // decide a menu get the new key too, so nobody gains or loses a menu by this step (e.g. Auditor keeps Assets).
            for (const [from, to] of SCREEN_KEY_SPLIT) {
                await q(client, `UPDATE ${S}.auth_profiles SET keys = array_append(keys, $2), "updatedAt" = now() WHERE $1 = ANY(keys) AND NOT ($2 = ANY(keys))`, [from, to]);
                await q(client, `INSERT INTO ${S}.auth_permission_overrides ("agentId", key, effect, "expiresAt", reason, "createdBy")
                    SELECT "agentId", $2, effect, "expiresAt", reason || ' (copied for the new menu key, 7.18)', "createdBy" FROM ${S}.auth_permission_overrides WHERE key = $1
                    ON CONFLICT ("agentId", key) DO NOTHING`, [from, to]);
            }
            return 'AI second opinion log, portal approved-access list, shared portal email codes, idempotency keys, one permission key per menu';
        },
        async down(client) {
            const S = ident(activeSchema());
            await q(client, `DROP TABLE IF EXISTS ${S}.ai_intake`);
            await q(client, `DROP TABLE IF EXISTS ${S}.portal_access`);
            await q(client, `DROP TABLE IF EXISTS ${S}.portal_codes`);
            await q(client, `DROP TABLE IF EXISTS ${S}.idempotency_keys`);
            for (const to of [...new Set(SCREEN_KEY_SPLIT.map(([, k]) => k))]) {
                await q(client, `UPDATE ${S}.auth_profiles SET keys = array_remove(keys, $1) WHERE $1 = ANY(keys)`, [to]);
                await q(client, `DELETE FROM ${S}.auth_permission_overrides WHERE key = $1`, [to]);
            }
            await q(client, `DELETE FROM ${S}.settings WHERE key IN ('classification.aiSecondOpinion', 'classification.aiDailyCap', 'portal.access')`);
            return 'AI second opinion log and portal access list removed';
        },
    },
    {
        // 2026-12-07: partners on the public portal list get a type (Distributor MR / Distributor / Vendor / Partner), a
        // person's name and mobile, and their distributor code - ~3,000 distributor MRs (not Emami employees, own Gmail /
        // Outlook addresses) are registered in bulk from Excel, and their portal tickets carry the registered distributor.
        // Down drops the columns (the list itself, from 7.18, stays).
        id: '7.19-portal-partners',
        describe: 'Public portal partner details: type, name, mobile, distributor code (bulk-registered distributor MRs)',
        async up(client) {
            const S = ident(activeSchema());
            await q(client, `ALTER TABLE ${S}.portal_access ADD COLUMN IF NOT EXISTS "partnerType" text, ADD COLUMN IF NOT EXISTS "personName" text,
                ADD COLUMN IF NOT EXISTS mobile text, ADD COLUMN IF NOT EXISTS "distributorCode" text, ADD COLUMN IF NOT EXISTS "updatedBy" text`);
            await q(client, `CREATE INDEX IF NOT EXISTS portal_access_type_idx ON ${S}.portal_access ("partnerType")`);
            await q(client, `CREATE INDEX IF NOT EXISTS portal_access_db_idx ON ${S}.portal_access (upper("distributorCode")) WHERE "distributorCode" IS NOT NULL`);
            const r = await q(client, `UPDATE ${S}.portal_access SET "partnerType" = 'Partner' WHERE "partnerType" IS NULL`);
            return `Portal partner details added (${r.rowCount} existing entries typed Partner)`;
        },
        async down(client) {
            const S = ident(activeSchema());
            await q(client, `DROP INDEX IF EXISTS ${S}.portal_access_type_idx`);
            await q(client, `DROP INDEX IF EXISTS ${S}.portal_access_db_idx`);
            await q(client, `ALTER TABLE ${S}.portal_access DROP COLUMN IF EXISTS "partnerType", DROP COLUMN IF EXISTS "personName", DROP COLUMN IF EXISTS mobile,
                DROP COLUMN IF EXISTS "distributorCode", DROP COLUMN IF EXISTS "updatedBy"`);
            return 'Portal partner details removed';
        },
    },
    {
        // 2026-12-09 database housekeeping (docs/v7/Samadhan-DB-Size-and-Performance-Plan.pdf): measured on dev, Samadhan
        // is 26 MB / 87 tables. (1) mr_mappings was created in Phase 1 and never used by any code: dropped when empty.
        // (2) Autovacuum / analyze sooner on the growing tables and on small, often-changed ones (dead rows piled up).
        // (3) Unused old tables: attachments (v1, replaced by ticket_attachments in 7.1) dropped when empty, as mr_mappings.
        // (4) lz4 compression for long text (mail bodies, history details, descriptions) - smaller and faster than the
        // default pglz; applies to values written from now on. (5) A statement trigger on the master tables the
        // backend caches (settings, desks, applications, priority matrix) sends NOTIFY samadhan_cache, so every backend
        // copy drops its cached copy at once (lib/cache.js). Down restores all of it.
        id: '7.20-housekeeping',
        describe: 'Housekeeping: unused mr_mappings / v1 attachments dropped, autovacuum tuning, lz4 text compression, cache change notifications',
        async up(client) {
            const S = ident(activeSchema());
            const has = async (t) => (await q(client, 'SELECT to_regclass($1) IS NOT NULL AS ok', [`${activeSchema()}.${t}`])).rows[0].ok;
            const notes = [];
            for (const t of ['mr_mappings', 'attachments']) {
                if (!(await has(t))) continue;
                const n = (await q(client, `SELECT count(*)::int AS n FROM ${S}.${ident(t)}`)).rows[0].n;
                if (n === 0) { await q(client, `DROP TABLE ${S}.${ident(t)}`); notes.push(`${t} dropped (unused)`); } else notes.push(`${t} kept (${n} rows)`);
            }
            for (const [t, opts] of HOUSEKEEPING_VACUUM) {
                if (await has(t)) await q(client, `ALTER TABLE ${S}.${ident(t)} SET (${opts})`);
            }
            notes.push('autovacuum tuned');
            const lz4 = (await q(client, `SELECT 'lz4' = ANY(enumvals) AS ok FROM pg_settings WHERE name = 'default_toast_compression'`)).rows[0]?.ok === true;
            if (lz4) {
                for (const [t, c] of HOUSEKEEPING_LZ4) {
                    const col = (await q(client, 'SELECT 1 FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 AND column_name = $3', [activeSchema(), t, c])).rows.length;
                    if (col) await q(client, `ALTER TABLE ${S}.${ident(t)} ALTER COLUMN ${ident(c)} SET COMPRESSION lz4`);
                }
                notes.push('lz4 on long text');
            } else notes.push('lz4 not available on this server (kept pglz)');
            await q(client, `CREATE OR REPLACE FUNCTION ${S}.cache_notify() RETURNS trigger LANGUAGE plpgsql AS $f$
                BEGIN PERFORM pg_notify('samadhan_cache', TG_TABLE_NAME); RETURN NULL; END $f$`);
            for (const t of HOUSEKEEPING_CACHED) {
                if (!(await has(t))) continue;
                await q(client, `DROP TRIGGER IF EXISTS ${ident(`${t}_cache_notify`)} ON ${S}.${ident(t)}`);
                await q(client, `CREATE TRIGGER ${ident(`${t}_cache_notify`)} AFTER INSERT OR UPDATE OR DELETE OR TRUNCATE ON ${S}.${ident(t)} FOR EACH STATEMENT EXECUTE FUNCTION ${S}.cache_notify()`);
            }
            notes.push('cache notifications on');
            return notes.join('; ');
        },
        async down(client) {
            const S = ident(activeSchema());
            const has = async (t) => (await q(client, 'SELECT to_regclass($1) IS NOT NULL AS ok', [`${activeSchema()}.${t}`])).rows[0].ok;
            for (const t of HOUSEKEEPING_CACHED) {
                if (await has(t)) await q(client, `DROP TRIGGER IF EXISTS ${ident(`${t}_cache_notify`)} ON ${S}.${ident(t)}`);
            }
            await q(client, `DROP FUNCTION IF EXISTS ${S}.cache_notify()`);
            for (const [t, c] of HOUSEKEEPING_LZ4) {
                const col = (await q(client, 'SELECT 1 FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 AND column_name = $3', [activeSchema(), t, c])).rows.length;
                if (col) await q(client, `ALTER TABLE ${S}.${ident(t)} ALTER COLUMN ${ident(c)} SET COMPRESSION DEFAULT`);
            }
            for (const [t, opts] of HOUSEKEEPING_VACUUM) {
                const keys = opts.split(',').map((x) => x.split('=')[0].trim()).join(', ');
                if (await has(t)) await q(client, `ALTER TABLE ${S}.${ident(t)} RESET (${keys})`);
            }
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.attachments (id serial PRIMARY KEY, "conversationId" integer NOT NULL REFERENCES ${S}.conversations(id) ON DELETE CASCADE, "fileName" text NOT NULL, "contentType" text NOT NULL, size integer NOT NULL, "storageKey" text NOT NULL)`);
            await q(client, `CREATE TABLE IF NOT EXISTS ${S}.mr_mappings ("mrUid" text PRIMARY KEY, "mrName" text, "distributorCode" text NOT NULL, "updatedAt" timestamptz NOT NULL DEFAULT now())`);
            return 'Housekeeping undone (mr_mappings / attachments back, default autovacuum / compression, no cache notifications)';
        },
    },
];

// 7.20: growing tables are vacuumed / analysed after 5 % (2 %) changes instead of 20 % (10 %); small tables that change
// all the time after 20 dead rows.
const GROWING = 'autovacuum_vacuum_scale_factor = 0.05, autovacuum_analyze_scale_factor = 0.02';
const CHURNY = 'autovacuum_vacuum_threshold = 20, autovacuum_vacuum_scale_factor = 0.05, autovacuum_analyze_threshold = 20';
const HOUSEKEEPING_VACUUM = [
    ...['tickets', 'activities', 'conversations', 'ticket_it_details', 'notifications'].map((t) => [t, GROWING]),
    ...['agents', 'settings', 'workspaces', 'ticket_approvals', 'problem_candidates', 'ticket_external_refs', 'ticket_program_details', 'ticket_presence', 'idempotency_keys', 'portal_codes'].map((t) => [t, CHURNY]),
];
const HOUSEKEEPING_LZ4 = [['conversations', 'bodyHtml'], ['conversations', 'bodyText'], ['activities', 'details'], ['tickets', 'description'], ['audit_events', 'details']];
const HOUSEKEEPING_CACHED = ['settings', 'workspaces', 'applications', 'priority_matrix'];


// 7.18: menus that had no key of their own, and the key that decided them before.
const SCREEN_KEY_SPLIT = [['screen.dashboard', 'screen.itsm'], ['screen.dashboard', 'screen.programme'], ['screen.tickets', 'screen.cmdb'], ['screen.reports', 'screen.registers']];

async function applied(client, schema) {
    await ensureTable(client, schema);
    const { rows } = await q(client, `SELECT id FROM ${ident(schema)}.schema_migrations`);
    return new Set(rows.map((r) => r.id));
}

/** Runs one step in a transaction. dir = 'up' | 'down'. */
async function run(id, dir) {
    const m = MIGRATIONS.find((x) => x.id === id);
    if (!m) throw new Error(`Unknown migration ${id}`);
    const client = await shared.pool.connect();
    try {
        await q(client, 'BEGIN');
        await q(client, "SET LOCAL lock_timeout = '5s'");
        const note = await m[dir](client);
        const schema = CONFIGURED;
        await ensureTable(client, schema);
        if (dir === 'up') {
            await q(client, `INSERT INTO ${ident(schema)}.schema_migrations (id, note) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET note = EXCLUDED.note, "appliedAt" = now()`, [id, note]);
            await q(client, `DELETE FROM ${ident(schema)}.schema_migrations_held WHERE id = $1`, [id]);
        } else {
            await q(client, `DELETE FROM ${ident(schema)}.schema_migrations WHERE id = $1`, [id]);
            await q(client, `INSERT INTO ${ident(schema)}.schema_migrations_held (id) VALUES ($1) ON CONFLICT DO NOTHING`, [id]);
        }
        await q(client, 'COMMIT');
        // Work that cannot run inside a transaction (e.g. REINDEX CONCURRENTLY), after the step is committed. A failure
        // here never undoes the step - it is only housekeeping - and is reported.
        if (dir === 'up' && m.afterCommit) await m.afterCommit(client).catch((err) => console.warn(`[samadhan] ${id} after commit: ${err.message}`));
        return note;
    } catch (err) {
        await q(client, 'ROLLBACK').catch(() => {});
        throw err;
    } finally {
        client.release();
    }
}

/** Start-up part (db/schema.js): applies every step that is not explicit and not applied yet, in order. */
async function startup() {
    const schema = activeSchema();
    const client = await shared.pool.connect();
    try {
        const done = await applied(client, schema);
        const held = new Set((await q(client, `SELECT id FROM ${ident(schema)}.schema_migrations_held`)).rows.map((r) => r.id));
        for (const m of MIGRATIONS) {
            if (!m.explicit && !done.has(m.id) && !held.has(m.id)) await run(m.id, 'up');
        }
    } finally {
        client.release();
    }
}

async function status() {
    const client = await shared.pool.connect();
    try {
        const found = await schemas(client);
        const schema = found.has(CONFIGURED) ? CONFIGURED : null;
        const done = schema ? await applied(client, schema) : new Set();
        return { schema, steps: MIGRATIONS.map((m) => ({ id: m.id, explicit: Boolean(m.explicit), applied: done.has(m.id), describe: m.describe })) };
    } finally {
        client.release();
    }
}

module.exports = { MIGRATIONS, run, startup, status };

if (require.main === module) {
    (async () => {
        const [cmd, id] = process.argv.slice(2);
        const yes = process.argv.includes('--yes');
        console.log(`Database: ${process.env.PGHOST || '(default host)'} / ${process.env.PGDATABASE || '(default db)'}`);
        if (cmd === 'status') console.log(JSON.stringify(await status(), null, 2));
        else if ((cmd === 'up' || cmd === 'down') && id) {
            if (!yes) { console.log(`Would run ${cmd} ${id}. Add --yes to run it.`); process.exit(0); }
            console.log(`${cmd} ${id}: ${await run(id, cmd)}`);
        } else {
            console.log('usage: node migrate.js status | up <id> --yes | down <id> --yes');
            process.exitCode = 2;
        }
        await shared.pool.end();
    })().catch(async (err) => { console.error('FAILED:', err.message); await shared.pool.end().catch(() => {}); process.exit(1); });
}
