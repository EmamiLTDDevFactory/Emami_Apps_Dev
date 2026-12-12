// Live mode: every call goes to the Emami Apps backend (backend/tms.js, <api>/me/smartruck-tms). It checks the hub session and the
// "smartruck-tms" grant, applies the TMS roles and unit scope on the server, and talks to SAP (ZTMS_SRV) as the verified hub user.
// The browser never sends who it is: the backend takes the user from the session token.
import type { AppUser, Db } from './types';

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }

const HUB_TOKEN_KEY = 'emami_apps_session_token';
const MODE_KEY = 'smartruck_tms_mode';

/** Runtime switch (?mode=live | ?mode=demo, remembered in this browser), else build-time NEXT_PUBLIC_TMS_MODE, else by host (below). */
export function isLiveMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const q = new URLSearchParams(window.location.search).get('mode');
    if (q === 'live' || q === 'demo') window.localStorage.setItem(MODE_KEY, q);
    const saved = window.localStorage.getItem(MODE_KEY);
    if (saved === 'live' || saved === 'demo') return saved === 'live';
  } catch { /* ignore */ }
  if (process.env.NEXT_PUBLIC_TMS_MODE) return process.env.NEXT_PUBLIC_TMS_MODE === 'live';
  // The TMS backend is deployed on DEV only so far: dev.emamiapps.in runs live, every other host (production, localhost) stays demo.
  return window.location.hostname.startsWith('dev.');
}

function apiBase(): string {
  const env = process.env.NEXT_PUBLIC_TMS_API_BASE;
  if (env) return env.replace(/\/+$/, '');
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  return `https://audit-capa-api.emamiapps.in${host.includes('dev') || host === 'localhost' ? '/dev-api/api' : '/api'}/me/smartruck-tms`;
}
const token = () => { try { return window.localStorage.getItem(HUB_TOKEN_KEY) || ''; } catch { return ''; } };

async function send<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${apiBase()}${path}`, {
      method: init?.method ?? 'GET', cache: 'no-store',
      headers: { Accept: 'application/json', ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token() ? { Authorization: `Bearer ${token()}` } : {}) },
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch { throw new ApiError(0, 'The Emami Apps server cannot be reached. Check your connection and try again.'); }
  const text = await res.text();
  let json: unknown = {}; try { json = text ? JSON.parse(text) : {}; } catch { /* not json */ }
  if (!res.ok) throw new ApiError(res.status, (json as { error?: string }).error || `The server answered HTTP ${res.status}.`);
  return json as T;
}

export interface Me { user: AppUser; perms: string[]; integrations: { sap: string; eway: string; consent: string; ingest: string } }
export const publicTrack = (t: string) => fetch(`${apiBase()}/public/track/${encodeURIComponent(t)}`, { cache: 'no-store' }).then(async (r) => ({ status: r.status, body: (await r.json().catch(() => ({}))) as Record<string, unknown> }));
/** Download a stored file (POD, invoice, photo) with the hub session; opens it in a new tab. */
export async function openFile(id: string, name: string): Promise<void> {
  const res = await fetch(`${apiBase()}/file/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${token()}` }, cache: 'no-store' });
  if (!res.ok) throw new ApiError(res.status, (await res.json().catch(() => ({ error: '' }))).error || 'Could not open the file.');
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
/* ---- Distribution Planning (backend/tmsPlanning.js, <api>/me/smartruck-tms/planning). Shapes: docs/DISTRIBUTION_PLANNING.md */
export interface PlanningHealth { name?: string; ok?: boolean; rows?: number; error?: string; asOf?: string }
export interface PlanningStatus {
  job: { running: boolean; step?: string; error?: string; startedAt?: string };
  config: { seeded: boolean; sites?: number; lanes?: number; materials?: number; seededAt?: string };
  forecast: { uploadedAt: string; by: string; rows: number } | null;
  snapshot: { id: string; builtAt: string; by: string; counts?: Record<string, number>; health?: Record<string, PlanningHealth> | PlanningHealth[]; warnings?: string[]; ms?: number } | null;
  sapLive: boolean;
}
export interface ForecastRow { material: string; plant: string; channel: string; m0: number; m1: number; additional: number; w1?: number; w2?: number; w3?: number; w4?: number }
/** The dataset is gzip JSON; a browser already inflates Content-Encoding: gzip, a raw application/gzip body (magic 1f 8b) is inflated here. */
async function planningDatasetFetch(): Promise<unknown> {
  let res: Response;
  try { res = await fetch(`${apiBase()}/planning/dataset`, { cache: 'no-store', headers: { Accept: 'application/json', ...(token() ? { Authorization: `Bearer ${token()}` } : {}) } }); } catch { throw new ApiError(0, 'The Emami Apps server cannot be reached. Check your connection and try again.'); }
  if (!res.ok) { const j = await res.json().catch(() => ({}) as { error?: string }); throw new ApiError(res.status, (j as { error?: string }).error || `The server answered HTTP ${res.status}.`); }
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf.length > 2 && buf[0] === 0x1f && buf[1] === 0x8b) return JSON.parse(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  return JSON.parse(new TextDecoder().decode(buf));
}
export interface MirrorStatus { sapConnected: boolean; tables: Record<string, number>; acknowledged: { tbl: string; state: string; n: number; last_sent: string | null }[]; failed: { tbl: string; ekey: string; error: string; attempts: number; next_try: string }[]; last: { sent: number; failed: number; pending: number; total: number; error: string; at: string } | null }
export interface PoAction { sin: string; vehicleNo: string; type: string; label: string; done: boolean; can: boolean; why: string }
export interface GitRow { planId: number; poKey: string; poNumber: string; from: string; to: string; sin: string; vehicleNo: string; status: string; departedAt: string; etaAt: string; hours: number | null; late: boolean; delayH: number }
export interface PoStep { key: string; label: string; state: 'done' | 'active' | 'todo'; detail: string; owner?: 'planner' | 'sender' | 'receiver' | 'transporter' | 'approver'; actions?: PoAction[] }
export interface MyTask { planId: number; planName: string; planDate: string; poKey: string; poNumber: string; from: string; to: string; plant: string; step: string; label: string; detail: string; owner: string; ownerLabel: string; trips?: { sin: string; vehicleNo: string; done: number; total: number; next: string }[] }
export interface PoMail { role: string; plant?: string; to?: string; sent: boolean; simulated?: boolean; error?: string; subject?: string; at?: string }
export interface PlanPo { n: number; key: string; ref: string; from: string; to: string; kind: string; docType?: string; mail?: PoMail[]; items: { matnr: string; desc: string; qty: number; cases: number }[]; status: 'Pending' | 'Created' | 'Failed'; poNumber?: string; existing?: boolean; message?: string; check?: { ok: boolean; message: string; docType?: string; at: string }; createdAt?: string; createdBy?: string }
export interface DispatchMail { plant: string; to?: string; pos: number; pieces: number; subject: string; text: string; sent: boolean; simulated?: boolean; error?: string; at?: string }
export interface PlanSummary { id: number; savedAt: string; by: string; planDate: string; name: string; division: string; status: 'Draft' | 'Released' | 'Superseded'; releasedAt: string | null; lineCount: number; pos: number; created: number; failed: number }
export interface PlanDetail extends Omit<PlanSummary, 'pos'> { releasedBy?: string; dispatchMail?: DispatchMail[]; pos: PlanPo[]; lines: { material: string; desc: string; from: string; to: string; leg: number; pcs: number; cases: number; truck: string; crit: boolean }[]; processed?: number; test?: boolean }
export interface PlanLineIn { material: string; desc: string; from: string; to: string; leg: number; pcs: number; cases: number; truck: string; crit: boolean }
export interface DashLane { key: string; from: string; to: string; poNumber: string; docType: string; trucks: number; planned: number; assigned: number; counts: Record<string, number>; totals: Record<string, number>; state: 'no-indent' | 'running' | 'late' | 'done'; trips: { sin: string; vehicleNo: string; status: string; obd: boolean; picked: boolean; loaded: boolean; invoiced: boolean; left: boolean; detention: string }[] }
export interface DashPlant { plant: string; lanes: DashLane[]; counts: Record<string, number>; totals: Record<string, number>; late: number }
export interface Dashboard { released: boolean; found?: boolean; planStatus?: string; date: string; planId?: number; planDate?: string; name?: string; steps?: { key: string; label: string }[]; pastCutoff?: boolean; cutoff?: string; kpi?: Record<string, { done: number; total: number }>; late?: number; plants?: DashPlant[] }
export interface WatchItem { level: 'late' | 'risk'; plant: string; lane: string; poNumber: string; sin?: string; vehicleNo?: string; problem: string; detention?: string }
export interface Watchlist { released: boolean; date: string; pastCutoff?: boolean; atRisk?: boolean; cutoff?: string; items: WatchItem[] }
export interface DashDate { date: string; planId: number; name: string; releasedAt: string | null; status?: string }
export const liveApi = {
  planDashboardDates: () => send<{ today: string; dates: DashDate[] }>('/planning/plans/dashboard/dates'),
  planWatchlist: (date?: string) => send<Watchlist>(`/planning/plans/watchlist${date ? `?date=${date}` : ''}`),
  planDashboard: (date?: string, planId?: number) => send<Dashboard>(`/planning/plans/dashboard?${date ? `date=${date}` : ''}${planId ? `&planId=${planId}` : ''}`),
  planDashboardRefresh: (date?: string, planId?: number) => send<{ refreshed: number; failed: number }>('/planning/plans/dashboard/refresh', { method: 'POST', body: { date, planId } }),
  planTasks: () => send<{ tasks: MyTask[]; total: number; byStep: Record<string, number>; roles: string[]; plants: string[] }>('/planning/plans/tasks'),
  tripSteps: (sin: string) => send<{ sin: string; steps: { key: string; label: string; state: 'done' | 'active' | 'todo'; detail: string }[]; receiver: { key: string; label: string; state: 'done' | 'active' | 'todo'; detail: string }[] }>(`/planning/plans/trip/${encodeURIComponent(sin)}/steps`),
  planGit: () => send<{ rows: GitRow[]; total: number; late: number }>('/planning/plans/git'),
  planTracker: (id: number) => send<{ id: number; pos: { key: string; from: string; to: string; poNumber: string; docType: string; steps: PoStep[] }[] }>(`/planning/plans/${id}/tracker`),
  planRelease: (id: number) => send<PlanDetail>(`/planning/plans/${id}/release`, { method: 'POST', body: {} }),
  planList: () => send<{ plans: PlanSummary[] }>('/planning/plans'),
  planGet: (id: number) => send<PlanDetail>(`/planning/plans/${id}`),
  planSave: (b: { name: string; planDate: string; division: string; lines: PlanLineIn[] }) => send<PlanDetail>('/planning/plans', { method: 'POST', body: b }),
  planDelete: (id: number) => send<{ deleted: number }>(`/planning/plans/${id}`, { method: 'DELETE' }),
  planSto: (id: number, b: { keys?: string[]; test?: boolean }) => send<PlanDetail>(`/planning/plans/${id}/sto`, { method: 'POST', body: b }),
  mirrorStatus: () => send<MirrorStatus>('/mirror/status'),
  mirrorResend: (all: boolean) => send<{ rows: number }>('/mirror/resend', { method: 'POST', body: { all } }),
  planningStatus: () => send<PlanningStatus>('/planning/status'),
  planningDataset: () => planningDatasetFetch(),
  planningRefresh: () => send<{ started: boolean }>('/planning/refresh', { method: 'POST', body: {} }),
  planningForecast: (rows: ForecastRow[]) => send<{ rows: number; plants?: number; materials?: number }>('/planning/forecast', { method: 'POST', body: { rows } }),
  planningConfig: () => send<Record<string, unknown>>('/planning/config'),
  planningSeed: (dpData: unknown) => send<Record<string, unknown>>('/planning/seed', { method: 'POST', body: dpData }),
  me: () => send<Me>('/me'),
  db: (allUnits: boolean) => send<{ db: Db; serverNow: number }>(`/db${allUnits ? '?allUnits=1' : ''}`),
  cmd: <R = Record<string, unknown>>(c: Record<string, unknown>) => send<{ result: R; db: Db }>('/cmd', { method: 'POST', body: c }),
  reportCatalog: () => send<{ catalog: Record<string, string[]>; count: number }>('/reports/catalog'),
  report: (name: string, allUnits: boolean) => send<Record<string, string | number>[]>(`/reports/${encodeURIComponent(name)}${allUnits ? '?allUnits=1' : ''}`),
  importData: (payload: unknown, dryRun: boolean) => send<{ ok: boolean; errors?: string[]; counts: Record<string, number>; dryRun?: boolean }>(`/admin/import${dryRun ? '?dryRun=1' : ''}`, { method: 'POST', body: payload }),
};
