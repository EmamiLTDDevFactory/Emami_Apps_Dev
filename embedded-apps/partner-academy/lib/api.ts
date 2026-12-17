import type { Activity, AdminMe, AssignmentRow, Bootstrap, Config, LearnerHome, Launch, Master, PublicConfig } from './types';
import type { Analytics, Announcement, LearnerContent, LessonContent, Level, QuizContent, QuizResult } from './types';
import type { AdminRole, RoleCandidate, RolesData } from './types';

/**
 * The academy's only way to its data: the Emami Apps backend (backend/partnerAcademy, <api>/me/partner-academy).
 * Admin calls carry the Emami Apps (hub) session token; learner calls carry the academy's own learner token, which the
 * backend issues after the emailed one-time code. Nothing is stored in the browser except those tokens.
 */
const HUB_TOKEN_KEY = 'emami_apps_session_token';
const LEARNER_KEY = 'pa_learner_token';

export function apiBase(): string {
  const env = process.env.NEXT_PUBLIC_PA_API_BASE;
  if (env) return env.replace(/\/+$/, '');
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  return `https://audit-capa-api.emamiapps.in${host.includes('dev') || host === 'localhost' || host === '127.0.0.1' ? '/dev-api/api' : '/api'}/me/partner-academy`;
}
export const apiOrigin = () => new URL(apiBase()).origin;

export function hubToken(): string {
  try { return window.localStorage.getItem(HUB_TOKEN_KEY) || ''; } catch { return ''; }
}
export function hubEmail(): string {
  try { return window.localStorage.getItem('emami_apps_user_email') || ''; } catch { return ''; }
}
export function learnerToken(): string {
  try { return window.sessionStorage.getItem(LEARNER_KEY) || window.localStorage.getItem(LEARNER_KEY) || ''; } catch { return ''; }
}
export function setLearnerToken(token: string, remember: boolean) {
  try {
    window.sessionStorage.removeItem(LEARNER_KEY);
    window.localStorage.removeItem(LEARNER_KEY);
    if (token) (remember ? window.localStorage : window.sessionStorage).setItem(LEARNER_KEY, token);
  } catch { /* storage blocked */ }
}

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
type Auth = 'hub' | 'learner' | 'none' | { bearer: string };

async function call<T>(path: string, opts: { method?: string; body?: unknown; auth?: Auth } = {}): Promise<T> {
  const { method = 'GET', body, auth = 'hub' } = opts;
  const token = auth === 'hub' ? hubToken() : auth === 'learner' ? learnerToken() : auth === 'none' ? '' : auth.bearer;
  let res: Response;
  try {
    res = await fetch(`${apiBase()}${path}`, {
      method,
      headers: { Accept: 'application/json', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new ApiError('Could not reach the Academy service. Check your internet connection and try again.', 0);
  }
  const text = await res.text();
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!res.ok) {
    const msg = data && typeof data === 'object' && typeof (data as { error?: unknown }).error === 'string' ? (data as { error: string }).error : `Request failed (${res.status}).`;
    throw new ApiError(msg, res.status);
  }
  return data as T;
}
export const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

// ---------------- public / sign-in
export const publicConfig = () => call<PublicConfig>('/public/config', { auth: 'none' });
export const requestCode = (email: string) => call<{ ok: boolean; message: string; testCode?: string; hint?: string }>('/auth/request-code', { method: 'POST', body: { email }, auth: 'none' });
export const verifyCode = (email: string, code: string) => call<{ token: string; name: string; email: string }>('/auth/verify', { method: 'POST', body: { email, code }, auth: 'none' });
export const register = (b: { name: string; email: string; phone: string; orgId: string; spocId: string; consent: boolean }) => call<{ ok: boolean; status: string; message: string }>('/auth/register', { method: 'POST', body: b, auth: 'none' });
export const verifyCertificate = (id: string) => call<{ valid: boolean; id?: string; name?: string; course?: string; organisation?: string; issuedAt?: string }>(`/public/verify/${encodeURIComponent(id)}`, { auth: 'none' });

// ---------------- learner
export const learnerHome = (auth: Auth = 'learner') => call<LearnerHome>('/learner/me', { auth });
export const launchModule = (courseId: string, moduleId: string, auth: Auth = 'learner') => call<Launch>('/learner/launch', { method: 'POST', body: { courseId, moduleId }, auth });
export const saveProfile = (phone: string) => call<{ ok: boolean; phone: string }>('/learner/profile', { method: 'PUT', body: { phone }, auth: 'learner' });

// ---------------- admin
export const adminMe = () => call<AdminMe>('/admin/me');
export const bootstrap = () => call<Bootstrap>('/admin/bootstrap');
export const overview = () => call<{ today: string; rows: AssignmentRow[] }>('/admin/overview');
export const activity = () => call<{ items: Activity[]; activeLearners7d: number }>('/admin/activity');
export const assignmentDetail = (learnerId: string, courseId: string) => call<{ modules: { id: string; title: string; type: string; status: string; score: number | null; totalSec: number; launches: number; firstLaunch: string | null; lastAccess: string | null; completedAt: string | null; interactions: { id: string; type: string; response: string; result: string; description: string }[] }[] }>(`/admin/detail/${encodeURIComponent(learnerId)}/${encodeURIComponent(courseId)}`);

export type LearnerInput = { name: string; email: string; phone: string; orgId: string; spocId: string; status: string; joinDate?: string; note?: string };
export const addLearner = (b: LearnerInput) => call<{ id: string }>('/admin/learners', { method: 'POST', body: b });
export const editLearner = (id: string, b: LearnerInput) => call<{ id: string }>(`/admin/learners/${encodeURIComponent(id)}`, { method: 'PUT', body: b });
export const deleteLearner = (id: string) => call<{ ok: boolean }>(`/admin/learners/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const setLearnerStatus = (ids: string[], status: 'active' | 'inactive' | 'rejected') => call<{ updated: number }>('/admin/learners/status', { method: 'POST', body: { ids, status } });
export type ImportRow = { name: string; email: string; phone: string; org: string; spoc: string };
export type ImportResult = { row: number; name: string; email: string; action: 'add' | 'update' | 'error'; error: string };
export const importLearners = (rows: ImportRow[], dryRun: boolean) => call<{ results: ImportResult[]; added?: number; updated?: number }>('/admin/learners/import', { method: 'POST', body: { rows, dryRun } });
export const viewAs = (id: string) => call<{ token: string; name: string; email: string }>(`/admin/learners/${encodeURIComponent(id)}/view-as`, { method: 'POST', body: {} });

export const saveCourse = (b: { id?: string; title: string; category: string; description: string; modules: string[]; sequential: boolean; color?: string }) =>
  b.id ? call<{ id: string }>(`/admin/courses/${encodeURIComponent(b.id)}`, { method: 'PUT', body: b }) : call<{ id: string }>('/admin/courses', { method: 'POST', body: b });
export const deleteCourse = (id: string) => call<{ ok: boolean }>(`/admin/courses/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const editModule = (id: string, b: { title: string; mastery: number | null | ''; durationMin: number | null | ''; noSkip: boolean }) => call<{ ok: boolean }>(`/admin/modules/${encodeURIComponent(id)}`, { method: 'PUT', body: b });
export const deleteModule = (id: string) => call<{ ok: boolean }>(`/admin/modules/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const previewModule = (moduleId: string) => call<Launch>('/admin/preview', { method: 'POST', body: { moduleId } });

/** Chunked upload (works behind any proxy body limit), then the server unpacks and checks the package. */
export async function uploadModule(file: File, meta: { title?: string; mastery?: number | ''; durationMin?: number | ''; noSkip?: boolean; replaceModuleId?: string }, onProgress: (pct: number, phase: string) => void) {
  const init = await call<{ id: string; chunkSize: number }>('/admin/uploads', { method: 'POST', body: { fileName: file.name, size: file.size } });
  let offset = 0;
  while (offset < file.size) {
    const part = file.slice(offset, offset + init.chunkSize);
    let attempt = 0;
    for (;;) {
      try {
        const res = await fetch(`${apiBase()}/admin/uploads/${init.id}?offset=${offset}`, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream', Authorization: `Bearer ${hubToken()}` }, body: part });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new ApiError(j.error || `Upload failed (${res.status}).`, res.status);
        offset = j.received;
        break;
      } catch (e) {
        attempt += 1;
        if (attempt >= 4 || (e instanceof ApiError && e.status >= 400 && e.status < 500)) throw e;
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }
    onProgress(Math.round((offset / file.size) * 100), 'Uploading');
  }
  onProgress(100, file.name.toLowerCase().endsWith('.zip') ? 'Unpacking and checking the SCORM package' : 'Saving the video');
  return call<{ id: string; title: string; type: string; version: string | null; mastery: number | null; launch: string }>('/admin/modules', { method: 'POST', body: { uploadId: init.id, ...meta } });
}

export const assignCourse = (b: { courseId: string; learnerIds?: string[]; allActive?: boolean; due: string | null; updateDue?: boolean }) => call<{ added: number; total: number }>('/admin/assignments', { method: 'POST', body: b });
export const changeDue = (items: { learnerId: string; courseId: string }[], due: string | null) => call<{ updated: number }>('/admin/assignments', { method: 'PUT', body: { items, due } });
export const removeAssignments = (items: { learnerId: string; courseId: string }[]) => call<{ removed: number }>('/admin/assignments/remove', { method: 'POST', body: { items } });
export const resetProgress = (learnerId: string, courseId: string) => call<{ ok: boolean }>('/admin/assignments/reset', { method: 'POST', body: { learnerId, courseId } });
export const sendReminders = (items: { learnerId: string; courseId: string }[] | null, auto = false) => call<{ sent: number; skipped: number; failed: number; checked: number }>('/admin/reminders', { method: 'POST', body: { items, auto } });

export const saveConfig = (c: Partial<Config> & { applyAnnual?: boolean }) => call<{ config: Config; enrolled: number }>('/admin/config', { method: 'PUT', body: c });
export const saveMaster = (kind: keyof Master, b: Record<string, unknown>) => call<{ id: string; master: Master }>(`/admin/master/${kind}`, { method: 'POST', body: b });
export type MasterImport = {
  dept: { row: number; name: string; active: string }[];
  ptype: { row: number; name: string; active: string }[];
  spoc: { row: number; name: string; dept: string; email: string; phone: string; active: string }[];
  org: { row: number; name: string; ptype: string; domains: string; active: string }[];
};
export type MasterImportResult = { kind: keyof Master; row: number; name: string; action: 'add' | 'update' | 'same' | 'error'; error: string };
export const importMaster = (rows: MasterImport, dryRun: boolean) =>
  call<{ results: MasterImportResult[]; saved: boolean; added?: number; updated?: number; master?: Master }>('/admin/master/import', { method: 'POST', body: { ...rows, dryRun } });
export const outbox = () => call<{ id: number; to_addr: string; cc: string | null; subject: string; kind: string; status: string; error: string | null; created_at: string }[]>('/admin/outbox');
export const auditLog = () => call<{ id: number; at: string; actor: string; action: string; target: string | null; detail: Record<string, unknown> }[]>('/admin/audit');
export type ModuleReportRow = { learnerId: string; name: string; email: string; orgId: string | null; courseId: string; course: string; no: number; module: string; type: string; status: string; score: number | null; totalSec: number; launches: number; firstLaunch: string | null; lastAccess: string | null; completedAt: string | null };
export const moduleReport = () => call<ModuleReportRow[]>('/admin/module-report');

// ---------------- pro: native content, catalog, gamification, announcements, analytics, demo
export const coverUrl = (cover: string | null | undefined) => (cover ? `${apiBase()}${cover}` : '');
export const learnerContent = (courseId: string, moduleId: string, auth: Auth = 'learner') =>
  call<LearnerContent>(`/learner/content?courseId=${encodeURIComponent(courseId)}&moduleId=${encodeURIComponent(moduleId)}`, { auth });
export const completeModule = (courseId: string, moduleId: string, sec: number, auth: Auth = 'learner') =>
  call<{ status: string; courseDone: string[]; preview: boolean }>('/learner/complete', { method: 'POST', body: { courseId, moduleId, sec }, auth });
export const submitQuiz = (courseId: string, moduleId: string, answers: Record<string, string[]>, sec: number, auth: Auth = 'learner') =>
  call<QuizResult>('/learner/quiz', { method: 'POST', body: { courseId, moduleId, answers, sec }, auth });
export const enroll = (courseId: string, auth: Auth = 'learner') => call<{ ok: boolean }>('/learner/enroll', { method: 'POST', body: { courseId }, auth });
export const rateCourse = (courseId: string, stars: number, comment: string, auth: Auth = 'learner') =>
  call<{ ok: boolean }>('/learner/rate', { method: 'POST', body: { courseId, stars, comment }, auth });

export const createNativeModule = (b: { type: 'lesson' | 'quiz'; title: string; description: string; durationMin: number | null; content: LessonContent | QuizContent }) =>
  call<{ id: string }>('/admin/modules/native', { method: 'POST', body: b });
export const saveModuleContent = (id: string, b: { title: string; description: string; durationMin: number | null; content: LessonContent | QuizContent }) =>
  call<{ ok: boolean; rev: number }>(`/admin/modules/${encodeURIComponent(id)}/content`, { method: 'PUT', body: b });
export const saveCourseMeta = (id: string, b: { catalog: boolean; objectives: string[]; level: Level | null }) =>
  call<{ ok: boolean }>(`/admin/courses/${encodeURIComponent(id)}/meta`, { method: 'PUT', body: b });
export async function uploadCover(courseId: string, file: File) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Choose a PNG, JPG or WebP image.');
  if (file.size > 3 * 1024 * 1024) throw new Error('The image must be 3 MB or smaller.');
  const res = await fetch(`${apiBase()}/admin/courses/${encodeURIComponent(courseId)}/cover`, {
    method: 'PUT', headers: { Authorization: `Bearer ${hubToken()}`, 'Content-Type': file.type }, body: file,
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((j as { error?: string }).error || `Upload failed (${res.status}).`);
  return j as { cover: string };
}
export const removeCover = (courseId: string) => call<{ ok: boolean }>(`/admin/courses/${encodeURIComponent(courseId)}/cover`, { method: 'DELETE' });
export const announcements = () => call<Announcement[]>('/admin/announcements');
export const saveAnnouncement = (b: Partial<Announcement> & { title: string; body: string }) => call<{ id: string }>('/admin/announcements', { method: 'POST', body: b });
export const deleteAnnouncement = (id: string) => call<{ ok: boolean }>(`/admin/announcements/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const roles = () => call<RolesData>('/admin/roles');
export const roleCandidates = (q: string) => call<{ users: RoleCandidate[] }>(`/admin/roles/candidates?q=${encodeURIComponent(q)}`);
export const setRole = (email: string, role: AdminRole) => call<{ ok: boolean; role: AdminRole }>(`/admin/roles/${encodeURIComponent(email)}`, { method: 'PUT', body: { role } });
export const revokeRole = (email: string) => call<{ ok: boolean }>(`/admin/roles/${encodeURIComponent(email)}`, { method: 'DELETE' });
export const analytics = () => call<Analytics>('/admin/analytics');
export const seedDemo = () => call<{ learners: number; courses: number; modules: number }>('/admin/demo/seed', { method: 'POST', body: {} });
export const clearDemo = () => call<{ removed: number }>('/admin/demo/clear', { method: 'POST', body: {} });
