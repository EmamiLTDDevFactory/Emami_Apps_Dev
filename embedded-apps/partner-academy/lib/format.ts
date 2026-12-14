import type { CourseStatus, ModuleStatus } from './types';

export function fmtDate(d: string | null | undefined): string {
  if (!d) return '—';
  const s = String(d);
  const dt = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00:00`) : new Date(s);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}
export function fmtDateTime(d: string | null | undefined): string {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '—';
  return `${dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}, ${dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}
export function ago(d: string | null | undefined): string {
  if (!d) return '—';
  const s = Math.max(0, (Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(d);
}
export function fmtDuration(sec: number | null | undefined): string {
  const s = Math.round(Number(sec || 0));
  if (!s) return '—';
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h) return `${h} h ${m} min`;
  if (m) return `${m} min`;
  return `${s} s`;
}
export function fmtSize(b: number): string {
  if (!b) return '—';
  if (b < 1024 * 1024) return `${Math.max(1, Math.round(b / 1024))} KB`;
  if (b < 1024 * 1024 * 1024) return `${(b / 1048576).toFixed(1)} MB`;
  return `${(b / 1073741824).toFixed(2)} GB`;
}
export function todayYmd(): string {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export function addDaysYmd(ymd: string, n: number): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('') || '?';

export const COURSE_STATUS: Record<CourseStatus, { label: string; cls: string }> = {
  not_started: { label: 'Not started', cls: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200' },
  in_progress: { label: 'In progress', cls: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200' },
  completed: { label: 'Completed', cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  passed: { label: 'Passed', cls: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' },
  failed: { label: 'Failed', cls: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' },
};
export const MODULE_STATUS: Record<ModuleStatus, { label: string; cls: string }> = {
  not_attempted: { label: 'Not started', cls: 'bg-slate-100 text-slate-600' },
  incomplete: { label: 'In progress', cls: 'bg-sky-50 text-sky-700' },
  completed: { label: 'Completed', cls: 'bg-emerald-50 text-emerald-700' },
  passed: { label: 'Passed', cls: 'bg-emerald-50 text-emerald-700' },
  failed: { label: 'Failed', cls: 'bg-rose-50 text-rose-700' },
};
export const isDone = (s: string) => s === 'completed' || s === 'passed';

/** Course accent colours (course.color). */
export const COURSE_COLORS: Record<string, { from: string; to: string; soft: string; text: string }> = {
  indigo: { from: '#4338CA', to: '#6366F1', soft: '#EEF0FB', text: '#3730A3' },
  violet: { from: '#6D28D9', to: '#A855F7', soft: '#F3EEFD', text: '#5B21B6' },
  teal: { from: '#0F766E', to: '#14B8A6', soft: '#E9F8F6', text: '#0F766E' },
  orange: { from: '#EA580C', to: '#F59E0B', soft: '#FFF3E8', text: '#C2410C' },
  rose: { from: '#BE123C', to: '#F43F5E', soft: '#FDECEF', text: '#BE123C' },
  sky: { from: '#0369A1', to: '#38BDF8', soft: '#E8F5FC', text: '#0369A1' },
  emerald: { from: '#047857', to: '#10B981', soft: '#E8F7F0', text: '#047857' },
  amber: { from: '#B45309', to: '#FBBF24', soft: '#FEF6E4', text: '#B45309' },
};
export const colorOf = (c: string | null | undefined) => COURSE_COLORS[c || 'indigo'] || COURSE_COLORS.indigo;
