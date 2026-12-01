const crypto = require('crypto');
const { pool } = require('./db');

// Work Log: the dev team's daily log inside Dev Tracker (tasks, bugs, deployments, SAP transports,
// incidents, decisions, time). Routes are registered on the Dev Tracker router under /work-log, so
// they ride the existing nginx /dev-tracker/ forward and the existing dev-tracker grant. Every route
// is Dev Tracker Admin only (the requireAdmin guard handed in by devTracker.js).
const TYPES = ['Task', 'Bug', 'Enhancement', 'Deployment', 'SAP Transport', 'Incident', 'Change Request', 'Security', 'Meeting', 'Decision', 'Time Log', 'Note'];
const STATUSES = ['Open', 'In progress', 'Blocked', 'Done', "Won't do"];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const ENVS = ['', 'DEV', 'PRD', 'EDS', 'NGD', 'NGQ', 'NWP', 'Local'];

async function initSchema() {
    await pool.query('CREATE SCHEMA IF NOT EXISTS dev_tracker');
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
    await pool.query('CREATE INDEX IF NOT EXISTS work_log_date_idx ON dev_tracker.work_log (entry_date DESC)');
    await pool.query(`
        CREATE TABLE IF NOT EXISTS dev_tracker.work_log_events (
            id uuid PRIMARY KEY,
            entry_id uuid NOT NULL REFERENCES dev_tracker.work_log(id) ON DELETE CASCADE,
            at timestamptz NOT NULL DEFAULT now(),
            kind text NOT NULL,
            text text NOT NULL,
            by_email text
        )
    `);
    await pool.query('CREATE INDEX IF NOT EXISTS work_log_events_entry_idx ON dev_tracker.work_log_events (entry_id, at)');
}

const SELECT = `SELECT id, to_char(entry_date, 'YYYY-MM-DD') AS "date", type, title, COALESCE(app,'') AS app, COALESCE(env,'') AS env,
    status, priority, COALESCE(ref,'') AS ref, COALESCE(owner,'') AS owner, hours::float AS hours, COALESCE(notes,'') AS notes,
    created_by AS "createdBy", created_at AS "createdAt", updated_at AS "updatedAt" FROM dev_tracker.work_log`;

// Validates and trims a request body. Returns { error } or { value }.
function clean(body) {
    const b = body || {};
    const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
    const v = {
        date: str(b.date, 10), type: str(b.type, 40), title: str(b.title, 200), app: str(b.app, 100), env: str(b.env, 10),
        status: str(b.status || 'Open', 20), priority: str(b.priority || 'Medium', 20), ref: str(b.ref, 120), owner: str(b.owner, 60),
        notes: String(b.notes == null ? '' : b.notes).slice(0, 5000),
    };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date) || Number.isNaN(Date.parse(v.date))) return { error: 'A valid date is required.' };
    if (!v.title) return { error: 'A title is required.' };
    if (!TYPES.includes(v.type)) return { error: 'Unknown type.' };
    if (!STATUSES.includes(v.status)) return { error: 'Unknown status.' };
    if (!PRIORITIES.includes(v.priority)) return { error: 'Unknown priority.' };
    if (!ENVS.includes(v.env)) return { error: 'Unknown environment.' };
    if (b.hours === '' || b.hours == null) v.hours = null;
    else {
        const h = Number(b.hours);
        if (!Number.isFinite(h) || h < 0 || h > 24) return { error: 'Hours must be between 0 and 24.' };
        v.hours = h;
    }
    return { value: v };
}

async function addEvent(client, entryId, kind, text, email) {
    await client.query(
        'INSERT INTO dev_tracker.work_log_events (id, entry_id, kind, text, by_email) VALUES ($1,$2,$3,$4,$5)',
        [crypto.randomUUID(), entryId, kind, text.slice(0, 500), email || null]
    );
}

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

    router.get('/work-log/:id/events', requireAdmin, async (req, res) => {
        try {
            const { rows } = await pool.query(
                `SELECT id, at, kind, text, by_email AS "by" FROM dev_tracker.work_log_events WHERE entry_id = $1 ORDER BY at ASC LIMIT 200`,
                [req.params.id]
            );
            res.json(rows);
        } catch (err) {
            if (err.code === '22P02') return res.status(404).json({ error: 'Entry not found' });
            console.error('[dev-log]', err);
            res.status(500).json({ error: 'Failed to load the history' });
        }
    });

    router.post('/work-log', requireAdmin, async (req, res) => {
        const parsed = clean(req.body);
        if (parsed.error) return res.status(400).json({ error: parsed.error });
        const v = parsed.value, id = crypto.randomUUID(), client = await pool.connect();
        try {
            await client.query('BEGIN');
            await client.query(
                `INSERT INTO dev_tracker.work_log (id, entry_date, type, title, app, env, status, priority, ref, owner, hours, notes, created_by)
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
                [id, v.date, v.type, v.title, v.app, v.env, v.status, v.priority, v.ref, v.owner, v.hours, v.notes, req.verifiedEmail]
            );
            await addEvent(client, id, 'created', `Logged as ${v.type} (${v.status})`, req.verifiedEmail);
            await client.query('COMMIT');
            const { rows } = await pool.query(`${SELECT} WHERE id = $1`, [id]);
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
        const parsed = clean(req.body);
        if (parsed.error) return res.status(400).json({ error: parsed.error });
        const v = parsed.value, client = await pool.connect();
        try {
            await client.query('BEGIN');
            const prev = await client.query('SELECT status FROM dev_tracker.work_log WHERE id = $1 FOR UPDATE', [req.params.id]);
            if (!prev.rows.length) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Entry not found' }); }
            await client.query(
                `UPDATE dev_tracker.work_log SET entry_date=$2, type=$3, title=$4, app=$5, env=$6, status=$7, priority=$8, ref=$9,
                 owner=$10, hours=$11, notes=$12, updated_at=now() WHERE id=$1`,
                [req.params.id, v.date, v.type, v.title, v.app, v.env, v.status, v.priority, v.ref, v.owner, v.hours, v.notes]
            );
            const old = prev.rows[0].status;
            await addEvent(client, req.params.id, old !== v.status ? 'status' : 'edit', old !== v.status ? `Status ${old} → ${v.status}` : 'Edited', req.verifiedEmail);
            await client.query('COMMIT');
            const { rows } = await pool.query(`${SELECT} WHERE id = $1`, [req.params.id]);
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
        const text = String((req.body && req.body.text) || '').trim();
        if (!text) return res.status(400).json({ error: 'Update text is required.' });
        try {
            const exists = await pool.query('SELECT 1 FROM dev_tracker.work_log WHERE id = $1', [req.params.id]);
            if (!exists.rows.length) return res.status(404).json({ error: 'Entry not found' });
            await addEvent(pool, req.params.id, 'update', text, req.verifiedEmail);
            await pool.query('UPDATE dev_tracker.work_log SET updated_at = now() WHERE id = $1', [req.params.id]);
            res.status(201).json({ ok: true });
        } catch (err) {
            if (err.code === '22P02') return res.status(404).json({ error: 'Entry not found' });
            console.error('[dev-log]', err);
            res.status(500).json({ error: 'Failed to add the update' });
        }
    });

    router.delete('/work-log/:id', requireAdmin, async (req, res) => {
        try {
            const r = await pool.query('DELETE FROM dev_tracker.work_log WHERE id = $1 RETURNING id', [req.params.id]);
            if (!r.rowCount) return res.status(404).json({ error: 'Entry not found' });
            res.status(204).end();
        } catch (err) {
            if (err.code === '22P02') return res.status(404).json({ error: 'Entry not found' });
            console.error('[dev-log]', err);
            res.status(500).json({ error: 'Failed to delete the entry' });
        }
    });
}

module.exports = { register, clean, TYPES, STATUSES };
