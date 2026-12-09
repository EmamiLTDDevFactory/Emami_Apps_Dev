import { readSet, type Read } from '../price-context/odata';
import { BUDGET_FIELDS, BUDGET_SET, type BudgetReadKey } from './fields';
import { buildBudgetFilter, buildPendingFilter, type BudgetQuery } from './filter';
import type { BudgetRowsBySet, BudgetSummaryRow } from './types';

const NONE: ReadonlySet<string> = new Set();

export interface BudgetReadOpts { signal?: AbortSignal; appUser?: string }

/** Plants read at the same time. SAP costs a plant per request (each on its own work process), so a few at once cut the wait of a multi-plant run to roughly
 *  the slowest plants instead of the sum of all; more than this only queues on the gateway and risks its 230 s limit. */
export const BUDGET_PLANT_PARALLEL = 4;

/** Runs `job` for every item with at most `limit` in flight; results keep the item order. The first failure aborts the others (through `ctl`) and is thrown. */
export async function mapLimit<T, R>(items: T[], limit: number, ctl: AbortController, job: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length && !ctl.signal.aborted) { const i = next++; out[i] = await job(items[i], i); }
  };
  try { await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker)); } catch (e) { ctl.abort(); throw e; }
  return out;
}
/** An AbortController that also aborts when the caller's signal does. */
function linked(signal?: AbortSignal): AbortController {
  const c = new AbortController();
  if (signal) { if (signal.aborted) c.abort(); else signal.addEventListener('abort', () => c.abort(), { once: true }); }
  return c;
}

/**
 * Budget run: ONE request per plant (a plant is the unit that fits the gateway's 230 s limit), up to BUDGET_PLANT_PARALLEL plants at the same time, no client time
 * limit (the request ends when SAP answers, on Stop, or when the page is left). Rows of every plant are joined in the order the plants were entered; each row
 * keeps its plant's RunId, which is what "Initiate" later sends back so SAP saves exactly what was shown, without the browser ever sending a cost.
 * `ms` is the elapsed time of the whole run, not the sum of the plants.
 */
export async function fetchBudgetSummary(q: BudgetQuery, opts: BudgetReadOpts & { onPlant?: (werks: string, i: number, n: number) => void; onDone?: (done: number, n: number, werks: string) => void } = {}): Promise<Read<BudgetSummaryRow>> {
  const plants = Array.from(new Set(q.plants.map((p) => p.trim().toUpperCase()).filter(Boolean)));
  const filters = plants.map((w) => buildBudgetFilter(q, { werks: w, appUser: opts.appUser })); // throws FilterError before any request
  const t0 = Date.now(), ctl = linked(opts.signal);
  let done = 0;
  const parts = await mapLimit(plants, BUDGET_PLANT_PARALLEL, ctl, async (w, i) => {
    opts.onPlant?.(w, i, plants.length);
    const r = await readSet<BudgetSummaryRow>(BUDGET_SET.SUMMARY, BUDGET_FIELDS.SUMMARY, NONE, filters[i], ctl.signal);
    opts.onDone?.(++done, plants.length, w);
    return r;
  });
  const out: Read<BudgetSummaryRow> = { rows: [], messages: [], ms: Date.now() - t0 };
  for (const r of parts) {
    if (!r) continue;   // stopped before this plant started
    out.rows.push(...r.rows);
    for (const m of r.messages) if (!out.messages.some((x) => x.message === m.message)) out.messages.push(m);
  }
  return out;
}

/** Split (BOM components) of ONE finished good in ONE plant, with the same selection as the run. */
export const fetchBudgetSplit = (q: BudgetQuery, matnr: string, werks: string, opts: BudgetReadOpts = {}) =>
  readSet<BudgetRowsBySet['SPLIT']>(BUDGET_SET.SPLIT, BUDGET_FIELDS.SPLIT, NONE, buildBudgetFilter(q, { werks, matnr, appUser: opts.appUser }), opts.signal);

/** FG level BOM / production version checklist (the report's "FG summary level checklist" run). */
export const fetchBudgetCheck = (q: BudgetQuery, opts: BudgetReadOpts = {}) => fetchBudgetChecks({ ...q, checklist: true }, opts);
async function fetchBudgetChecks(q: BudgetQuery, opts: BudgetReadOpts): Promise<Read<BudgetRowsBySet['CHECK']>> {
  const plants = Array.from(new Set(q.plants.map((p) => p.trim().toUpperCase())));
  const t0 = Date.now(), ctl = linked(opts.signal);
  const parts = await mapLimit(plants, BUDGET_PLANT_PARALLEL, ctl, (w) =>
    readSet<BudgetRowsBySet['CHECK']>(BUDGET_SET.CHECK, BUDGET_FIELDS.CHECK, NONE, buildBudgetFilter(q, { werks: w, appUser: opts.appUser }), ctl.signal));
  const out: Read<BudgetRowsBySet['CHECK']> = { rows: [], messages: [], ms: Date.now() - t0 };
  for (const r of parts) if (r) { out.rows.push(...r.rows); out.messages.push(...r.messages); }
  return out;
}

/** Saved lines waiting for the signed-in approver (SAP maps AppUser to the approver). */
export const fetchPending = (appUser: string, opts: { signal?: AbortSignal; gjahr?: string; version?: string } = {}) =>
  readSet<BudgetRowsBySet['PENDING']>(BUDGET_SET.PENDING, BUDGET_FIELDS.PENDING, NONE, buildPendingFilter(appUser, { gjahr: opts.gjahr, version: opts.version }), opts.signal);

export const fetchPendingDet = (appUser: string, gjahr: string, version: string, opts: { signal?: AbortSignal } = {}) =>
  readSet<BudgetRowsBySet['PENDING_DET']>(BUDGET_SET.PENDING_DET, BUDGET_FIELDS.PENDING_DET, NONE, buildPendingFilter(appUser, { gjahr, version }), opts.signal);

export type { BudgetReadKey };
