/**
 * Product hierarchy, READ side of the SAP service ZMDM_PH_SRV, through the Emami Apps backend
 * (backend/mmMdmPh.js, mounted at <api>/me/mm-mdm-ph). The browser never calls SAP. The hub sign-in token authenticates the call.
 *
 * Always live: the product hierarchy of the material screens comes only from SAP (there is no demo tree any more).
 *
 * Service map (LevelValueSet, Level 1..6 = Banner, Brand, Product, SKU, Variant, Scheme; the app's levels are 0..5):
 *   Code   = this level's own code (2/4/4/3/3/2 digits)
 *   Parent = the full path of the levels above (empty for the banner), Prodh = Parent + Code
 */
import type { Opt } from './valueHelps';

/** Code length of each level in SAP (T179): banner 2, brand 4, product 4, SKU 3, variant 3, scheme 2 = 18 */
export const PH_LIVE_SEGMENTS = [2, 4, 4, 3, 3, 2] as const;

const HUB_TOKEN_KEY = 'emami_apps_session_token';

export function phLive(): boolean {
  return true;
}

/** Hub API root: the dev API on hosts containing "dev" and on localhost, the production API elsewhere (shared with lib/mmApi.ts) */
export function hubApiRoot(): string {
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  return `https://audit-capa-api.emamiapps.in${host.includes('dev') || host === 'localhost' ? '/dev-api/api' : '/api'}`;
}

function apiBase(): string {
  return `${hubApiRoot()}/me/mm-mdm-ph`;
}

/** The hub sign-in token the whole portal shares */
export function hubToken(): string {
  try {
    return window.localStorage.getItem(HUB_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export class PhApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function request<T>(method: 'GET' | 'POST' | 'PUT', path: string, payload?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${apiBase()}${path}`, {
      method,
      headers: { Authorization: `Bearer ${hubToken()}`, ...(payload !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: payload !== undefined ? JSON.stringify(payload) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new PhApiError('The product hierarchy service could not be reached. Check your connection and try again.', 0);
  }
  const text = await res.text();
  let body: unknown = null;
  try { body = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!res.ok) {
    const msg = (body as { error?: string } | null)?.error;
    throw new PhApiError(msg || `The product hierarchy service answered HTTP ${res.status}.`, res.status);
  }
  return body as T;
}

const get = <T>(path: string) => request<T>('GET', path);

/* ------------------------------------------------------------------ */
/* Row types (what the backend returns)                                 */
/* ------------------------------------------------------------------ */

export interface PhLevelRow { level: number; code: string; text: string; prodh: string; parent: string }
export interface PhCostCenter { kostl: string; text: string }
export interface PhRequest {
  transactionId: string; wiId: string;
  banner: string; bannerDesc: string; brand: string; brandDesc: string; product: string; productDesc: string;
  sku: string; skuDesc: string; variant: string; variantDesc: string; scheme: string; schemeDesc: string;
  hierarchy: string; costCenter: string; costCenterDesc: string;
  /** I raised, A waiting approval, C waiting cost centre, D done */
  step: string; initiator: string; createdOn: string | null; createdAt: string; message: string;
}
export interface PhTask { wiId: string; transactionId: string; mode: string; text: string; status: string; initiator: string; createdOn: string | null }

export const fetchLevel = (level: number, parent = '', activeOnly = false) =>
  get<PhLevelRow[]>(`/levels?level=${level + 1}${parent ? `&parent=${encodeURIComponent(parent)}` : ''}${activeOnly ? '&activeOnly=1' : ''}`);

/** Hierarchy masters maintenance (Product, SKU, Variant, Scheme): list with status, switch active / deactive */
export interface PhMaster extends PhLevelRow { active: boolean; changedBy: string; changedAt: string | null }
export const fetchMasters = (level: number, f: { code?: string; text?: string; status?: string } = {}) => {
  const q = [`level=${level}`, ...Object.entries(f).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)].join('&');
  return get<{ level: number; rows: PhMaster[] }>(`/ph/masters?${q}`);
};
export const setMasterStatus = (level: number, prodhs: string[], active: boolean) =>
  request<{ updated: number; active: boolean }>('POST', '/ph/masters/status', { level, prodhs, active }).then((r) => { phReset(); return r; });
export const fetchCostCenters = (text = '', top = 0) => {
  const q = [text ? `text=${encodeURIComponent(text)}` : '', top ? `top=${top}` : ''].filter(Boolean).join('&');
  return get<PhCostCenter[]>(`/cost-centers${q ? `?${q}` : ''}`);
};
export const fetchRequests = (opts: { initiator?: string; step?: string; top?: number } = {}) => {
  const q = Object.entries(opts).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&');
  return get<PhRequest[]>(`/requests${q ? `?${q}` : ''}`);
};
export const fetchRequest = (id: string) => get<PhRequest>(`/requests/${encodeURIComponent(id)}`);
export const fetchTasks = () => get<PhTask[]>('/tasks');

/* ------------------------------------------------------------------ */
/* Product hierarchy writes                                              */
/* ------------------------------------------------------------------ */

export interface PhFields {
  banner: string; bannerDesc: string; brand: string; brandDesc: string; product: string; productDesc: string;
  sku: string; skuDesc: string; variant: string; variantDesc: string; scheme: string; schemeDesc: string;
}
export const phValidate = (f: PhFields, mode: 'I' | 'A' | 'C' = 'I') =>
  request<{ ok: boolean; message: string }>('POST', '/ph/validate', { mode, ...f });
export const phInitiate = (f: PhFields) => request<PhRequest>('POST', '/ph/requests', f);
/** Comment of the person acting, saved in SAP (ZMDM_PH_CMT) with the action */
export interface PhNote { comment?: string; transactionId?: string }
export interface PhComment { seq: number; action: string; author: string; at: string | null; text: string }
export const phApprove = (wiId: string, f: PhFields, n: PhNote = {}) => request<PhRequest & { commentError?: string }>('POST', '/ph/approve', { wiId, ...f, ...n });
export const phAssignCostCenter = (wiId: string, costCenter: string, n: PhNote = {}) => request<PhRequest & { commentError?: string }>('POST', '/ph/assign-cost-center', { wiId, costCenter, ...n });
export const phReject = (wiId: string, n: PhNote = {}) => request<PhRequest & { commentError?: string }>('POST', '/ph/reject', { wiId, ...n });
export const phSendBack = (wiId: string, n: PhNote = {}) => request<PhRequest & { commentError?: string }>('POST', '/ph/send-back', { wiId, ...n });
export const phResubmit = (wiId: string, n: PhNote = {}) => request<{ ok: boolean; message: string; commentError?: string }>('POST', '/ph/resubmit', { wiId, ...n });
export const fetchPhComments = (transId: string) => get<PhComment[]>(`/ph/comments?transId=${encodeURIComponent(transId.replace(/^0+/, ''))}`);

/** The request's six levels as the SAP function imports take them */
export function phFieldsOf(levels: { code: string; text: string }[]): PhFields {
  const l = (i: number) => levels[i] ?? { code: '', text: '' };
  return {
    banner: l(0).code, bannerDesc: l(0).text, brand: l(1).code, brandDesc: l(1).text, product: l(2).code, productDesc: l(2).text,
    sku: l(3).code, skuDesc: l(3).text, variant: l(4).code, variantDesc: l(4).text, scheme: l(5).code, schemeDesc: l(5).text,
  };
}

/* ------------------------------------------------------------------ */
/* CRS product grouping (CrsValueSet / CrsRequestSet / CrsVerticalSet ... of the same service)       */
/* ------------------------------------------------------------------ */

/** Real SAP code lengths: CRS product 9 digits, group 2 or 3 digits (existing data has both), SKU group 3 */
export const CRS_LIVE_LEN = { product: 9, group: 3, sku: 3 } as const;

export interface CrsValueRow { level: number; code: string; text: string; crsProd: string; prdGrp: string; skuSize: string; unit: string }
export interface CrsVertical { code: string; text: string }
export interface CrsFields {
  crsProd: string; crsProdDesc: string; prdGrp: string; prdGrpDesc: string; skuGrp: string; skuGrpDesc: string;
  busVert: string; skuSize: string; unit: string; comments: string;
}
export interface CrsRequest extends CrsFields {
  transactionId: string; wiId: string; flName: string; flType: string;
  /** A waiting approval, C created */
  step: string; initiator: string; createdOn: string; createdAt: string; message: string;
}
export interface CrsTask { wiId: string; transactionId: string; mode: string; text: string; status: string; initiator: string; createdOn: string }

export const fetchCrsVerticals = () => get<CrsVertical[]>('/crs/verticals');
export const fetchCrsValues = (level: 1 | 2 | 3, prod = '', group = '') =>
  get<CrsValueRow[]>(`/crs/values?level=${level}${prod ? `&prod=${encodeURIComponent(prod)}` : ''}${group ? `&group=${encodeURIComponent(group)}` : ''}`);
export const fetchCrsRequests = (top = 20) => get<CrsRequest[]>(`/crs/requests?top=${top}`);
export const fetchCrsRequest = (id: string) => get<CrsRequest>(`/crs/requests/${encodeURIComponent(id)}`);
export const fetchCrsFile = (id: string) => get<{ name: string; type: string; data: string }>(`/crs/requests/${encodeURIComponent(id)}/file`);
export const fetchCrsTasks = () => get<CrsTask[]>('/crs/tasks');
export const crsValidate = (fields: CrsFields, mode: 'I' | 'A' = 'I') =>
  request<{ ok: boolean; message: string; request: CrsRequest }>('POST', '/crs/validate', { mode, ...fields });
export const crsInitiate = (fields: CrsFields & { flName: string; flType: string; flData: string }) =>
  request<CrsRequest>('POST', '/crs/requests', fields);
export type CrsActed = CrsRequest & { commentError?: string };
export const crsApprove = (wiId: string, extra: { skuSize?: string; unit?: string; comments?: string; note?: string; transactionId?: string } = {}) =>
  request<CrsActed>('POST', '/crs/approve', { wiId, ...extra });
export const crsReject = (wiId: string, n: { note?: string; transactionId?: string } = {}) => request<CrsActed>('POST', '/crs/reject', { wiId, ...n });
export const crsResubmit = (wiId: string, n: { note?: string; transactionId?: string } = {}) => request<{ ok: boolean; message: string; commentError?: string }>('POST', '/crs/resubmit', { wiId, ...n });
export const crsSendBack = (wiId: string, n: { note?: string; transactionId?: string } = {}) => request<CrsActed>('POST', '/crs/send-back', { wiId, ...n });

/* ------------------------------------------------------------------ */
/* Level cache: valueHelps reads it synchronously, screens load into it */
/* ------------------------------------------------------------------ */

const cache = new Map<string, Opt[]>();
const inflight = new Map<string, Promise<void>>();
const errors = new Map<string, string>();
const listeners = new Set<() => void>();
let tick = 0;

const keyOf = (level: number, parent: string) => `${level}:${parent}`;
const emit = () => { tick++; listeners.forEach((l) => l()); };

export const phSubscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const phTick = () => tick;

/** Options already loaded for a level under the path chosen above it; undefined when not loaded yet */
export function phCached(level: number, path: string[]): Opt[] | undefined {
  return cache.get(keyOf(level, path.slice(0, level).join('')));
}

export function phError(level: number, path: string[]): string {
  return errors.get(keyOf(level, path.slice(0, level).join(''))) ?? '';
}

/** Loads the values of `level` (0..5) under the codes above it, once; later calls reuse the cache. */
export function phLoad(level: number, path: string[], force = false): Promise<void> {
  const parent = path.slice(0, level).join('');
  const key = keyOf(level, parent);
  if (!force && cache.has(key)) return Promise.resolve();
  const running = inflight.get(key);
  if (running) return running;
  const p = fetchLevel(level, parent)
    .then((rows) => {
      errors.delete(key);
      cache.set(key, rows.map((r) => ({ value: r.code, label: r.text })));
    })
    .catch((e: Error) => { errors.set(key, e.message); })
    .finally(() => { inflight.delete(key); emit(); });
  inflight.set(key, p);
  return p;
}

/** Loads every level of an 18-digit code so its texts can be shown */
export function phLoadCode(code: string): Promise<void> {
  const codes: string[] = [];
  let at = 0;
  for (const len of PH_LIVE_SEGMENTS) { codes.push(code.slice(at, at + len)); at += len; }
  return Promise.all(codes.map((_, i) => phLoad(i, codes))).then(() => undefined);
}

/* F4 help: every value of a level, whatever is chosen above it (as the Web Dynpro search helps: T179 of the level, own code + text) */
const allCache = new Map<number, Opt[]>();
const allInflight = new Map<number, Promise<void>>();
export const phAllCached = (level: number): Opt[] | undefined => allCache.get(level);
export const phAllLoading = (level: number) => allInflight.has(level);
export function phLoadAll(level: number, force = true): Promise<void> {
  // opening a help always reads SAP again (new nodes created meanwhile by anyone); the old list stays visible until then
  if (!force && allCache.has(level)) return Promise.resolve();
  const running = allInflight.get(level);
  if (running) return running;
  const p = fetchLevel(level, '', level >= 2) // Product .. Scheme: active masters only
    .then((rows) => {
      // same as the Web Dynpro OVS: the level's own code (PRODHA) and text, duplicates on code + text removed
      const seen = new Set<string>();
      const opts = rows.filter((r) => r.code && !seen.has(`${r.code}|${r.text}`) && seen.add(`${r.code}|${r.text}`)).map((r) => ({ value: r.code, label: r.text }));
      allCache.set(level, opts.sort((a, b) => a.value.localeCompare(b.value)));
    })
    .catch(() => undefined)
    .finally(() => { allInflight.delete(level); emit(); });
  allInflight.set(level, p);
  return p;
}

/** Forget what was loaded (after a write, or a manual refresh) */
export function phReset() { cache.clear(); errors.clear(); allCache.clear(); emit(); }


/* ------------------------------------------------------------------ */
/* Master maintenance: division <-> business vertical, description rule */
/* ------------------------------------------------------------------ */

export interface DivVerticalRow { division: string; vertical: string; changedBy: string; changedAt: string | null }
export interface DescRuleRow { vertical: string; prefix: string; changedBy: string; changedAt: string | null }
export const fetchDivVertical = () => get<{ rows: DivVerticalRow[] }>('/maint/div-vertical');
export const saveDivVertical = (division: string, verticals: string[]) => request<{ division: string; verticals: string[] }>('PUT', '/maint/div-vertical', { division, verticals });
export interface VsorgDcRow { vertical: string; salesOrg: string; distChan: string; changedBy: string; changedAt: string | null }
export const fetchVsorgDc = () => get<{ rows: VsorgDcRow[] }>('/maint/vsorg-dc');
export const saveVsorgDc = (vertical: string, salesOrg: string, channels: string[]) => request<{ vertical: string; salesOrg: string; channels: string[] }>('PUT', '/maint/vsorg-dc', { vertical, salesOrg, channels });
export interface MtPlantRow { materialType: string; sourcePlant: string; plant: string; storageLocation: string; changedBy: string; changedAt: string | null }
export const fetchMtPlant = () => get<{ rows: MtPlantRow[] }>('/maint/mt-plant');
export const saveMtPlant = (materialType: string, sourcePlant: string, plants: { plant: string; storageLocations: string[] }[]) => request<{ materialType: string; plants: number }>('PUT', '/maint/mt-plant', { materialType, sourcePlant, plants });
export interface VertSorgRow { vertical: string; salesOrg: string; changedBy: string; changedAt: string | null }
export const fetchVertSorg = () => get<{ rows: VertSorgRow[] }>('/maint/vert-sorg');
export const saveVertSorg = (vertical: string, salesOrgs: string[]) => request<{ vertical: string; salesOrgs: string[] }>('PUT', '/maint/vert-sorg', { vertical, salesOrgs });
export const fetchDescRules = () => get<{ rows: DescRuleRow[] }>('/maint/desc-rules');
export const saveDescRule = (vertical: string, prefixes: string[]) => request<{ vertical: string; prefixes: string[] }>('PUT', '/maint/desc-rules', { vertical, prefixes });
