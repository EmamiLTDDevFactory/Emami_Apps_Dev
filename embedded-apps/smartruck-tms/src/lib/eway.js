/** E-way bill of an invoice as SAP holds it (ZEWAY_BILL_LOG): same rule as the server (tmsTrips.js ewbProblem). Used for the labels on the trip panel and the order. */
export const ewbUntilMs = (x) => (x && x.ewbValid ? Date.parse(`${x.ewbValid}T${String(x.ewbValidTime || '235959').replace(/(\d\d)(\d\d)(\d\d)/, '$1:$2:$3')}+05:30`) : 0);

/** { ok, tone, text } for one invoice. ok = usable (has a number, active, not expired). */
export function ewbState(x, nowMs) {
  if (!x || !x.ewbNo) return { ok: false, tone: 'red', text: 'No e-way bill' };
  const st = String(x.ewbStatus || '').toUpperCase();
  if (st === 'C') return { ok: false, tone: 'red', text: 'Cancelled' };
  if (st === 'X' || st === 'R') return { ok: false, tone: 'red', text: 'Rejected' };
  const until = ewbUntilMs(x);
  if (until && until < nowMs) return { ok: false, tone: 'red', text: 'Expired' };
  if (until && until - nowMs < 24 * 3600_000) return { ok: true, tone: 'amber', text: 'Expires within 24 h' };
  return { ok: true, tone: 'green', text: x.ewbValid ? `Valid till ${x.ewbValid.slice(8, 10)}-${x.ewbValid.slice(5, 7)}-${x.ewbValid.slice(0, 4)}` : 'Valid' };
}
