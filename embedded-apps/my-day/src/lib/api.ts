// Client of My Day. Live: every call goes to the Emami Apps backend (backend/myDay.js, <api>/me/my-day), which checks the
// hub session and the grant, and talks to Microsoft as the person who connected their own Outlook. The browser never
// holds a Microsoft token. Demo (?demo=1): sample data in the browser, to look at the screen without a connection.
import { demoStatus, demoSummary } from './demo';
import type { Status, Summary } from './types';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const HUB_TOKEN_KEY = 'emami_apps_session_token';

export const isDemo = (): boolean => {
  try { return new URLSearchParams(window.location.search).get('demo') === '1'; } catch { return false; }
};

function apiBase(): string {
  const env = process.env.NEXT_PUBLIC_MYDAY_API_BASE;
  if (env) return env.replace(/\/+$/, '');
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  return `https://audit-capa-api.emamiapps.in${host.includes('dev') || host === 'localhost' ? '/dev-api/api' : '/api'}/me/my-day`;
}
function hubToken(): string {
  try { return window.localStorage.getItem(HUB_TOKEN_KEY) || ''; } catch { return ''; }
}

async function http<T>(path: string, method = 'GET'): Promise<T> {
  const token = hubToken();
  let res: Response;
  try {
    res = await fetch(`${apiBase()}${path}`, {
      method,
      headers: { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(0, 'The Emami Apps server cannot be reached. Check your connection and try again.');
  }
  const text = await res.text();
  let body: { error?: string } & Record<string, unknown> = {};
  try { body = text ? JSON.parse(text) : {}; } catch { /* not JSON */ }
  if (!res.ok) throw new ApiError(res.status, (typeof body.error === 'string' && body.error) || res.statusText || `HTTP ${res.status}`);
  return body as T;
}

export const api = {
  status: (): Promise<Status> => (isDemo() ? Promise.resolve(demoStatus) : http<Status>('/status')),
  summary: (days: number): Promise<Summary> => (isDemo() ? Promise.resolve(demoSummary()) : http<Summary>(`/summary?days=${days}`)),
  connect: async (): Promise<void> => {
    if (isDemo()) throw new ApiError(400, 'This is the sample view. Open My Day without ?demo=1 to connect your Outlook.');
    const { url } = await http<{ url: string }>('/connect', 'POST');
    window.location.assign(url);
  },
  disconnect: (): Promise<{ ok: boolean }> => (isDemo() ? Promise.resolve({ ok: true }) : http<{ ok: boolean }>('/disconnect', 'POST')),
};
