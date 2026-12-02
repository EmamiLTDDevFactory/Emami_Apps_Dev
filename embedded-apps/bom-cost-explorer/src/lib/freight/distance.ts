'use client';
/**
 * Freight analysis > PO view: road km between the MIGO "From" and "To" places of a goods receipt (MIGO_BADI_EXAMP2 ZZDESTI_FROM / ZZDESTI_TO).
 * SAP has no distance for these typed place names; the hub backend (backend/routeDistance.js) works it out once per pair from OpenStreetMap
 * (place centres, road route) and keeps it. Indicative, not the LR / e-way bill distance. Read only.
 */
import { HUB_TOKEN_KEY } from '../client/session';
import { migoKey, type MigoDoc, type MigoRow } from './migo';

export type DistStatus = 'ok' | 'same' | 'unknown' | 'pending';
export interface Dist { km: number | null; status: DistStatus }

/** "  bhiwandi " -> "BHIWANDI" (same rule as the server) */
export const placeKey = (v: unknown) => String(v ?? '').toUpperCase().replace(/\s+/g, ' ').trim();
export const distKey = (from: unknown, to: unknown) => { const a = placeKey(from), b = placeKey(to); return a <= b ? `${a}|${b}` : `${b}|${a}`; };

/** distinct From / To pairs of the MIGO rows (both given) */
export function migoPairs(rows: Iterable<MigoRow>): { from: string; to: string }[] {
  const m = new Map<string, { from: string; to: string }>();
  for (const r of rows) {
    const from = placeKey(r.DestiFrom), to = placeKey(r.DestiTo);
    if (from && to && !m.has(distKey(from, to))) m.set(distKey(from, to), { from, to });
  }
  return [...m.values()];
}

/** The distance(s) of a PO line: one per goods receipt document that has both places, distinct, as text ("2,538 km", "0 km (same place)"). */
export function lineDistances(docs: MigoDoc[] | undefined, migo: Map<string, MigoRow>, dist: Map<string, Dist>): { text: string[]; pending: boolean } {
  const text: string[] = [];
  let pending = false;
  for (const d of docs ?? []) {
    const r = migo.get(migoKey(d.doc, d.year));
    if (!r || !placeKey(r.DestiFrom) || !placeKey(r.DestiTo)) continue;
    const v = dist.get(distKey(r.DestiFrom, r.DestiTo));
    if (!v || v.status === 'pending') { pending = true; continue; }
    const t = v.status === 'same' ? '0 km (same place)' : v.km !== null ? `${Math.round(v.km).toLocaleString('en-IN')} km` : 'not found';
    if (!text.includes(t)) text.push(t);
  }
  return { text, pending };
}

function base(): string {
  const env = process.env.NEXT_PUBLIC_ACCESS_API_URL;
  if (env) return env.replace(/\/+$/, '');
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  return `https://audit-capa-api.emamiapps.in${host.includes('dev') || host === 'localhost' ? '/dev-api/api' : '/api'}`;
}

/** One request to the hub backend; pairs it could not work out yet come back 'pending' (ask again). */
export async function fetchDistances(pairs: { from: string; to: string }[], signal?: AbortSignal): Promise<Map<string, Dist>> {
  let token = '';
  try { token = localStorage.getItem(HUB_TOKEN_KEY) || ''; } catch { /* storage blocked */ }
  const res = await fetch(`${base()}/me/route-distance`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ pairs: pairs.slice(0, 200) }), cache: 'no-store', signal });
  const j = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string; results?: { from: string; to: string; km: number | null; status: DistStatus }[] };
  if (!res.ok || j.success === false) throw new Error(j.error || `Distances could not be read (HTTP ${res.status}).`);
  const out = new Map<string, Dist>();
  for (const r of j.results ?? []) out.set(distKey(r.from, r.to), { km: r.km, status: r.status });
  return out;
}

/** The one road distance of a PO line (km > 0) for a per-km figure; null with the reason when there is none, it is 0, or its receipts went different routes. */
export function lineKm(docs: MigoDoc[] | undefined, migo: Map<string, MigoRow>, dist: Map<string, Dist>): { km: number | null; reason: '' | 'none' | 'pending' | 'same' | 'several' } {
  const kms = new Set<number>();
  let pending = false, same = false;
  for (const d of docs ?? []) {
    const r = migo.get(migoKey(d.doc, d.year));
    if (!r || !placeKey(r.DestiFrom) || !placeKey(r.DestiTo)) continue;
    const v = dist.get(distKey(r.DestiFrom, r.DestiTo));
    if (!v || v.status === 'pending') { pending = true; continue; }
    if (v.status === 'same') { same = true; continue; }
    if (v.km !== null && v.km > 0) kms.add(v.km);
  }
  if (kms.size > 1 || (kms.size === 1 && same)) return { km: null, reason: 'several' };
  if (kms.size === 1) return { km: [...kms][0], reason: '' };
  return { km: null, reason: pending ? 'pending' : same ? 'same' : 'none' };
}
