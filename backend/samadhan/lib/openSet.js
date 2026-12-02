'use strict';
const { pool } = require('../db/pool');

/*
   The open working set (migration 7.15-open-set) - the way large service desks keep queue screens fast whatever the
   history size (ServiceNow's indexed "active" flag, the solved / unsolved split in Zendesk and Freshdesk):

     tickets."isOpen"   = the status is not a resolved one   (kept by a trigger from ticket_statuses."isResolved")
     tickets."isActive" = the status is not a closed one     (from ticket_statuses."isClosed")

   Partial indexes on these flags make open-queue reads (dashboards, view counts, board, SLA, escalation) cost in
   proportion to the open tickets - thousands - not to every ticket ever logged - lakhs.

   Queries add the flags NEXT TO their status conditions (never instead of them), so the answers are the same with
   or without them. When the columns are not there (7.15 rolled back), the helpers return '' and every query is
   exactly as before. detect() runs once the schema is ready (db/ready.js) and again after a migration step.
*/

let on = false;

async function detect() {
    try {
        // The 'samadhan.' prefix is rewritten to the configured schema by db/pool.js.
        const { rows } = await pool.query(
            `SELECT count(*)::int AS n FROM pg_attribute WHERE attrelid = to_regclass('samadhan.tickets') AND attname IN ('isOpen', 'isActive') AND NOT attisdropped`);
        on = rows[0].n === 2;
    } catch {
        on = false;
    }
    return on;
}

const enabled = () => on;
/** ' AND t."isOpen"' (not resolved) - or '' without 7.15. */
const OPEN = (alias = 't') => (on ? ` AND ${alias}."isOpen"` : '');
/** ' AND t."isActive"' (not closed) - or '' without 7.15. */
const ACTIVE = (alias = 't') => (on ? ` AND ${alias}."isActive"` : '');
/** ' AND NOT t."isOpen"' (resolved) - or '' without 7.15. */
const DONE = (alias = 't') => (on ? ` AND NOT ${alias}."isOpen"` : '');

module.exports = { ACTIVE, DONE, OPEN, detect, enabled };
