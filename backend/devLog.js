const crypto = require('crypto');
const { pool } = require('./db');

// Work Log: the dev team's daily log inside Dev Tracker (tasks, bugs, deployments, SAP transports,
// incidents, decisions, time). Routes are registered on the Dev Tracker router under /work-log, so
// they ride the existing nginx /dev-tracker/ forward and the existing dev-tracker grant. Every route
// is Dev Tracker Admin only (the requireAdmin guard handed in by devTracker.js).
//
// Issue ids: issue_no comes from a database sequence (never client-writable), shown as WL-0001.
// Change log: every field edit is one row in work_log_events (kind 'change' with field/old/new), plus
// 'created', 'update' (free-text work-log note) and 'deleted'. Events keep a snapshot of the issue number
// and title and are NOT removed when an entry is deleted, so the trail survives.
const TYPES = ['Task', 'Bug', 'Enhancement', 'Deployment', 'SAP Transport', 'Incident', 'Change Request', 'Security', 'Meeting', 'Decision', 'Time Log', 'Note'];
const STATUSES = ['Open', 'In progress', 'Blocked', 'Done', "Won't do"];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const ENVS = ['', 'DEV', 'PRD', 'EDS', 'NGD', 'NGQ', 'NWP', 'Local'];
const SAP_TYPES = ['SAP', 'Non-SAP'];

// Field key -> label shown in the change log. Order is the order changes are written.
const TRACKED = {
    title: 'Title', type: 'Type', status: 'Status', priority: 'Priority', sapType: 'SAP / Non-SAP', app: 'App', env: 'Environment',
    date: 'Log date', startDate: 'Start date', endDate: 'End date', owner: 'Owner', functionOwner: 'Function owner', developer: 'Developer',
    ref: 'Reference', hours: 'Hours', notes: 'Notes',
};

async function initSchema() {
    await pool.query('CREATE SCHEMA IF NOT EXISTS dev_tracker');
    await pool.query('CREATE SEQUENCE IF NOT EXISTS dev_tracker.work_log_no_seq');
    await pool.query(`
        CREATE TABLE IF NOT EXISTS dev_tracker.work_log (
            id uuid PRIMARY KEY,
            entry_date date NOT NULL,
            type text NOT NULL,
            title text NOT NULL,
            app text,
            env text,
            status text NOT NULL DEFAULT 'Open',
            priority text NOT NULL DEFAULT 'Medium',
            ref text,
            owner text,
            hours numeric(5,2),
            notes text,
            created_by text NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        )
    `);
    await pool.query("ALTER TABLE dev_tracker.work_log ADD COLUMN IF NOT EXISTS issue_no integer NOT NULL DEFAULT nextval('dev_tracker.work_log_no_seq')");
    await pool.query('CREATE UNIQUE INDEX IF NOT EXISTS work_log_issue_no_idx ON dev_tracker.work_log (issue_no)');
    await pool.query('ALTER TABLE dev_tracker.work_log ADD COLUMN IF NOT EXISTS start_date date');
    await pool.query('ALTER TABLE dev_tracker.work_log ADD COLUMN IF NOT EXISTS end_date date');
    await pool.query('ALTER TABLE dev_tracker.work_log ADD COLUMN IF NOT EXISTS function_owner text');
    await pool.query('ALTER TABLE dev_tracker.work_log ADD COLUMN IF NOT EXISTS developer text');
    await pool.query('ALTER TABLE dev_tracker.work_log ADD COLUMN IF NOT EXISTS sap_type text');
    await pool.query('CREATE INDEX IF NOT EXISTS work_log_date_idx ON dev_tracker.work_log (entry_date DESC)');
    await pool.query(`
        CREATE TABLE IF NOT EXISTS dev_tracker.work_log_events (
            id uuid PRIMARY KEY,
            entry_id uuid NOT NULL,
            at timestamptz NOT NULL DEFAULT now(),
            kind text NOT NULL,
            text text NOT NULL,
            by_email text
        )
    `);
    // The first version cascaded deletes into the history; the change log must outlive deleted entries.
    await pool.query('ALTER TABLE dev_tracker.work_log_events DROP CONSTRAINT IF EXISTS work_log_events_entry_id_fkey');
    await pool.query('ALTER TABLE dev_tracker.work_log_events ADD COLUMN IF NOT EXISTS field text');
    await pool.query('ALTER TABLE dev_tracker.work_log_events ADD COLUMN IF NOT EXISTS old_value text');
    await pool.query('ALTER TABLE dev_tracker.work_log_events ADD COLUMN IF NOT EXISTS new_value text');
    await pool.query('ALTER TABLE dev_tracker.work_log_events ADD COLUMN IF NOT EXISTS issue_no integer');
    await pool.query('ALTER TABLE dev_tracker.work_log_events ADD COLUMN IF NOT EXISTS title text');
    // A remark (kind 'update') carries what was true when it was written, so the date-wise log reads as a diary.
    for (const col of ['hours numeric(5,2)', 'env text', 'ref text', 'priority text', 'sap_type text', 'app text']) {
        if (!/^[a-z_]+ [a-z]+(\(\d+,\d+\))?$/.test(col)) throw new Error('Invalid column definition');
        await pool.query(`ALTER TABLE dev_tracker.work_log_events ADD COLUMN IF NOT EXISTS ${col}`);
    }
    await pool.query(`UPDATE dev_tracker.work_log_events e SET issue_no = w.issue_no, title = w.title
                      FROM dev_tracker.work_log w WHERE w.id = e.entry_id AND e.issue_no IS NULL`);
    await pool.query('CREATE INDEX IF NOT EXISTS work_log_events_entry_idx ON dev_tracker.work_log_events (entry_id, at)');
    await pool.query('CREATE INDEX IF NOT EXISTS work_log_events_at_idx ON dev_tracker.work_log_events (at DESC)');
}

const SELECT = `SELECT id, issue_no AS "issueNo", 'WL-' || lpad(issue_no::text, 4, '0') AS "issueId",
    to_char(entry_date, 'YYYY-MM-DD') AS "date", to_char(start_date, 'YYYY-MM-DD') AS "startDate", to_char(end_date, 'YYYY-MM-DD') AS "endDate",
    type, title, COALESCE(app,'') AS app, COALESCE(env,'') AS env, COALESCE(sap_type,'') AS "sapType",
    status, priority, COALESCE(ref,'') AS ref, COALESCE(owner,'') AS owner, COALESCE(function_owner,'') AS "functionOwner",
    COALESCE(developer,'') AS developer, hours::float AS hours, COALESCE(notes,'') AS notes,
    created_by AS "createdBy", created_at AS "createdAt", updated_at AS "updatedAt" FROM dev_tracker.work_log`;

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

// Validates and trims a request body. Returns { error } or { value }. `creating` makes the SAP / Non-SAP
// choice mandatory; on edit an old entry that never had one can still be saved (quick status changes).
function clean(body, creating) {
    const b = body || {};
    const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
    const v = {
        date: str(b.date, 10), startDate: str(b.startDate, 10), endDate: str(b.endDate, 10), type: str(b.type, 40), title: str(b.title, 200),
        app: str(b.app, 100), env: str(b.env, 10), sapType: str(b.sapType, 10), status: str(b.status || 'Open', 20), priority: str(b.priority || 'Medium', 20),
        ref: str(b.ref, 120), owner: str(b.owner, 60), functionOwner: str(b.functionOwner, 60), developer: str(b.developer, 60),
        notes: String(b.notes == null ? '' : b.notes).slice(0, 5000),
    };
    if (!isDate(v.date)) return { error: 'A valid log date is required.' };
    if (v.startDate && !isDate(v.startDate)) return { error: 'Start date is not a valid date.' };
    if (v.endDate && !isDate(v.endDate)) return { error: 'End date is not a valid date.' };
    if (v.startDate && v.endDate && v.endDate < v.startDate) return { error: 'End date cannot be before the start date.' };
    if (!v.title) return { error: 'A title is required.' };
    if (!TYPES.includes(v.type)) return { error: 'Unknown type.' };
    if (!STATUSES.includes(v.status)) return { error: 'Unknown status.' };
    if (!PRIORITIES.includes(v.priority)) return { error: 'Unknown priority.' };
    if (!ENVS.includes(v.env)) return { error: 'Unknown environment.' };
    if (v.sapType && !SAP_TYPES.includes(v.sapType)) return { error: 'Unknown SAP / Non-SAP value.' };
    if (b.hours === '' || b.hours == null) v.hours = null;
    else {
        const h = Number(b.hours);
        if (!Number.isFinite(h) || h < 0 || h > 24) return { error: 'Hours must be between 0 and 24.' };
        v.hours = h;
    }
    return { value: v };
}

async function addEvent(client, entry, kind, text, email, change, remark) {
    // `at` is stamped by the database (DEFAULT now()), never taken from the client.
    await client.query(
        `INSERT INTO dev_tracker.work_log_events (id, entry_id, issue_no, title, kind, text, by_email, field, old_value, new_value,
            hours, env, ref, priority, sap_type, app)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
        [crypto.randomUUID(), entry.id, entry.issueNo, entry.title, kind, text.slice(0, 1200), email || null,
            change ? change.field : null, change ? change.oldValue : null, change ? change.newValue : null,
            remark ? remark.hours : null, remark ? remark.env : null, remark ? remark.ref : null, remark ? remark.priority : null,
            remark ? remark.sapType : null, remark ? remark.app : null]
    );
}

const shown = (x) => (x == null || x === '' ? '' : String(x));
const EVENT_SELECT = `SELECT e.id, e.at, e.kind, e.text, e.field, e.old_value AS "oldValue", e.new_value AS "newValue",
    e.hours::float AS hours, e.env, e.ref, e.priority, e.sap_type AS "sapType", e.app, e.entry_id AS "entryId", CASE WHEN e.issue_no IS NULL THEN NULL ELSE 'WL-' || lpad(e.issue_no::text, 4, '0') END AS "issueId", e.title,
    COALESCE(u.name, e.by_email) AS "by"
    FROM dev_tracker.work_log_events e LEFT JOIN emami_apps.users u ON u.email = e.by_email`;

function register(router, { requireAdmin }) {
    initSchema().catch((err) => console.error('[dev-log] Schema init failed:', err.message));

    router.get('/work-log', requireAdmin, async (req, res) => {
        try {
            const { rows } = await pool.query(`${SELECT} ORDER BY entry_date DESC, created_at DESC LIMIT 5000`);
            res.json(rows);
        } catch (err) {
            console.error('[dev-log]', err);
            res.status(500).json({ error: 'Failed to load the work log' });
        }
    });

    // The change log across every entry (including deleted ones), newest first.
    router.get('/work-log/changes', requireAdmin, async (req, res) => {
        try {
            const { rows } = await pool.query(`${EVENT_SELECT} ORDER BY e.at DESC LIMIT 3000`);
            res.json(rows);
        } catch (err) {
            console.error('[dev-log]', err);
            res.status(500).json({ error: 'Failed to load the change log' });
        }
    });

    router.get('/work-log/:id/events', requireAdmin, async (req, res) => {
        try {
            const { rows } = await pool.query(`${EVENT_SELECT} WHERE e.entry_id = $1 ORDER BY e.at ASC LIMIT 500`, [req.params.id]);
            res.json(rows);
        } catch (err) {
            if (err.code === '22P02') return res.status(404).json({ error: 'Entry not found' });
            console.error('[dev-log]', err);
            res.status(500).json({ error: 'Failed to load the history' });
        }
    });

    router.post('/work-log', requireAdmin, async (req, res) => {
        const parsed = clean(req.body, true);
        if (parsed.error) return res.status(400).json({ error: parsed.error });
        const v = parsed.value, id = crypto.randomUUID(), client = await pool.connect();
        try {
            await client.query('BEGIN');
            await client.query(
                `INSERT INTO dev_tracker.work_log (id, entry_date, start_date, end_date, type, title, app, env, sap_type, status, priority, ref, owner,
                    function_owner, developer, hours, notes, created_by)
                 VALUES ($1,$2,NULLIF($3,'')::date,NULLIF($4,'')::date,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
                [id, v.date, v.startDate, v.endDate, v.type, v.title, v.app, v.env, v.sapType, v.status, v.priority, v.ref, v.owner,
                    v.functionOwner, v.developer, v.hours, v.notes, req.verifiedEmail]
            );
            const { rows } = await client.query(`${SELECT} WHERE id = $1`, [id]);
            await addEvent(client, rows[0], 'created', `Logged as ${v.type} (${v.sapType}, ${v.status})`, req.verifiedEmail);
            await client.query('COMMIT');
            res.status(201).json(rows[0]);
        } catch (err) {
            await client.query('ROLLBACK').catch(() => {});
            console.error('[dev-log]', err);
            res.status(500).json({ error: 'Failed to save the entry' });
        } finally {
            client.release();
        }
    });

    router.put('/work-log/:id', requireAdmin, async (req, res) => {
        const parsed = clean(req.body, false);
        if (parsed.error) return res.status(400).json({ error: parsed.error });
        const v = parsed.value, client = await pool.connect();
        try {
            await client.query('BEGIN');
            const prev = await client.query(`${SELECT} WHERE id = $1 FOR UPDATE`, [req.params.id]);
            if (!prev.rows.length) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Entry not found' }); }
            const before = prev.rows[0];
            // The client always sends the whole entry; a field it leaves out is treated as cleared.
            const diffs = Object.keys(TRACKED).filter((k) => shown(before[k]) !== shown(v[k]));
            if (!diffs.length) { await client.query('ROLLBACK'); return res.json(before); }
            await client.query(
                `UPDATE dev_tracker.work_log SET entry_date=$2, start_date=NULLIF($3,'')::date, end_date=NULLIF($4,'')::date, type=$5, title=$6, app=$7,
                    env=$8, sap_type=$9, status=$10, priority=$11, ref=$12, owner=$13, function_owner=$14, developer=$15, hours=$16, notes=$17, updated_at=now()
                 WHERE id=$1`,
                [req.params.id, v.date, v.startDate, v.endDate, v.type, v.title, v.app, v.env, v.sapType, v.status, v.priority, v.ref, v.owner,
                    v.functionOwner, v.developer, v.hours, v.notes]
            );
            for (const k of diffs) {
                const o = shown(before[k]).slice(0, 1000), n = shown(v[k]).slice(0, 1000);
                await addEvent(client, before, 'change', k === 'notes' ? 'Notes edited' : `${TRACKED[k]}: ${o || '—'} → ${n || '—'}`, req.verifiedEmail,
                    { field: k, oldValue: o, newValue: n });
            }
            const { rows } = await client.query(`${SELECT} WHERE id = $1`, [req.params.id]);
            await client.query('COMMIT');
            res.json(rows[0]);
        } catch (err) {
            await client.query('ROLLBACK').catch(() => {});
            if (err.code === '22P02') return res.status(404).json({ error: 'Entry not found' });
            console.error('[dev-log]', err);
            res.status(500).json({ error: 'Failed to update the entry' });
        } finally {
            client.release();
        }
    });

    router.post('/work-log/:id/events', requireAdmin, async (req, res) => {
        const b = req.body || {};
        const text = String(b.text || '').trim().slice(0, 1200);
        if (!text) return res.status(400).json({ error: 'Remark text is required.' });
        try {
            const found = await pool.query(`${SELECT} WHERE id = $1`, [req.params.id]);
            if (!found.rows.length) return res.status(404).json({ error: 'Entry not found' });
            const entry = found.rows[0];
            // Environment, priority and reference default to the entry's own; SAP / Non-SAP and App are always the entry's.
            const env = b.env == null ? entry.env : String(b.env).trim();
            const priority = b.priority == null || b.priority === '' ? entry.priority : String(b.priority).trim();
            if (!ENVS.includes(env)) return res.status(400).json({ error: 'Unknown environment.' });
            if (!PRIORITIES.includes(priority)) return res.status(400).json({ error: 'Unknown priority.' });
            let hours = null;
            if (b.hours !== '' && b.hours != null) {
                hours = Number(b.hours);
                if (!Number.isFinite(hours) || hours < 0 || hours > 24) return res.status(400).json({ error: 'Hours must be between 0 and 24.' });
            }
            const ref = b.ref == null ? entry.ref : String(b.ref).trim().slice(0, 120);
            await addEvent(pool, entry, 'update', text, req.verifiedEmail, null, { hours, env, ref, priority, sapType: entry.sapType, app: entry.app });
            await pool.query('UPDATE dev_tracker.work_log SET updated_at = now() WHERE id = $1', [req.params.id]);
            res.status(201).json({ ok: true });
        } catch (err) {
            if (err.code === '22P02') return res.status(404).json({ error: 'Entry not found' });
            console.error('[dev-log]', err);
            res.status(500).json({ error: 'Failed to add the update' });
        }
    });

    router.delete('/work-log/:id', requireAdmin, async (req, res) => {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            const found = await client.query(`${SELECT} WHERE id = $1 FOR UPDATE`, [req.params.id]);
            if (!found.rows.length) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Entry not found' }); }
            await addEvent(client, found.rows[0], 'deleted', 'Entry deleted', req.verifiedEmail);
            await client.query('DELETE FROM dev_tracker.work_log WHERE id = $1', [req.params.id]);
            await client.query('COMMIT');
            res.status(204).end();
        } catch (err) {
            await client.query('ROLLBACK').catch(() => {});
            if (err.code === '22P02') return res.status(404).json({ error: 'Entry not found' });
            console.error('[dev-log]', err);
            res.status(500).json({ error: 'Failed to delete the entry' });
        } finally {
            client.release();
        }
    });
}

module.exports = { register, clean, TYPES, STATUSES };
