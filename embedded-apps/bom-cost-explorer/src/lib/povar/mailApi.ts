'use client';
/**
 * Daily Variance check mail (hub backend, backend/povarMail.js) at <access api>/me/povar-mail: the mail rules (plants, To, Cc, threshold), a manual
 * "send now" and the run log. The 09:00 job itself runs on the server. Costing Cockpit Admin only (checked by the server).
 */
import { HUB_TOKEN_KEY } from '../client/session';

export interface MailRun { run_day: string; trigger: string; status: string; receipts: number | null; flagged: number | null; error: string | null; at: string }
export interface MailRule {
  id: string; name: string; plants: string[]; to_list: string[]; cc_list: string[]; threshold: string | number; direction: 'both' | 'costlier' | 'cheaper';
  basis: 'either' | 'mbew' | 'ck'; active: boolean; updated_by: string; updated_at: string; last_run: MailRun | null;
}
export interface RunRow extends MailRun { id: string; rule_id: string; name: string | null; recipients: number | null; ms: number | null; by_user: string | null }
export interface RuleInput { name: string; plants: string[]; to: string[]; cc: string[]; threshold: number; direction: MailRule['direction']; basis: MailRule['basis']; active: boolean }

function base(): string {
  const env = process.env.NEXT_PUBLIC_ACCESS_API_URL;
  if (env) return env.replace(/\/+$/, '');
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  return `https://audit-capa-api.emamiapps.in${host.includes('dev') || host === 'localhost' ? '/dev-api/api' : '/api'}`;
}

async function call<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let token = '';
  try { token = localStorage.getItem(HUB_TOKEN_KEY) || ''; } catch { /* storage blocked */ }
  let res: Response;
  try {
    res = await fetch(`${base()}/me/povar-mail${path}`, { method: init.method ?? 'GET', headers: { ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: init.body !== undefined ? JSON.stringify(init.body) : undefined, cache: 'no-store' });
  } catch {
    throw new Error('The mail service could not be reached. Check the network and try again.');
  }
  const j = (await res.json().catch(() => ({}))) as T & { success?: boolean; error?: string };
  if (!res.ok || j.success === false) throw new Error(j.error || `Request failed (HTTP ${res.status}).`);
  return j;
}

export const mailApi = {
  rules: () => call<{ rules: MailRule[]; system: string; sendAt: string; scheduler: boolean }>('/rules'),
  create: (r: RuleInput) => call<{ id: string }>('/rules', { method: 'POST', body: r }),
  update: (id: string, r: RuleInput) => call<object>(`/rules/${encodeURIComponent(id)}`, { method: 'PUT', body: r }),
  remove: (id: string) => call<object>(`/rules/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  sendNow: (id: string) => call<{ message: string }>(`/rules/${encodeURIComponent(id)}/send-now`, { method: 'POST', body: {} }),
  runs: (limit = 20) => call<{ runs: RunRow[] }>(`/runs?limit=${limit}`),
};
