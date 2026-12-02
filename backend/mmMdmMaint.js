/**
 * Master data maintenance kept in the hub database (SAP has no table for it):
 *  - Division <-> Business vertical mapping: the business verticals offered for a division in Material Creation (one division can have several).
 *  - Material description rule: the starting text(s) the description of a material must have, per business vertical.
 * No rule / no mapping = no restriction (the screens fall back to every business vertical / any description).
 */
const { pool } = require('./db');

let ready = null;
function ensure() {
    if (!ready) {
        ready = pool.query(`CREATE TABLE IF NOT EXISTS emami_apps.mdm_div_vertical (
                division varchar(4) NOT NULL, vertical varchar(4) NOT NULL, changed_by text NOT NULL, changed_at timestamptz NOT NULL DEFAULT now(),
                PRIMARY KEY (division, vertical))`)
            .then(() => pool.query(`CREATE TABLE IF NOT EXISTS emami_apps.mdm_desc_rule (
                vertical varchar(4) NOT NULL, prefix varchar(40) NOT NULL, changed_by text NOT NULL, changed_at timestamptz NOT NULL DEFAULT now(),
                PRIMARY KEY (vertical, prefix))`))
            .catch((e) => { ready = null; throw e; });
    }
    return ready;
}

const CODE = /^[A-Za-z0-9]{1,4}$/;
const PREFIX = /^[\x20-\x7E]{1,40}$/;
const code = (v) => String(v == null ? '' : v).trim().toUpperCase();

async function divVertical() {
    await ensure();
    const r = await pool.query('SELECT division, vertical, changed_by, changed_at FROM emami_apps.mdm_div_vertical ORDER BY division, vertical');
    return r.rows.map((x) => ({ division: x.division, vertical: x.vertical, changedBy: x.changed_by, changedAt: x.changed_at }));
}

/** Replaces the verticals of one division (an empty list removes the mapping) */
async function setDivVertical(division, verticals, by) {
    const d = code(division);
    const list = [...new Set((Array.isArray(verticals) ? verticals : []).map(code))];
    if (!CODE.test(d)) return { error: 'The division is not valid.' };
    if (list.some((v) => !CODE.test(v))) return { error: 'A business vertical code is not valid.' };
    await ensure();
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await client.query('DELETE FROM emami_apps.mdm_div_vertical WHERE division = $1', [d]);
        for (const v of list) await client.query('INSERT INTO emami_apps.mdm_div_vertical (division, vertical, changed_by) VALUES ($1, $2, $3)', [d, v, by]);
        await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => undefined); throw e; } finally { client.release(); }
    return { division: d, verticals: list };
}

async function descRules() {
    await ensure();
    const r = await pool.query('SELECT vertical, prefix, changed_by, changed_at FROM emami_apps.mdm_desc_rule ORDER BY vertical, prefix');
    return r.rows.map((x) => ({ vertical: x.vertical, prefix: x.prefix, changedBy: x.changed_by, changedAt: x.changed_at }));
}

/** Replaces the allowed starting texts of one business vertical (an empty list removes the rule) */
async function setDescRule(vertical, prefixes, by) {
    const v = code(vertical);
    const list = [...new Set((Array.isArray(prefixes) ? prefixes : []).map((p) => String(p == null ? '' : p).replace(/\s+/g, ' ').trim().toUpperCase()).filter(Boolean))];
    if (!CODE.test(v)) return { error: 'The business vertical is not valid.' };
    if (list.length > 50 || list.some((p) => !PREFIX.test(p))) return { error: 'A starting text must be 1 to 40 printable characters (at most 50 per vertical).' };
    await ensure();
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        await client.query('DELETE FROM emami_apps.mdm_desc_rule WHERE vertical = $1', [v]);
        for (const p of list) await client.query('INSERT INTO emami_apps.mdm_desc_rule (vertical, prefix, changed_by) VALUES ($1, $2, $3)', [v, p, by]);
        await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => undefined); throw e; } finally { client.release(); }
    return { vertical: v, prefixes: list };
}

/** '' when the description follows the rule of the business vertical (or there is none); else the message to show */
async function descriptionProblem(vertical, description) {
    const v = code(vertical);
    if (!v) return '';
    await ensure();
    const r = await pool.query('SELECT prefix FROM emami_apps.mdm_desc_rule WHERE vertical = $1', [v]);
    if (!r.rows.length) return '';
    const d = String(description || '').replace(/\s+/g, ' ').trim().toUpperCase();
    if (r.rows.some((x) => d.startsWith(x.prefix))) return '';
    return `For business vertical ${v} the material description must start with ${r.rows.map((x) => `"${x.prefix}"`).join(' or ')}.`;
}

module.exports = { divVertical, setDivVertical, descRules, setDescRule, descriptionProblem };
