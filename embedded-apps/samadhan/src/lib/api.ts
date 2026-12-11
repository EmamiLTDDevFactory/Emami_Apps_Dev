/**
 * Client for the Samadhan routes of the shared Emami Apps backend (backend/samadhan/, mounted at /api/samadhan;
 * and the transport route below).
 * The caller's hub session JWT (same-origin localStorage, written by the hub at sign-in) goes as a Bearer
 * token; the backend checks the Samadhan grant in Manage Access and its role (Agent / Supervisor / Admin).
 *
 * Same dev/prod split as access-tracker's api.ts: a dev.emamiapps.in page reads the dev database through
 * the /dev-api prefix. NEXT_PUBLIC_SAMADHAN_API_URL overrides it (local development).
 */
import { getHubToken } from './hub';
import type { Scope, Visibility } from './permissions';
import type {
  ActivityItem, AdminAgent, AdminField, AdminGroup, AgentPrefs, Analytics, Article, ArticleRow, AuditEvent, AutomationRule, BellEvent, BellItem, Breakdown, Company,
  ContactDetail, ContactMatch, ContactRow, Counts, Dashboard, DashboardInsights, DayWindow, Distributor, EmailTemplate, Me, Meta, ParkedMail, PresenceAgent,
  Attachment, AttachmentLimits, AttachmentsInfo, SavedView, Scenario, ScenarioAction, SearchResults, SeverityRule, SlaPolicy, Ticket, TicketDetail, TicketInsights, TicketRow, Todo,
  AccessUser, Overview, ReportVariantConfig, Role, Variant, Workspace, Application, MatrixCell, PriorityMode, SapDetails, ExternalRef, RefMaster, ItDetails, PortalApplication, Transport, ChangeDetails, Approval, ApprovalChain, CatalogItem, ChangeWindow, CalendarChange,
  MyApproval, RegisterData, PublicApproval, PortalCatalogItem, Pir, KnownError, ProblemCandidate, DuplicateHint, ServiceHealth, ProgramDetails, ProgramOverview, IntegrationsOverview, SolmanResult, DeskAnalytics,
  SupportModelData, TicketEscalation, VendorScore, MigrationKind, MigrationTemplate, MigrationResult, MigrationBatch,
  CiRef, CmdbList, CiDetail, ItsmOverviewData, AssetPersonRow, AssetPersonDetail, AssetSummary, AssetSettings, AssetAssignment, SelfAsset,
  AiUsage, PortalAdminData, PortalImportResult,
} from './types';

const API_HOST = 'https://audit-capa-api.emamiapps.in';

function apiBase(): string {
  const override = process.env.NEXT_PUBLIC_SAMADHAN_API_URL;
  if (override) return override.replace(/\/+$/, '');
  const isDev = typeof window !== 'undefined' && window.location.hostname.includes('dev');
  return `${API_HOST}${isDev ? '/dev-api' : ''}/api`;
}

/** 401 = no/expired hub session, 403 = signed in but no Samadhan access (or not allowed for that action). */
export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly data?: Record<string, unknown> | null) {
    super(message);
  }
}

// App-wide listener so any 401 drops the app into the "session expired" screen.
let onUnauthorized: ((message: string) => void) | null = null;
export const setUnauthorizedHandler = (fn: (message: string) => void) => { onUnauthorized = fn; };

type Json = Record<string, unknown>;

// Route prefix on the server. Until the web server forwards /api/samadhan (dev: one nginx block, server admin), a request
// there is answered by another service (a 404 that is not a Samadhan answer - every Samadhan answer has `success`). The
// app then uses the transport route that is forwarded today, for the rest of the visit (remembered for the tab).
const ROUTE_KEY = 'samadhan.route';
// Set to null once the web server forwards /api/samadhan (deploy/add-samadhan-nginx-route.sh).
const FALLBACK_ROUTE: string | null = 'setu';
let prefix: string = (() => { try { return sessionStorage.getItem(ROUTE_KEY) || 'samadhan'; } catch { return 'samadhan'; } })();
/** True when a 404 did not come from Samadhan (so the route itself is missing on the web server). */
async function notSamadhan(res: Response): Promise<boolean> {
  if (res.status !== 404 || !FALLBACK_ROUTE) return false;
  const body = await res.clone().json().catch(() => null);
  return !body || typeof body.success !== 'boolean';
}
/**
 * The route `used` was missing: use the other one for the rest of the visit (both ways: after the web server change the
 * remembered one goes). Several requests start together on load (me + meta); each switches away from the route IT used,
 * so a second 404 for the same route does not flip the prefix back (2026-11-08: a fresh tab showed "Could not load
 * Samadhan" because two parallel requests toggled it twice).
 */
function switchFrom(used: string) {
  if (prefix !== used) return;
  prefix = used === 'samadhan' && FALLBACK_ROUTE ? FALLBACK_ROUTE : 'samadhan';
  try { sessionStorage.setItem(ROUTE_KEY, prefix); } catch { /* private mode: this page only */ }
}

/*
   2026-12-06 idempotent submits (backend lib/idempotency.js): new ticket, reply, child tickets, portal / self-service
   ticket, self-service reply and receive stock carry an Idempotency-Key made from the request itself and a 30-second
   window. A double click or a resend on a weak network then returns the first answer instead of a second ticket or email.
*/
const IDEMPOTENT = [/^\/tickets$/, /^\/tickets\/\d+\/messages$/, /^\/tickets\/\d+\/children$/, /^\/self\/tickets$/, /^\/self\/tickets\/\d+\/reply$/, /^\/portal\/tickets$/, /^\/cmdb\/receive$/];
async function idempotencyKey(method: string, path: string, body: string | undefined): Promise<string | null> {
  if (method !== 'POST' || !IDEMPOTENT.some((r) => r.test(path)) || typeof crypto === 'undefined' || !crypto.subtle) return null;
  try {
    const data = new TextEncoder().encode(`${path}|${body ?? ''}|${Math.floor(Date.now() / 30_000)}`);
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    return `sk-${Array.from(hash.slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('')}`;
  } catch {
    return null;
  }
}

async function request<T = Json>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  const payload = body !== undefined ? JSON.stringify(body) : undefined;
  const idem = await idempotencyKey(method, path, payload);
  const send = (route: string) => fetch(`${apiBase()}/${route}${path}`, {
    method,
    headers: { Authorization: `Bearer ${getHubToken()}`, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(idem ? { 'Idempotency-Key': idem } : {}) },
    body: payload,
    cache: 'no-store',
  });
  try {
    const used = prefix;
    res = await send(used);
    if (await notSamadhan(res)) {
      switchFrom(used);
      res = await send(prefix);
    }
    // The first copy of this submit is still running: wait a moment and collect its answer (same key).
    if (idem && res.status === 409) {
      await new Promise((r) => setTimeout(r, 1500));
      res = await send(prefix);
    }
  } catch {
    throw new ApiError('Could not reach the Emami Apps server. Check the network and try again.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    const err = new ApiError(data?.error || 'Something went wrong. Please try again.', res.status, data);
    if (res.status === 401) onUnauthorized?.(err.message);
    throw err;
  }
  return data as T;
}

/** 2026-12-06: address of a catalogue item's picture (no sign-in; versioned so the browser may cache it). */
export const catalogImageUrl = (id: number, v: number) => `${apiBase()}/${prefix}/catalog/image/${id}?v=${v}`;

/** Full URL of a Samadhan API path (shown to admins, e.g. the WhatsApp webhook address to give Meta). */
export const samadhanApiUrl = (path: string) => `${apiBase()}/samadhan${path}`;

const get = <T>(p: string) => request<T & Json>('GET', p);
const qs = (o: Record<string, string | number | undefined | null>) => {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== null && v !== '') u.set(k, String(v));
  const s = u.toString();
  return s ? `?${s}` : '';
};

// ---------- Requester portal (no hub sign-in; the backend ignores the empty token on these routes) ----------
export interface PortalTicketStatus { id: number; ref?: string; subject: string; status: string; isResolved: boolean; isClosed: boolean; createdAt: string; lastActivityAt: string | null; resolvedAt: string | null }
export const portalConfig = () => get<{ enabled: boolean; categories?: string[]; applications?: PortalApplication[]; categoriesByWorkspace?: Record<string, string[]>; catalogItems?: PortalCatalogItem[]; helpdeskName?: string; intro?: string; supportEmail?: string; files?: { limits: AttachmentLimits['portal'] } | null; emailCode?: boolean; access?: 'open' | 'approved' }>('/portal/config');
/** Emails a 6-digit code to the requester (needed before a portal ticket while the server sends mail). */
export const portalEmailCode = (email: string) => request<{ required: boolean }>('POST', '/portal/email-code', { email });
export const portalCreate = (body: { name: string; email: string; phone: string; distributorCode: string; category: string; subject: string; description: string; website: string; applicationId?: number; catalogItemId?: number; catalogAnswers?: Record<string, string | boolean>; managerEmail?: string; emailCode?: string }) =>
  request<{ ticket: { id: number; ref?: string }; files?: { uploadToken: string; limits: AttachmentLimits['portal'] } }>('POST', '/portal/tickets', body).then((r) => ({ ...r.ticket, files: r.files ?? null }));
export const portalStatus = (id: number | string, email: string) => request<{ ticket: PortalTicketStatus }>('POST', '/portal/status', { id, email }).then((r) => r.ticket);
export interface PortalArticle { id: number; category: string; folder: string; title: string; body: string; tags: string[] }
export const portalArticles = (q = '') => get<{ items: PortalArticle[] }>(`/portal/articles${qs({ q })}`).then((r) => r.items);
export interface CsatSurvey { ticketId: number; subject: string; agentName: string | null; answered: boolean; question?: string; labels?: Record<'1' | '2' | '3', string> }
export const portalCsat = (token: string) => get<{ survey: CsatSurvey }>(`/portal/csat/${encodeURIComponent(token)}`).then((r) => r.survey);
export const portalCsatAnswer = (token: string, rating: 1 | 2 | 3, comment: string) => request('POST', `/portal/csat/${encodeURIComponent(token)}`, { rating, comment });

// ---------- Me & reference data ----------
export const getMe = () =>
  get<{ me: Me; agentStatuses: Meta['agentStatuses']; mailEnabled: boolean; mailMode?: 'off' | 'on' | 'send-only'; mailTest?: boolean; whatsappEnabled: boolean; prefs: AgentPrefs; bellEvents: BellEvent[]; permissions?: string[]; scope?: Scope; attachments?: AttachmentsInfo }>('/me');
/** Only the keys sent change (bellMuted, emailMuted, listView, pageSize, dashboardWidgets, defaultVariants). */
export const savePrefs = (prefs: Partial<AgentPrefs>) => request<{ prefs: AgentPrefs }>('PUT', '/me/preferences', prefs).then((r) => r.prefs);
export const searchContacts = (q: string) => get<{ items: ContactMatch[] }>(`/contacts/search${qs({ q })}`).then((r) => r.items);

// ---------- In-app bell ----------
export const getBell = (q: { unread?: boolean; events?: BellEvent[]; before?: number } = {}) =>
  get<{ items: BellItem[]; unread: number; more: boolean; unreadByEvent: Partial<Record<BellEvent, number>> }>(`/notifications${qs({ unread: q.unread ? 1 : undefined, events: q.events?.join(','), before: q.before })}`);
export const clearReadBell = () => request<{ cleared: number }>('POST', '/notifications/clear', {});
export const markBellRead = (body: { ids: number[] } | { all: true }) => request('POST', '/notifications/read', body);

// ---------- Personal canned responses (private to the signed-in agent) ----------
export const saveMyCanned = (b: { id?: number; folder: string; title: string; shortCode: string; body: string }) => request('POST', '/me/canned', b);
export const deleteMyCanned = (id: number) => request('DELETE', `/me/canned/${id}`);
export const setAvailability = (availability: string) => request('PATCH', '/me/availability', { availability });
export const getMeta = () => get<Meta>('/meta');
export const lookupDistributor = (code: string) => get<{ distributor: Distributor | null }>(`/distributors/lookup${qs({ code })}`).then((r) => r.distributor);

// ---------- Tickets ----------
export interface TicketQuery {
  view?: string;
  region?: string;
  state?: string;
  depot?: string;
  salesOrg?: string;
  l2Agent?: string;
  asmName?: string;
  created?: string;
  resDue?: string;
  frDue?: string;
  requesterId?: string;
  companyId?: string;
  /** v7: '1' = only tickets with files. */
  hasAttachments?: string;
  /** v7 Phase 3: comma-separated ids / record classes; '1' = needs classification. */
  applicationId?: string;
  workspaceId?: string;
  recordClass?: string;
  needsClassification?: string;
  /** v7 Phase 4 */
  sapSystem?: string;
  tcode?: string;
  environment?: string;
  externalSystem?: string;
  confidential?: string;
  /** v7 Phase 8 */
  testCycle?: string;
  phase?: string;
  defectSeverity?: string;
  retestStatus?: string;
  /** v7 Phase 7 */
  majorIncident?: string;
  problemId?: string;
  /** v7 Phase 6 */
  hasOpenApproval?: string;
  transportStatus?: string;
  changeType?: string;
  /** v7 Phase 5 */
  layer?: string;
  platform?: string;
  hosting?: string;
  statusId?: string;
  priority?: string;
  severity?: string;
  groupId?: string;
  agentId?: string;
  source?: string;
  type?: string;
  category?: string;
  activity?: string;
  tag?: string;
  from?: string;
  to?: string;
  due?: string;
  q?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}
export const listTickets = (q: TicketQuery) => get<{ items: TicketRow[]; total: number; totalCapped?: boolean; page: number; pageSize: number }>(`/tickets${qs({ ...q })}`);
export const getCounts = () => get<{ counts: Counts }>('/tickets/counts').then((r) => r.counts);
export const getTicket = (id: number) => get<TicketDetail>(`/tickets/${id}`);
export const createTicket = (body: Json) => request<{ ticket: Ticket }>('POST', '/tickets', body).then((r) => r.ticket);
export const updateTicket = (id: number, patch: Json) => request<{ ticket: Ticket }>('PATCH', `/tickets/${id}`, patch).then((r) => r.ticket);
/** v7 Phase 3: confirm the automatic classification (no applicationId) or change the application. */
export const classifyTicket = (id: number, applicationId?: number) =>
  request<{ ticket: Ticket }>('POST', `/tickets/${id}/classify`, applicationId ? { applicationId } : {}).then((r) => r.ticket);
export const addMessage = (id: number, body: { kind: 'REPLY' | 'NOTE' | 'FORWARD'; text: string; to?: string; cc?: string; statusAfter?: number; attachmentIds?: number[]; toChildren?: boolean }) =>
  request<{ delivery: { sent: boolean; reason?: string } | null }>('POST', `/tickets/${id}/messages`, body).then((r) => r.delivery);
/** 2026-12-06: make existing tickets children of this one (mass outage). */
export const addChildren = (id: number, ids: number[]) => request<{ added: number[]; skipped: { id: number; why: string }[] }>('POST', `/tickets/${id}/children`, { ids });
export const logCall = (id: number, body: { phone: string; direction: 'OUTBOUND' | 'INBOUND'; outcome: string; durationMins: number; notes: string }) =>
  request('POST', `/tickets/${id}/calls`, body);
export const addTimeLog = (id: number, minutes: number, note: string) => request('POST', `/tickets/${id}/time-logs`, { minutes, note });
export const watchTicket = (id: number, watch: boolean) => request('POST', `/tickets/${id}/watch`, { watch });
export const linkTickets = (id: number, ids: number[], unlink = false) => request<{ linked: number[] }>('POST', `/tickets/${id}/links`, { ids, unlink });
export const mergeTickets = (id: number, ids: number[]) => request<{ merged: number[] }>('POST', `/tickets/${id}/merge`, { ids });
export const runScenario = (id: number, scenarioId: number) => request<{ name: string }>('POST', `/tickets/${id}/scenarios/${scenarioId}`, {});
export const reportPresence = (id: number, mode: 'viewing' | 'replying' | 'leave') =>
  request<{ others: PresenceAgent[] }>('POST', `/tickets/${id}/presence`, { mode }).then((r) => r.others);
export type BulkAction = 'update' | 'close' | 'watch' | 'unwatch' | 'spam' | 'unspam' | 'trash' | 'restore' | 'purge' | 'merge';
export const bulkTickets = (ids: number[], action: BulkAction, patch?: Json) =>
  request<{ done: number[]; failed: { id: number; error: string }[] }>('POST', '/tickets/bulk', { ids, action, patch });
export const exportColumns = () => get<{ columns: string[] }>('/tickets/export/columns').then((r) => r.columns);
export const exportTickets = (q: TicketQuery, columns: string[]) =>
  get<{ columns: string[]; rows: (string | number)[][] }>(`/tickets/export${qs({ ...q, page: undefined, pageSize: undefined, columns: columns.join(',') })}`);

// ---------- To-dos, saved views, search ----------
export const getTodos = () => get<{ items: Todo[] }>('/todos').then((r) => r.items);
export const addTodo = (b: { text: string; dueAt?: string | null; ticketId?: number | null }) => request<{ todo: Todo }>('POST', '/todos', b).then((r) => r.todo);
export const updateTodo = (id: number, b: { done?: boolean; text?: string; dueAt?: string | null }) => request('PATCH', `/todos/${id}`, b);
export const deleteTodo = (id: number) => request('DELETE', `/todos/${id}`);
export const getViews = () => get<{ views: SavedView[] }>('/views').then((r) => r.views);
export const saveView = (b: { name: string; shared: boolean; query: TicketQuery }) => request<{ id: number }>('POST', '/views', b).then((r) => r.id);
export const deleteView = (id: number) => request('DELETE', `/views/${id}`);
export const globalSearch = (q: string) => get<SearchResults>(`/search${qs({ q })}`);

// ---------- Contacts, companies, Solutions ----------
export const listContacts = (q: { q?: string; page?: number; companyId?: number }) => get<{ items: ContactRow[]; total: number; page: number }>(`/contacts${qs(q)}`);
export const getContact = (id: number) => get<ContactDetail>(`/contacts/${id}`);
export const updateContact = (id: number, b: { name?: string; email?: string; phone?: string; mobile?: string; companyId?: number | null }) => request('PATCH', `/contacts/${id}`, b);
export const listCompanies = () => get<{ items: Company[] }>('/companies').then((r) => r.items);
export const saveCompany = (b: { id?: number; name: string; description?: string; domains?: string }) => request('POST', '/companies', b);
export const listArticles = (q: { q?: string; category?: string }) => get<{ items: ArticleRow[] }>(`/articles${qs(q)}`).then((r) => r.items);
export const getArticle = (id: number) => get<{ article: Article }>(`/articles/${id}`).then((r) => r.article);
export const saveArticle = (b: { id?: number; category: string; folder: string; title: string; body: string; status: 'published' | 'draft'; tags: string }) => request('POST', '/articles', b);
export const deleteArticle = (id: number) => request('DELETE', `/articles/${id}`);
export const articleFeedback = (id: number, helpful: boolean) => request('POST', `/articles/${id}/feedback`, { helpful });

// ---------- Board, dashboard, reports ----------
export const getBoard = (q: { mine?: string; groupId?: string; workspaceId?: string }) => get<{ items: TicketRow[] }>(`/board${qs(q)}`).then((r) => r.items);
// poll = a background refresh: the server may answer from its shared copy made a few seconds earlier (lib/sharedCache.js).
export const getDashboard = (poll = false) => get<Dashboard>(`/dashboard${poll ? '?poll=1' : ''}`);
export const getOverview = (days = 30, poll = false) => get<Overview>(`/dashboard/overview${qs({ days, poll: poll ? 1 : undefined })}`);
export const getVariants = (kind: 'report') => get<{ variants: Variant[] }>(`/variants${qs({ kind })}`).then((r) => r.variants);
export const saveVariant = (b: { id?: number; kind: 'report'; name: string; shared: boolean; config: ReportVariantConfig }) => request<{ id: number }>('POST', '/variants', b).then((r) => r.id);
export const deleteVariant = (id: number) => request('DELETE', `/variants/${id}`);
export const getBreakdown = (q: { days?: number; groupId?: number; applicationId?: string; workspaceId?: string }) => get<Breakdown>(`/dashboard/breakdown${qs(q)}`);
export const getAnalytics = (q: { days?: number; groupId?: number; applicationId?: string; workspaceId?: string }) => get<Analytics>(`/analytics${qs(q)}`);
export const getDashboardInsights = (refresh = false) =>
  get<{ insights: DashboardInsights }>(`/insights/dashboard${refresh ? '?refresh=1' : ''}`).then((r) => r.insights);
export const getTicketInsights = (id: number, generate = false) => get<TicketInsights>(`/tickets/${id}/insights${generate ? '?generate=1' : ''}`);
export const getDailyReport = (from: string, to: string, extra?: string[]) =>
  get<{ columns: string[]; rows: (string | number)[][] }>(`/reports/daily${qs({ from, to, ...(extra?.length ? { extra: extra.join(',') } : {}) })}`);
export const runJobs = () => request<{ result: Json }>('POST', '/jobs/run').then((r) => r.result);

// ---------- Admin ----------
export const admin = {
  agents: () => get<{ agents: AdminAgent[] }>('/admin/agents').then((r) => r.agents),
  saveAgent: (b: { email: string; name: string; active: boolean; groupIds: number[] }) => request('POST', '/admin/agents', b),
  groups: () => get<{ groups: AdminGroup[] }>('/admin/groups').then((r) => r.groups),
  saveGroup: (b: { id?: number; name: string; description?: string; assignment: string; agentIds: number[] }) => request('POST', '/admin/groups', b),
  settings: () => get<{ settings: Record<string, unknown> }>('/admin/settings').then((r) => r.settings),
  saveSettings: (b: Json) => request('PUT', '/admin/settings', b),
  aiUsage: () => get<{ usage: AiUsage }>('/admin/ai-usage').then((r) => r.usage),
  templates: () => get<{ templates: EmailTemplate[] }>('/admin/templates').then((r) => r.templates),
  saveTemplate: (key: string, b: { subject: string; body: string; enabled: boolean }) => request('PUT', `/admin/templates/${encodeURIComponent(key)}`, b),
  saveCanned: (b: { id?: number; folder: string; title: string; shortCode: string; body: string }) => request('POST', '/admin/canned', b),
  deleteCanned: (id: number) => request('DELETE', `/admin/canned/${id}`),
  distributors: (q: string) => get<{ items: Distributor[]; total: number; lastUpdated: string | null }>(`/admin/distributors${qs({ q })}`),
  importDistributors: (rows: string[][]) => request<{ imported: number }>('POST', '/admin/distributors/import', { rows }).then((r) => r.imported),
  anonymize: (who: { email: string } | { phone: string }) => request('POST', '/admin/contacts/anonymize', who),
  sla: () => get<{ policies: SlaPolicy[] }>('/admin/sla').then((r) => r.policies),
  saveSlaTarget: (id: number, b: Json) => request('PUT', `/admin/sla/targets/${id}`, b),
  saveSlaGroups: (policyId: number, groupIds: number[]) => request('PUT', `/admin/sla/policies/${policyId}/groups`, { groupIds }),
  severityRules: () => get<{ rules: SeverityRule[] }>('/admin/severity-rules').then((r) => r.rules),
  saveSeverityRule: (b: { category: string; function: string; severity: string }) => request('POST', '/admin/severity-rules', b),
  deleteSeverityRule: (id: number) => request('DELETE', `/admin/severity-rules/${id}`),
  fields: () => get<{ fields: AdminField[] }>('/admin/fields').then((r) => r.fields),
  saveField: (id: number, b: { label?: string; required?: boolean }) => request('PATCH', `/admin/fields/${id}`, b),
  addChoices: (fieldId: number, values: string, parentId?: number | null) => request<{ added: number }>('POST', `/admin/fields/${fieldId}/choices`, { values, parentId: parentId ?? null }),
  saveChoice: (id: number, b: { value?: string; active?: boolean }) => request('PATCH', `/admin/choices/${id}`, b),
  businessHours: () => get<{ businessHours: { id: number; name: string; timezone: string; days: DayWindow[] } | null; holidays: { id: number; date: string; name: string }[] }>('/admin/business-hours'),
  saveBusinessHours: (days: DayWindow[]) => request('PUT', '/admin/business-hours', { days }),
  addHoliday: (date: string, name: string) => request('POST', '/admin/holidays', { date, name }),
  deleteHoliday: (id: number) => request('DELETE', `/admin/holidays/${id}`),
  automations: () => get<{ rules: AutomationRule[] }>('/admin/automations').then((r) => r.rules),
  toggleAutomation: (id: number, active: boolean) => request('PATCH', `/admin/automations/${id}`, { active }),
  /** Change numeric thresholds of a rule's conditions: [{ group: 'all' | 'any', index, value }]. */
  saveAutomationThresholds: (id: number, thresholds: { group: 'all' | 'any'; index: number; value: number }[]) => request('PATCH', `/admin/automations/${id}`, { thresholds }),
  saveStatus: (b: { id?: number; name: string; pausesSla: boolean; isResolved?: boolean }) => request('POST', '/admin/statuses', b),
  orderStatuses: (ids: number[]) => request('PUT', '/admin/statuses/order', { ids }),
  deleteStatus: (id: number) => request('DELETE', `/admin/statuses/${id}`),
  access: (q = '') => get<{ users: AccessUser[]; roles: Role[] }>(`/admin/access${qs({ q })}`),
  setRole: (email: string, role: Role) => request('PUT', `/admin/access/${encodeURIComponent(email)}`, { role }),
  removeAccess: (email: string) => request('DELETE', `/admin/access/${encodeURIComponent(email)}`),
  audit: () => get<{ events: AuditEvent[] }>('/admin/audit').then((r) => r.events),
  parkedMail: () => get<{ items: ParkedMail[] }>('/admin/parked-mail').then((r) => r.items),
  scenarios: () => get<{ scenarios: Scenario[] }>('/admin/scenarios').then((r) => r.scenarios),
  saveScenario: (b: { id?: number; name: string; description: string; actions: ScenarioAction[] }) => request('POST', '/admin/scenarios', b),
  deleteScenario: (id: number) => request('DELETE', `/admin/scenarios/${id}`),
};

// ---------- v7 attachments (backend routes/attachments.js) ----------
/** Sends one file as the raw request body (its name in X-File-Name). Same sign-in and route fallback as request(). */
async function sendFile<T>(path: string, file: Blob, name: string, signedIn = true, extraHeaders: Record<string, string> = {}): Promise<T> {
  let res: Response;
  const send = (route: string) => fetch(`${apiBase()}/${route}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(name), ...extraHeaders, ...(signedIn ? { Authorization: `Bearer ${getHubToken()}` } : {}) },
    body: file,
  });
  try {
    const used = prefix;
    res = await send(used);
    if (await notSamadhan(res)) { switchFrom(used); res = await send(prefix); }
  } catch {
    throw new ApiError('Could not reach the Emami Apps server. Check the network and try again.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    const err = new ApiError(data?.error || (res.status === 413 ? 'The file is too large.' : 'Could not upload the file.'), res.status, data);
    if (res.status === 401) onUnauthorized?.(err.message);
    throw err;
  }
  return data as T;
}
export const listAttachments = (ticketId: number) => get<{ items: Attachment[] }>(`/tickets/${ticketId}/attachments`).then((r) => r.items);
export const uploadAttachment = (ticketId: number, file: Blob, name: string, conversationId?: number) =>
  sendFile<{ attachment: Attachment }>(`/tickets/${ticketId}/attachments${conversationId ? `?conversationId=${conversationId}` : ''}`, file, name).then((r) => r.attachment);
export const deleteAttachment = (ticketId: number, id: number) => request('DELETE', `/tickets/${ticketId}/attachments/${id}`);
/** A 5-minute signed address for the file; inline = shown in the browser (images, PDF) instead of downloaded. */
export const attachmentUrl = async (ticketId: number, id: number, inline = false) => {
  const r = await request<{ url: string }>('POST', `/tickets/${ticketId}/attachments/${id}/link`);
  return `${apiBase()}/${prefix}/${r.url}${inline ? '?inline=1' : ''}`;
};
export const portalUpload = (ticketId: number, token: string, file: Blob, name: string) =>
  // The upload token goes in a header, not the address, so it never lands in web server or proxy logs.
  sendFile<{ attachment: { id: number; fileName: string; size: number } }>(`/portal/tickets/${ticketId}/attachments`, file, name, false, { 'X-Upload-Token': token }).then((r) => r.attachment);

// ---------- v7 Authorization cockpit (Admin only; backend routes/authz.js) ----------
export interface AuthzProfile { id: number | null; code: string; name: string; description?: string | null; mode: 'add' | 'restrict' | 'base'; keys: string[]; active: boolean; system: boolean; users?: number; scopePreset?: Record<string, unknown> }
export interface SodWarning { id: string; text: string; email?: string; name?: string; agentId?: number }
export interface AuthzUserRow { id: number; name: string; email: string; role: Role; active: boolean; lastSeenAt: string | null; profiles: string[]; overrides: number; visibility: Visibility }
export interface AuthzAssigned { profileId: number; code: string; name: string; mode: 'add' | 'restrict'; keys: string[]; active: boolean; validFrom: string | null; validTo: string | null; reason: string; createdBy: string | null; createdAt: string }
export interface AuthzOverride { key: string; effect: 'grant' | 'deny'; expiresAt: string | null; reason: string; createdBy: string | null; createdAt: string }
export interface AuthzAccess {
  agent: { id: number; name: string; email: string; role: Role; active: boolean; lastSeenAt: string | null };
  baseProfile: string; profiles: AuthzAssigned[]; overrides: AuthzOverride[]; scope: Scope;
  effective: string[]; screens: string[]; added: string[]; removed: string[]; unused: string[]; sod: SodWarning[];
}
export interface AuthzLogEntry { id: number; actorEmail: string | null; action: string; target: string | null; before: unknown; after: unknown; reason: string | null; createdAt: string }
export interface AuthzReviewRow { id: number; name: string; email: string; role: Role; lastSeenAt: string | null; profiles: string[]; visibility: Visibility; expiring: { what: string; at: string }[]; expired: number; unused: string[]; sod: string[] }
export interface AuthzOverview { usersByRole: Partial<Record<Role, number>>; customProfiles: number; expiringIn7Days: number; confidentialUsers: number; sodWarnings: SodWarning[]; recentChanges: AuthzLogEntry[] }
export interface UserAccessPatch {
  profiles?: { profileId: number; validFrom?: string | null; validTo?: string | null }[];
  overrides?: { key: string; effect: 'grant' | 'deny'; expiresAt?: string | null }[];
  scope?: { visibility?: Visibility; workspaces?: 'all' | string[]; applications?: 'all' | string[] };
  reason: string; acceptSod?: boolean;
}
export const authz = {
  catalogue: () => get<{ catalogue: Record<string, string[]>; visibility: Visibility[]; sodRules: { id: string; text: string; keys: string[] }[] }>('/admin/authz/catalogue'),
  overview: () => get<AuthzOverview>('/admin/authz/overview'),
  profiles: () => get<{ system: AuthzProfile[]; profiles: AuthzProfile[] }>('/admin/authz/profiles'),
  createProfile: (b: { name: string; description?: string; mode?: 'add' | 'restrict'; keys?: string[]; copyOf?: string | number | null; reason: string }) =>
    request<{ profile: AuthzProfile }>('POST', '/admin/authz/profiles', b).then((r) => r.profile),
  saveProfile: (id: number, b: { name?: string; description?: string; mode?: 'add' | 'restrict'; keys?: string[]; active?: boolean; reason: string; acceptSod?: boolean }) =>
    request<{ profile: AuthzProfile }>('PUT', `/admin/authz/profiles/${id}`, b).then((r) => r.profile),
  users: (q = '') => get<{ users: AuthzUserRow[] }>(`/admin/authz/users${qs({ q })}`).then((r) => r.users),
  user: (id: number) => get<{ access: AuthzAccess }>(`/admin/authz/users/${id}`).then((r) => r.access),
  saveUser: (id: number, b: UserAccessPatch) => request<{ access: AuthzAccess }>('PUT', `/admin/authz/users/${id}`, b).then((r) => r.access),
  review: () => get<{ users: AuthzReviewRow[] }>('/admin/authz/review').then((r) => r.users),
  revokeExpired: () => request<{ people: number }>('POST', '/admin/authz/review/revoke-expired', {}).then((r) => r.people),
  log: (q: { q?: string; from?: string; to?: string } = {}) => get<{ entries: AuthzLogEntry[] }>(`/admin/authz/log${qs(q)}`).then((r) => r.entries),
};

// ---------- v7 Phase 3: workspaces, applications, mail classification (Admin) ----------
export interface SenderRule { id: number; kind: 'domain' | 'email'; pattern: string; applicationId: number; code: string; applicationName: string; note: string | null; createdBy: string | null; createdAt: string }
export interface MailClassification {
  settings: { ai: boolean; threshold: number; defaultCode: string };
  prefixInSubject: boolean;
  rules: SenderRule[];
  suggestions: { applicationId: number; code: string; keyword: string; hits: number }[];
  aiAvailable: boolean;
}
export type ApplicationInput = Partial<Pick<Application, 'code' | 'name' | 'workspaceId' | 'description' | 'icon' | 'criticality' | 'businessOwner' | 'vendor' | 'itOwnerAgentId' | 'supportGroupId' | 'portalVisible' | 'active' | 'position'>> & { aliases?: string[] | string };
export const workspacesAdmin = {
  get: () => get<{ enabled: boolean; workspaces: Workspace[]; applications: Application[]; matrix: MatrixCell[] }>('/admin/workspaces'),
  setFlag: (enabled: boolean) => request<{ enabled: boolean }>('PUT', '/admin/workspaces/flag', { enabled }),
  saveWorkspace: (id: number, b: Partial<Pick<Workspace, 'name' | 'shortCode' | 'description' | 'enabled' | 'portalEnabled' | 'position' | 'categoryLabel' | 'functionLabel' | 'defaultGroupId'>> & { priorityMode?: PriorityMode }) =>
    request<{ workspace: Workspace }>('PUT', `/admin/workspaces/${id}`, b).then((r) => r.workspace),
  saveMatrix: (id: number, cells: { impact: number; urgency: number; priority: number }[]) => request('PUT', `/admin/workspaces/${id}/matrix`, { cells }),
  createApplication: (b: ApplicationInput) => request<{ application: Application }>('POST', '/admin/applications', b).then((r) => r.application),
  saveApplication: (id: number, b: ApplicationInput) => request<{ application: Application }>('PUT', `/admin/applications/${id}`, b).then((r) => r.application),
  addAlias: (id: number, alias: string) => request('POST', `/admin/applications/${id}/aliases`, { alias }),
  mail: () => get<MailClassification>('/admin/mail-classification'),
  saveMail: (b: { ai: boolean; threshold: number; defaultCode: string; prefixInSubject: boolean }) => request('PUT', '/admin/mail-classification', b),
  addRule: (b: { kind: 'domain' | 'email'; pattern: string; applicationId: number; note?: string }) => request<{ rule: SenderRule }>('POST', '/admin/mail-rules', b),
  deleteRule: (id: number) => request('DELETE', `/admin/mail-rules/${id}`),
};

// ---------- v7 Phase 4: SAP details, external references, reference masters ----------
export const saveSap = (ticketId: number, b: Partial<SapDetails> & { sapNotes?: string[] | string; documentNumbers?: string[] | string }) =>
  request<{ sap: SapDetails }>('PUT', `/tickets/${ticketId}/sap`, b).then((r) => r.sap);
export type ExternalRefInput = Partial<Pick<ExternalRef, 'system' | 'ref' | 'status' | 'priority' | 'url' | 'owner' | 'justification' | 'notes'>>;
export const addExternalRef = (ticketId: number, b: ExternalRefInput) => request<{ ref: ExternalRef }>('POST', `/tickets/${ticketId}/external-refs`, b).then((r) => r.ref);
export const updateExternalRef = (ticketId: number, id: number, b: ExternalRefInput) => request<{ ref: ExternalRef }>('PATCH', `/tickets/${ticketId}/external-refs/${id}`, b).then((r) => r.ref);
export const deleteExternalRef = (ticketId: number, id: number) => request('DELETE', `/tickets/${ticketId}/external-refs/${id}`);
export const searchRefMasters = (kind: string, q = '', parent?: string) => get<{ items: RefMaster[] }>(`/ref-masters${qs({ kind, q, ...(parent ? { parent } : {}) })}`).then((r) => r.items);
export const refMastersAdmin = {
  list: (kind: string, q = '') => get<{ kinds: string[]; counts: Record<string, number>; items: RefMaster[] }>(`/admin/ref-masters${qs({ kind, q })}`),
  save: (b: RefMaster & { kind: string }) => request('POST', '/admin/ref-masters', b),
  import: (kind: string, rows: RefMaster[]) => request<{ saved: number }>('POST', '/admin/ref-masters/import', { kind, rows }).then((r) => r.saved),
  remove: (id: number) => request('DELETE', `/admin/ref-masters/${id}`),
};

// ---------- v7 Phase 5: IT details ----------
export const saveIt = (ticketId: number, b: Partial<ItDetails>) => request<{ it: ItDetails }>('PUT', `/tickets/${ticketId}/it`, b).then((r) => r.it);

// ---------- v7 Phase 6: change and access ----------
export const addTransport = (ticketId: number, b: Partial<Transport>) => request<{ transport: Transport }>('POST', `/tickets/${ticketId}/transports`, b).then((r) => r.transport);
export const updateTransport = (ticketId: number, id: number, b: Partial<Transport>) => request<{ transport: Transport }>('PATCH', `/tickets/${ticketId}/transports/${id}`, b).then((r) => r.transport);
export const deleteTransport = (ticketId: number, id: number) => request('DELETE', `/tickets/${ticketId}/transports/${id}`);
export const saveChange = (ticketId: number, b: Partial<ChangeDetails> & { freezeReason?: string }) => request<{ change: ChangeDetails }>('PUT', `/tickets/${ticketId}/change`, b).then((r) => r.change);
export const ticketApprovals = (ticketId: number) => get<{ approvals: Approval[]; chains: ApprovalChain[] }>(`/tickets/${ticketId}/approvals`);
export const startApproval = (ticketId: number, chainId: number, managerEmail?: string) => request<{ approvals: Approval[] }>('POST', `/tickets/${ticketId}/approvals`, { chainId, managerEmail }).then((r) => r.approvals);
export const decideApproval = (ticketId: number, id: number, decision: string, comment?: string) =>
  request<{ approvals: Approval[] }>('POST', `/tickets/${ticketId}/approvals/${id}/decide`, { decision, comment }).then((r) => r.approvals);
export const cancelApproval = (ticketId: number) => request<{ approvals: Approval[] }>('DELETE', `/tickets/${ticketId}/approvals`).then((r) => r.approvals);
export const myApprovals = () => get<{ items: MyApproval[] }>('/approvals/mine').then((r) => r.items);
export const changeCalendar = (from: string, to: string) => get<{ changes: CalendarChange[]; windows: ChangeWindow[] }>(`/change-calendar${qs({ from, to })}`);
export const registers = () => get<{ registers: { key: string; title: string }[] }>('/registers').then((r) => r.registers);
export const register = (kind: string, from: string, to: string, applicationId?: string) => get<RegisterData>(`/registers/${kind}${qs({ from, to, ...(applicationId ? { applicationId } : {}) })}`);
export const changeAdmin = {
  chains: () => get<{ chains: ApprovalChain[] }>('/admin/approval-chains').then((r) => r.chains),
  saveChain: (b: Partial<ApprovalChain>) => request<{ chain: ApprovalChain }>('POST', '/admin/approval-chains', b).then((r) => r.chain),
  deleteChain: (id: number) => request<{ deactivated?: boolean }>('DELETE', `/admin/approval-chains/${id}`),
  catalog: () => get<{ items: CatalogItem[] }>('/admin/catalog').then((r) => r.items),
  saveItem: (b: Partial<CatalogItem>) => request<{ item: CatalogItem }>('POST', '/admin/catalog', b).then((r) => r.item),
  deleteItem: (id: number) => request('DELETE', `/admin/catalog/${id}`),
  /** 2026-12-06: the item's picture (PNG / JPG / WebP up to 1 MB). */
  uploadItemImage: (id: number, file: Blob, name: string) => sendFile<{ image: number }>(`/admin/catalog/${id}/image`, file, name).then((r) => r.image),
  removeItemImage: (id: number) => request('DELETE', `/admin/catalog/${id}/image`),
  windows: () => get<{ windows: ChangeWindow[] }>('/admin/change-windows').then((r) => r.windows),
  saveWindow: (b: Partial<ChangeWindow>) => request<{ window: ChangeWindow }>('POST', '/admin/change-windows', b).then((r) => r.window),
  deleteWindow: (id: number) => request('DELETE', `/admin/change-windows/${id}`),
};
// ---------- v7 Phase 7: major incident, PIR, problems / KEDB ----------
export const declareMajor = (ticketId: number, b: { bridgeUrl?: string; note?: string }) => request<{ ticket: Ticket }>('POST', `/tickets/${ticketId}/major`, b);
export const standDownMajor = (ticketId: number, note?: string) => request('DELETE', `/tickets/${ticketId}/major`, { note });
export const majorUpdate = (ticketId: number, text: string) => request('POST', `/tickets/${ticketId}/major/update`, { text });
type MajorNotice = { text: string; at: string; by: string | null } | null;
export const majorNotice = (ticketId: number) => get<{ notice: MajorNotice }>(`/tickets/${ticketId}/major/notice`).then((r) => r.notice);
export const saveMajorNotice = (ticketId: number, text: string) => request<{ notice: MajorNotice }>('PUT', `/tickets/${ticketId}/major/notice`, { text }).then((r) => r.notice);
export const savePir = (ticketId: number, b: Partial<Omit<Pir, 'timeline' | 'correctiveActions' | 'preventiveActions'>> & { timeline?: string; correctiveActions?: string; preventiveActions?: string; reviewed?: boolean }) =>
  request<{ pir: Pir }>('PUT', `/tickets/${ticketId}/pir`, b).then((r) => r.pir);
export const linkProblem = (ticketId: number, problemId: number | null) => request('POST', `/tickets/${ticketId}/problem`, { problemId });
export const createProblemFrom = (ticketId: number, subject?: string) => request<{ problem: Ticket }>('POST', `/tickets/${ticketId}/problem`, { create: true, subject }).then((r) => r.problem);
export const saveKnownError = (ticketId: number, b: Partial<KnownError>) => request<{ knownError: KnownError }>('PUT', `/tickets/${ticketId}/known-error`, b).then((r) => r.knownError);
export const problemCandidates = () => get<{ items: ProblemCandidate[] }>('/problem-candidates').then((r) => r.items);
export const candidateToProblem = (id: number) => request<{ problem: Ticket }>('POST', `/problem-candidates/${id}/create`).then((r) => r.problem);
export const dismissCandidate = (id: number) => request('POST', `/problem-candidates/${id}/dismiss`);
export const duplicateHints = (q: { applicationId: number; subject?: string; tcode?: string; errorText?: string; serverName?: string }) =>
  get<{ items: DuplicateHint[] }>(`/duplicates${qs(Object.fromEntries(Object.entries(q).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])))}`).then((r) => r.items);
export const serviceHealth = () => get<ServiceHealth & { success: boolean }>('/service-health');

// ---------- Self-service (end users with the Requester role; routes/self.js) ----------
export interface SelfTicket {
  id: number; ref: string; subject: string; statusName: string; isResolved: boolean; isClosed: boolean; typeLabel: string; priorityLabel: string;
  category: string | null; function: string | null; deskName: string | null; applicationName: string | null; groupName: string | null; agentName: string | null;
  createdAt: string; updatedAt: string; firstResponseDueAt: string | null; resolutionDueAt: string | null; firstRespondedAt: string | null; resolvedAt: string | null;
  description?: string;
  /** 2026-12-05: the team waits for the requester; the requester may confirm the fix. */
  waitingOnYou?: boolean; canConfirm?: boolean; closedAt?: string | null;
}
export interface SelfMe { me: { name: string; email: string; role: string; isAgent: boolean }; apps: { id: number; code: string; name: string; workspaceName: string | null }[]; counts: { open: number; all: number }; helpdesk: { name: string; email?: string; phone?: string }; files?: { perFileMb: number; filesPerAction: number } | null }
export interface SelfNotice { id: number; text: string; at: string; affected: boolean }
export interface SelfFile { id: number; name: string; size: number; at: string }
export const selfMe = () => get<SelfMe>('/self/me');
export const selfTickets = (status: 'open' | 'closed' | '' = '') => get<{ items: SelfTicket[] }>(`/self/tickets${qs({ status: status || undefined })}`).then((r) => r.items);
export const selfTicket = (id: number) => get<{ ticket: SelfTicket; conversation: { id: number; mine: boolean; author: string; html: string; at: string }[]; files?: SelfFile[] }>(`/self/tickets/${id}`);
export const selfUpload = (id: number, file: Blob, name: string) => sendFile<{ attachment: { id: number; name: string; size: number } }>(`/self/tickets/${id}/attachments`, file, name).then((r) => r.attachment);
export const selfConfirm = (id: number) => request<{ closed: boolean }>('POST', `/self/tickets/${id}/confirm`);
export const selfNotices = () => get<{ items: SelfNotice[] }>('/self/notices').then((r) => r.items);
export const selfAffected = (id: number, details = '') => request<{ ticket: { id: number }; already?: boolean }>('POST', `/self/notices/${id}/affected`, { details }).then((r) => r.ticket);
export const selfArticle = (id: number) => get<{ article: { id: number; title: string; body: string; updatedAt: string } }>(`/self/articles/${id}`).then((r) => r.article);
export const selfArticleFeedback = (id: number, helpful: boolean) => request('POST', `/self/articles/${id}/feedback`, { helpful });
/** 2026-12-06: the service catalogue with pictures (portal-visible items of the desks open to requesters). */
export interface SelfCatalogItem extends PortalCatalogItem { recordClass: string; deskName: string | null }
export const selfCatalog = () => get<{ items: SelfCatalogItem[] }>('/self/catalog').then((r) => r.items);
/** 2026-12-06 (7.17): the assets handed over to me. */
export const selfAssets = () => get<{ items: SelfAsset[]; past: SelfAsset[]; ready: boolean }>('/self/assets');
export const selfAcknowledgeAsset = (id: number) => request<{ already: boolean }>('POST', `/self/assets/${id}/acknowledge`);
export const selfCreate = (b: { subject: string; description: string; recordClass?: string; applicationId?: number | null; phone?: string; catalogItemId?: number; catalogAnswers?: Record<string, string | boolean>; managerEmail?: string; assetId?: number }) =>
  request<{ ticket: { id: number; ref: string; subject: string; typeLabel: string; priorityLabel: string; deskName: string | null; groupName: string | null; resolutionDueAt: string | null; firstResponseDueAt: string | null } }>('POST', '/self/tickets', b).then((r) => r.ticket);
export const selfReply = (id: number, text: string) => request('POST', `/self/tickets/${id}/reply`, { text });
export const selfSuggest = (subject: string, description = '') =>
  get<{ suggestion: { deskName: string | null; category: string; function: string | null; typeLabel: string | null } | null }>(`/self/suggest${qs({ subject, description: description.slice(0, 500) || undefined })}`).then((r) => r.suggestion);
export const selfArticles = (q: string) => get<{ items: { id: number; title: string; excerpt: string }[] }>(`/self/articles${qs({ q })}`).then((r) => r.items);

// 7.16 intake: what the intake classifier would set for a subject / description (the same engine classifies mail).
export interface ClassSuggestion {
  workspaceId: number; applicationId: number; workspaceName: string | null; applicationName: string | null;
  category: string; function: string | null; item: string | null; type: string | null; recordClass: string | null; groupId: number | null;
  categoryConfidence: number; subConfidence: number; itemConfidence: number; confidence: number;
}
export const suggestClassification = (q: { subject: string; description?: string; applicationId?: number | null }) =>
  get<{ suggestion: { best: ClassSuggestion; alternatives: ClassSuggestion[]; threshold: number; corpus: number } | null }>(
    `/tickets/suggest${qs({ subject: q.subject, description: (q.description ?? '').slice(0, 500) || undefined, applicationId: q.applicationId ?? undefined })}`,
  ).then((r) => r.suggestion);

// ---------- v7 Phase 8: S/4HANA Programme ----------
export const saveProgram = (ticketId: number, b: Partial<ProgramDetails>) => request<{ program: ProgramDetails }>('PUT', `/tickets/${ticketId}/program`, b).then((r) => r.program);
export const programOverview = (days = 30, testCycle?: string) => get<ProgramOverview & { success: boolean }>(`/program/overview${qs({ days: String(days), ...(testCycle ? { testCycle } : {}) })}`);

// ---------- v7 Phase 9: integrations, desk analytics ----------
export const integrationsAdmin = {
  overview: () => get<IntegrationsOverview & { success: boolean }>('/admin/integrations'),
  save: (key: string, b: Record<string, unknown>) => request('PUT', `/admin/integrations/${key}`, b),
  rotate: (key: string) => request<{ secret: string }>('POST', `/admin/integrations/${key}/rotate`).then((r) => r.secret),
  saveSource: (b: Record<string, unknown>) => request<{ id: number; token: string | null }>('POST', '/admin/integrations/monitoring/sources', b),
  rotateSource: (id: number) => request<{ token: string }>('POST', `/admin/integrations/monitoring/sources/${id}/rotate`).then((r) => r.token),
  solman: (rows: string[][], mapping: Record<string, string>, dryRun: boolean) => request<SolmanResult>('POST', '/admin/integrations/solman/import', { rows, mapping, dryRun }),
};
export const deskAnalytics = (days: number) => get<DeskAnalytics & { success: boolean }>(`/analytics/desks${qs({ days: String(days) })}`);

// ITSM support model (migration 7.11): Admin > Support model, support vendor / escalation on a ticket, vendor scorecard.
export const supportAdmin = {
  get: () => get<SupportModelData & { success: boolean }>('/admin/support-model'),
  save: (b: Record<string, unknown>) => request<{ moved: number }>('PUT', '/admin/support-model', b),
  savePartner: (b: Record<string, unknown>) => request<{ id: number }>('POST', '/admin/support-partners', b),
  saveContact: (b: Record<string, unknown>) => request<{ id: number }>('POST', '/admin/escalation-contacts', b),
  deleteContact: (id: number) => request('DELETE', `/admin/escalation-contacts/${id}`),
};
export const getEscalations = (ticketId: number) => get<{ items: TicketEscalation[] }>(`/tickets/${ticketId}/escalations`).then((r) => r.items);
export const escalateTicket = (ticketId: number, reason: string) => request<{ level: number; notified: string[] }>('POST', `/tickets/${ticketId}/escalate`, { reason });
export const setSupportVendor = (ticketId: number, supportPartnerId: number | null) => request('PUT', `/tickets/${ticketId}/support-vendor`, { supportPartnerId });
export const vendorScorecard = (days: number) => get<{ items: VendorScore[] }>(`/analytics/vendors${qs({ days: String(days) })}`).then((r) => r.items);
// Admin > Ticket migration.
export const migrationTemplate = (kind: MigrationKind) => get<{ template: MigrationTemplate }>(`/admin/migration/${kind}/template`).then((r) => r.template);
export const migrationImport = (kind: MigrationKind, rows: string[][], dryRun: boolean, slaFrom: 'import' | 'logged', cut: { cutoff?: string; prefix?: string } = {}) =>
  request<MigrationResult>('POST', `/admin/migration/${kind}/import`, { rows, dryRun, slaFrom, cutoff: cut.cutoff || null, prefix: cut.prefix ?? '' });
export const migrationBatches = () => get<{ batches: MigrationBatch[] }>('/admin/migration/batches').then((r) => r.batches);
export const migrationUndo = (batch: string) => request<{ trashed: number }>('POST', `/admin/migration/batches/${encodeURIComponent(batch)}/undo`, {});

// Configuration management (CMDB, 7.12) and the ITSM overview.
export const cmdbApi = {
  list: (q: Record<string, string>) => get<CmdbList>(`/cmdb${qs(q)}`),
  get: (id: number) => get<CiDetail>(`/cmdb/${id}`),
  save: (b: Record<string, unknown>) => request<{ id: number }>('POST', '/cmdb', b),
  verify: (id: number) => request('POST', `/cmdb/${id}/verify`),
  relate: (id: number, toId: number, kind: string) => request('POST', `/cmdb/${id}/relations`, { toId, kind }),
  unrelate: (id: number, relId: number) => request('DELETE', `/cmdb/${id}/relations/${relId}`),
  importRows: (rows: Record<string, string>[], dryRun: boolean) => request<{ dryRun: boolean; total: number; added: number; updated: number; errors: { line: number; code: string | null; error: string }[] }>('POST', '/cmdb/import', { rows, dryRun }),
  search: (q: string) => get<{ items: CiRef[] }>(`/cmdb/search${qs({ q })}`).then((r) => r.items),
  forTicket: (ticketId: number) => get<{ linked: CiRef[]; suggestions: CiRef[]; ready: boolean }>(`/tickets/${ticketId}/cis`),
  link: (ticketId: number, ciId: number) => request('POST', `/tickets/${ticketId}/cis`, { ciId }),
  unlink: (ticketId: number, ciId: number) => request('DELETE', `/tickets/${ticketId}/cis/${ciId}`),
};
/** 2026-12-06 asset management (migration 7.17): receive stock, hand over / transfer / return, who has what, reports. */
export const assetsApi = {
  settings: () => get<AssetSettings>('/assets/settings'),
  saveSettings: (tagPrefix: string) => request<{ tagPrefix: string }>('PUT', '/assets/settings', { tagPrefix }),
  receive: (b: Record<string, unknown>) => request<{ count: number; items: { id: number; code: string; serialNo: string | null }[] }>('POST', '/cmdb/receive', b),
  assign: (id: number, b: Record<string, unknown>) => request<{ assignmentId: number; code: string; from: string | null }>('POST', `/cmdb/${id}/assign`, b),
  giveBack: (id: number, b: Record<string, unknown>) => request<{ code: string; status: string }>('POST', `/cmdb/${id}/return`, b),
  people: (q: Record<string, string>) => get<{ items: AssetPersonRow[]; departments: string[]; companies: string[] }>(`/assets/people${qs(q)}`),
  person: (key: string) => get<AssetPersonDetail>(`/assets/person${qs({ key })}`),
  summary: () => get<AssetSummary>('/assets/summary'),
  handovers: (q: Record<string, string>) => get<{ from: string; to: string; items: AssetAssignment[] }>(`/assets/handovers${qs(q)}`),
};
export const itsmOverview = () => get<ItsmOverviewData>('/itsm/overview');
/** 2026-12-06 public portal screen: open / closed, approved partners. */
export const portalAdmin = {
  get: (p: { q?: string; type?: string; status?: string; page?: number; all?: boolean } = {}) => {
    const qs = new URLSearchParams();
    if (p.q) qs.set('q', p.q);
    if (p.type) qs.set('type', p.type);
    if (p.status) qs.set('status', p.status);
    if (p.page && p.page > 1) qs.set('page', String(p.page));
    if (p.all) qs.set('all', '1');
    const s = qs.toString();
    return get<PortalAdminData>(`/portal-admin${s ? `?${s}` : ''}`);
  },
  importRows: (rows: Record<string, unknown>[], dryRun: boolean) => request<PortalImportResult>('POST', '/portal-admin/import', { rows, dryRun }),
  save: (b: { enabled?: boolean; access?: 'open' | 'approved' }) => request('PUT', '/portal-admin/settings', b),
  add: (b: { kind: 'email' | 'domain'; value: string; company?: string; note?: string; validTo?: string | null; partnerType?: string; personName?: string; mobile?: string; distributorCode?: string }) => request<{ id: number }>('POST', '/portal-admin/access', b),
  update: (id: number, b: { active?: boolean; validTo?: string | null; company?: string; note?: string }) => request('PATCH', `/portal-admin/access/${id}`, b),
  remove: (id: number) => request('DELETE', `/portal-admin/access/${id}`),
};

export const publicApproval = (token: string) => get<{ approval: PublicApproval }>(`/portal/approval/${encodeURIComponent(token)}`).then((r) => r.approval);
export const publicDecide = (token: string, decision: string, comment: string) => request('POST', `/portal/approval/${encodeURIComponent(token)}`, { decision, comment });

export type { ActivityItem };
