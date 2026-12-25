/**
 * Client for the MT Command Centre routes of the shared Emami Apps backend (backend/mtCommandCentre/, mounted at
 * /api/me/mt-command-centre - rides the existing nginx /api/me rule). The hub session JWT goes as a Bearer token.
 * A dev.emamiapps.in page reads the dev backend through /dev-api. NEXT_PUBLIC_MTCC_API_URL overrides the base.
 * Every POST that creates something carries an Idempotency-Key: a double tap or a retry never makes a second document.
 */
import { getHubToken } from './hub';
import type * as T from './types';

const API_HOST = 'https://audit-capa-api.emamiapps.in';

function apiBase(): string {
  const override = process.env.NEXT_PUBLIC_MTCC_API_URL;
  if (override) return override.replace(/\/+$/, '');
  const isDev = typeof window !== 'undefined' && window.location.hostname.includes('dev');
  return `${API_HOST}${isDev ? '/dev-api' : ''}/api/me/mt-command-centre`;
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly details?: { type: string; text: string }[]) {
    super(message);
  }
}

// crypto.randomUUID needs a secure context; getRandomValues works everywhere (never Math.random - VAPT)
export const newKey = (): string => (typeof crypto.randomUUID === 'function' ? crypto.randomUUID()
  : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b: number) => b.toString(16).padStart(2, '0')).join(''));

type Q = Record<string, string | number | undefined>;
async function call<R>(method: string, path: string, params: Q = {}, body?: unknown, key?: string): Promise<R> {
  if (method !== 'GET') reads.clear(); // a write: no read answer from before it is reused
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') q.set(k, String(v));
  let res: Response;
  try {
    res = await fetch(`${apiBase()}${path}${q.toString() ? `?${q}` : ''}`, {
      method,
      headers: {
        Authorization: `Bearer ${getHubToken()}`,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(key ? { 'Idempotency-Key': key } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new ApiError('No connection to the server. Check your internet and try again.', 0);
  }
  const answer = await res.json().catch(() => null);
  if (!res.ok || !answer || answer.success === false) throw new ApiError(answer?.error || `The server answered ${res.status}.`, res.status, answer?.details);
  return answer as R;
}
// Reads: the same request in flight is shared (double click, two cards asking for the same list), and an answer is
// reused for 20 s so going back to a screen is instant. Any write (POST / PUT / DELETE) forgets them all, so a screen
// never shows data older than the user's own change. refresh=1 always goes to the server.
const READ_TTL = 20_000;
const reads = new Map<string, { at: number; p: Promise<unknown> }>();
const get = <R>(path: string, params: Q = {}): Promise<R> => {
  const key = `${path}?${new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])).toString()}`;
  const hit = reads.get(key);
  if (!params.refresh && hit && Date.now() - hit.at < READ_TTL) return hit.p as Promise<R>;
  const p = call<R>('GET', path, params);
  reads.set(key, { at: Date.now(), p });
  p.catch(() => { if (reads.get(key)?.p === p) reads.delete(key); });
  if (reads.size > 300) reads.delete(reads.keys().next().value as string);
  return p;
};
export const forgetReads = () => reads.clear();
const post = <R>(path: string, body: unknown, key?: string) => call<R>('POST', path, {}, body, key);

export const api = {
  // rev 2: single SAP documents, displays, STO, overview, tasks, reports
  sapDoc: (action: string, doc: Record<string, unknown>, key: string, testRun = false) =>
    post<{ testRun: boolean; result: T.DocResult }>(`/documents/${action.toLowerCase().replace(/_/g, '-')}`, { doc, testRun }, key).then((b) => b.result),
  document: (kind: T.DocKind, no: string) => get<{ document: T.AnyDoc }>(`/documents/${kind}/${encodeURIComponent(no)}`).then((b) => b.document),
  returnable: (invoice: string) => get<{ invoice: T.ReturnInvoice }>(`/returns/invoice/${encodeURIComponent(invoice)}`).then((b) => b.invoice),
  salesDocuments: (category = '') => get<{ documents: T.Order[] }>('/sales-documents', { category }).then((b) => b.documents),
  // retailer POs (EDI / bot / manual staging) -> sales orders
  b2bPos: (refresh?: boolean, days?: number) => get<T.B2bList>('/b2b/pos', { refresh: refresh ? 1 : undefined, days }),
  b2bRun: (poNos: string[], testRun: boolean, key: string) => post<{ testRun: boolean; result: { ok: boolean; runs: T.B2bRun[]; messages?: { type: string; text: string }[] } }>('/b2b/run', { poNos, testRun }, key).then((b) => b.result),
  /** Any PO (converted ones too), all lines, as a new order: rules + SAP order simulation. Nothing is saved. */
  b2bSimulate: (poNos: string[]) => post<{ result: { ok: boolean; runs?: T.B2bRun[]; messages?: { type: string; text: string }[] } }>('/b2b/simulate', { poNos }, newKey()).then((b) => b.result),
  sapMode: () => get<{ checkOnly: boolean; changedBy: string | null; changedAt: string | null; reason: string }>('/admin/sap-mode'),
  setSapMode: (checkOnly: boolean, reason: string) => call<{ checkOnly: boolean }>('PUT', '/admin/sap-mode', {}, { checkOnly, reason }),
  b2bAction: (body: { poNo: string; poItem: string; type: string; material?: string; reason?: string }, key: string) =>
    post<{ message?: string; result?: T.DocResult }>('/b2b/lines/action', body, key),
  b2bSubstitutes: (poNo: string, poItem: string) => get<{ substitutes: T.B2bSubstitute[] }>(`/b2b/pos/${encodeURIComponent(poNo)}/lines/${encodeURIComponent(poItem)}/substitutes`).then((b) => b.substitutes),
  b2bRules: () => get<{ rules: T.B2bRule[]; priceModes: Record<string, string> }>('/b2b/rules'),
  b2bSaveRule: (rule: Partial<T.B2bRule> & { delete?: boolean }) => call<{ result: T.DocResult }>('PUT', '/b2b/rules', {}, rule),
  stos: (refresh?: boolean) => get<{ stos: T.Sto[] }>('/sto', { refresh: refresh ? 1 : undefined }).then((b) => b.stos),
  sto: (po: string) => get<{ sto: T.Sto; history: T.AuditEntry[] }>(`/sto/${encodeURIComponent(po)}`),
  stoLanes: () => get<{ lanes: T.StoLane[] }>('/sto/lanes').then((b) => b.lanes),
  stoProposals: () => get<{ proposals: T.StoProposal[] }>('/sto/proposals').then((b) => b.proposals),
  overview: (refresh?: boolean) => get<T.Overview>('/overview', { refresh: refresh ? 1 : undefined }),
  tasks: () => get<{ tasks: T.Task[] }>('/tasks').then((b) => b.tasks),
  credit: (customer: string) => get<{ credit: T.CreditExposure }>(`/credit/${encodeURIComponent(customer)}`).then((b) => b.credit),
  fgStock: (plant: string, refresh?: boolean) => get<{ stock: T.FgStock }>('/stock/fg', { plant, ...(refresh ? { refresh: '1' } : {}) }).then((b) => b.stock),
  fgBatches: (plant: string, f: { q?: string; brand?: string; type?: string; bands?: string[]; notFree?: boolean; held?: boolean; material?: string; page?: number; size?: number; all?: boolean; sort?: string; dir?: 1 | -1 }) =>
    get<T.FgBatchPage>('/stock/fg/batches', { plant, ...(f.q ? { q: f.q } : {}), ...(f.brand ? { brand: f.brand } : {}), ...(f.type ? { type: f.type } : {}), ...(f.bands?.length ? { bands: f.bands.join(',') } : {}),
      ...(f.notFree ? { notFree: '1' } : {}), ...(f.held ? { held: '1' } : {}), ...(f.material ? { material: f.material } : {}), page: f.page || 1, ...(f.size ? { size: f.size } : {}), ...(f.sort ? { sort: f.sort, dir: f.dir === -1 ? 'desc' : 'asc' } : {}), ...(f.all ? { all: '1' } : {}) }),
  fgHolders: (plant: string, material: string) => get<{ orders: T.FgHolder[]; deliveries: T.FgHolder[] }>('/stock/fg/holders', { plant, material }),
  stockLedger: (q: { plant: string; material: string; from: string; to: string; sloc?: string; batch?: string; internal?: boolean; page?: number; all?: boolean }) =>
    get<{ ledger: T.StockLedger }>('/stock/ledger', { plant: q.plant, material: q.material, from: q.from, to: q.to, ...(q.sloc ? { sloc: q.sloc } : {}), ...(q.batch ? { batch: q.batch } : {}), ...(q.internal ? { internal: '1' } : {}), page: q.page || 1, ...(q.all ? { all: '1' } : {}) }).then((b) => b.ledger),
  ledger: (customer: string, from: string, to: string) => get<{ ledger: T.Ledger }>(`/ledger/${encodeURIComponent(customer)}`, { from, to }).then((b) => b.ledger),
  basisOverview: (id: string) => get<{ basis: T.Basis }>(`/basis/overview/${encodeURIComponent(id)}`).then((b) => b.basis),
  basisScore: (metric: string, days: number, soldTo?: string, shipTo?: string) => get<{ basis: T.Basis }>('/basis/scorecard', { metric, days, soldTo, shipTo }).then((b) => b.basis),
  reports: () => get<{ reports: T.ReportDef[] }>('/reports').then((b) => b.reports),
  report: (id: string, f: Q = {}) => get<{ report: T.Report }>(`/reports/${encodeURIComponent(id)}`, f).then((b) => b.report),

  me: () => get<T.Me>('/me'),
  home: (refresh?: boolean) => get<T.Home>('/home', { refresh: refresh ? 1 : undefined }),
  vh: (field: string, q = '', ctx: Q = {}) => get<{ values: T.VhValue[]; complete: boolean; label: string }>(`/vh/${field}`, { q, ...ctx }),
  orders: (filter = '', q = '') => get<{ orders: T.Order[]; total: number }>('/orders', { filter, q }),
  flow: (no: string) => get<{ flow: T.Flow }>(`/orders/${encodeURIComponent(no)}/flow`).then((b) => b.flow),
  checkOrders: (docs: T.NewOrder[]) => post<{ results: T.DocResult[] }>('/orders/check', { docs }),
  worklist: (p: Q = {}) => get<{ lines: T.Line[]; total: number }>('/worklist', p),
  // customer PO upload
  pos: () => get<{ pos: T.CustomerPo[] }>('/po').then((b) => b.pos),
  uploadPo: (body: { fileName: string; rows: Record<string, unknown>[]; defaults?: Record<string, string> }, key: string) =>
    post<{ pos: T.CustomerPo[]; ready: number; errors: number; columns: Record<string, string> }>('/po/upload', body, key),
  savePo: (id: string, body: Partial<T.CustomerPo> & { version: number }) => call<{ po: T.CustomerPo }>('PUT', `/po/${id}`, {}, body).then((b) => b.po),
  removePo: (id: string) => call('DELETE', `/po/${id}`),
  checkPos: (ids: string[]) => post<{ pos: T.CustomerPo[] }>('/po/check', { ids }).then((b) => b.pos),
  createFromPos: (ids: string[], key: string) => post<{ batch: T.Batch; count: number }>('/po/create', { ids }, key),
  // stock pick rules
  stockRuleMeta: () => get<T.StockRuleMeta>('/stock-rules/meta'),
  stockRules: () => get<{ rules: T.StockRule[]; texts: Record<string, Record<string, string>> }>('/stock-rules'),
  saveStockRule: (r: T.StockRuleInput, id?: string) => (id ? call<{ rule: T.StockRule }>('PUT', `/stock-rules/${id}`, {}, r) : post<{ rule: T.StockRule }>('/stock-rules', r)).then((b) => b.rule),
  deleteStockRule: (id: string) => call('DELETE', `/stock-rules/${id}`),
  previewStockRule: (body: { salesOrder: string; item: string; rule?: T.StockRuleInput }) => post<T.StockPreview>('/stock-rules/preview', body),
  // short stock
  bopMeta: () => get<T.BopMeta>('/bop/meta'),
  segments: () => get<{ segments: T.Segment[]; texts: Record<string, Record<string, string>> }>('/bop/segments').then((b) => b.segments),
  segmentsWithTexts: () => get<{ segments: T.Segment[]; texts: Record<string, Record<string, string>> }>('/bop/segments'),
  saveSegment: (s: T.SegmentInput, id?: string) => (id ? call<{ segment: T.Segment }>('PUT', `/bop/segments/${id}`, {}, s) : post<{ segment: T.Segment }>('/bop/segments', s)),
  deleteSegment: (id: string) => call('DELETE', `/bop/segments/${id}`),
  previewSegment: (s: Pick<T.SegmentInput, 'groups'>) => post<T.SegmentPreview>('/bop/segments/preview', s),
  variants: () => get<{ variants: T.Variant[] }>('/bop/variants').then((b) => b.variants),
  saveVariant: (v: T.VariantInput, id?: string) => (id ? call<{ variant: T.Variant }>('PUT', `/bop/variants/${id}`, {}, v) : post<{ variant: T.Variant }>('/bop/variants', v)),
  deleteVariant: (id: string) => call('DELETE', `/bop/variants/${id}`),
  runs: () => get<{ runs: T.Run[] }>('/bop/runs').then((b) => b.runs),
  run: (id: string) => get<{ run: T.Run }>(`/bop/runs/${id}`).then((b) => b.run),
  simulate: (body: { variantId: string; plants?: string[]; materials?: string[] }, key: string) => post<{ run: T.Run }>('/bop/runs', body, key).then((b) => b.run),
  runAction: (id: string, action: 'submit' | 'decide' | 'execute' | 'cancel', body: Record<string, unknown> = {}) => post<{ run: T.Run }>(`/bop/runs/${id}/${action}`, body).then((b) => b.run),
  // dispatch
  ready: () => get<{ groups: T.ReadyGroup[] }>('/dispatch/ready').then((b) => b.groups),
  deliveries: () => get<{ deliveries: T.Delivery[]; billable: T.Billable[] }>('/dispatch/deliveries'),
  batch: (action: T.DocAction, docs: unknown[], key: string, testRun = false) => post<{ batch?: T.Batch; results?: T.DocResult[]; summary?: T.BatchSummary; testRun?: boolean }>('/docs/batches', { action, docs, testRun }, key),
  batches: () => get<{ batches: T.Batch[] }>('/docs/batches').then((b) => b.batches),
  batchById: (id: string) => get<{ batch: T.Batch }>(`/docs/batches/${id}`).then((b) => b.batch),
  asns: () => get<{ asns: T.Asn[] }>('/asn').then((b) => b.asns),
  createAsn: (body: { delivery: string; appointmentAt?: string; vehicleNo?: string; transporter?: string; lrNo?: string }, key: string) => post<{ asn: T.Asn }>('/asn', body, key).then((b) => b.asn),
  setAsn: (id: string, body: { status: string; version: number; grn?: { no: string; date: string; shortQty: number; note: string } }) => call<{ asn: T.Asn; outcome?: T.GrnOutcome | null }>('PUT', `/asn/${id}`, {}, body),
  supplyProtection: () => get<{ objects: T.SpObject[]; canEdit: boolean }>('/supply-protection'),
  saveProtection: (body: { object?: Partial<T.SpObject>; id?: string; remove?: boolean }) => call<{ objects: T.SpObject[] }>('PUT', '/supply-protection', {}, body),
  checkProtection: (body: Record<string, string | number>) => call<T.SpCheck>('POST', '/supply-protection/check', {}, body),
  scorecard: (days: number) => get<T.Scorecard>(`/scorecard?days=${days}`),
  setTerms: (body: { customer?: string; terms: Partial<T.RetailerTerms>; remove?: boolean }) => call<{ terms: T.Scorecard['terms'] }>('PUT', '/scorecard/terms', {}, body),
  // money
  invoices: () => get<{ invoices: T.Invoice[] }>('/money/invoices').then((b) => b.invoices),
  receivables: () => get<{ customers: T.Receivable[]; items: T.OpenItem[] }>('/money/receivables'),
  uploadReceipts: (rows: Record<string, unknown>[], key: string) => post<{ count: number; bands: Record<string, number> }>('/money/receipts', { rows }, key),
  cases: () => get<{ cases: T.CashCase[] }>('/money/cases').then((b) => b.cases),
  caseAction: (id: string, body: Record<string, unknown>) => post<{ case: T.CashCase }>(`/money/cases/${id}/action`, body).then((b) => b.case),
  claims: () => get<{ claims: T.Claim[]; reasons: Record<string, { label: string; evidence: string[] }> }>('/money/claims'),
  createClaim: (body: Record<string, unknown>, key: string) => post<{ claim: T.Claim }>('/money/claims', body, key).then((b) => b.claim),
  claimAction: (id: string, body: Record<string, unknown>) => post<{ claim: T.Claim }>(`/money/claims/${id}/action`, body).then((b) => b.claim),
  // admin
  members: () => get<{ members: T.Member[]; roles: string[] }>('/admin/members'),
  setMember: (m: { email: string; roles: string[]; scope: { salesOrgs: string[]; plants: string[] } }) => call('PUT', '/admin/members', {}, m),
  audit: () => get<{ entries: T.AuditEntry[] }>('/admin/audit').then((b) => b.entries),
  verifyAudit: () => get<{ verify: { ok: boolean; entries: number; brokenAt?: number } }>('/admin/audit', { verify: '1' }).then((b) => b.verify),
  health: () => get<T.Health>('/admin/health'),
};
