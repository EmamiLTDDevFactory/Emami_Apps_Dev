/**
 * Bill of Materials (ZMDM_BOM), front-end client. GET <api>/me/mm-mdm/bom/search?<search values> (backend/mmMdm.js) reads the SAP entity set
 * BomSearchSet with the six search values as its keys and returns the rows of the navigation property nav_searchtolist.
 * An older backend without this route answers 404: the screen then says the service is not available yet, nothing is invented.
 * Same sign-in and API root as lib/mmApi.ts (hub token from localStorage).
 */
import { hubApiRoot, hubToken } from './phApi';

export interface BomCriteria {
  material: string; plant: string; usage: string; validFrom: string; validTo: string; bomNumber: string;
}
export type SearchType = 'AND' | 'OR';

export const EMPTY_CRITERIA: BomCriteria = { material: '', plant: '', usage: '', validFrom: '', validTo: '', bomNumber: '' };

/** One bill of material of the result list (columns of the SAP BOM - Initial list) */
export interface BomRow {
  material: string; description: string; plant: string; plantText: string; usage: string; bomNumber: string; alternative: string;
  createdOn: string; createdBy: string; extMatlGroup: string;
}

export class BomApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function searchBoms(criteria: BomCriteria, searchType: SearchType): Promise<BomRow[]> {
  // GET with the search values in the query string (empty ones are left out); the backend reads BomSearchSet with them as keys and $expand=NAV_SEARCHTOLIST
  const q = Object.entries(criteria).filter(([, v]) => v.trim()).map(([k, v]) => `${k}=${encodeURIComponent(v.trim())}`).join('&');
  let res: Response;
  try {
    res = await fetch(`${hubApiRoot()}/me/mm-mdm/bom/search${q ? `?${q}` : ''}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${hubToken()}` },
      cache: 'no-store',
    });
  } catch {
    throw new BomApiError('The Bill of Materials service could not be reached. Check your connection and try again.', 0);
  }
  const text = await res.text();
  let body: unknown = null;
  try { body = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (res.status === 404) throw new BomApiError('The Bill of Materials service is not available yet.', 404);
  if (!res.ok) throw new BomApiError((body as { error?: string } | null)?.error || `The Bill of Materials service answered HTTP ${res.status}.`, res.status);
  return Array.isArray(body) ? (body as BomRow[]) : [];
}

export const BOM_COLUMNS: { key: keyof BomRow; label: string }[] = [
  { key: 'material', label: 'Material Num.' },
  { key: 'description', label: 'Material Desc.' },
  { key: 'plant', label: 'Plant' },
  { key: 'plantText', label: 'Plant Desc.' },
  { key: 'usage', label: 'BOM Usage' },
  { key: 'bomNumber', label: 'BOM Number' },
  { key: 'alternative', label: 'Alter. BOM' },
  { key: 'createdOn', label: 'Created On' },
  { key: 'createdBy', label: 'Created By' },
  { key: 'extMatlGroup', label: 'Ext. Matl Group' },
];

/** A cell that starts with = + - @ would run as a formula in Excel: it is written as text */
const csvCell = (v: unknown) => {
  const t = String(v ?? '');
  return `"${(/^[=+\-@\t\r]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`;
};

/** CSV of the rows on screen (UTF-8 with BOM so Excel opens it correctly) */
export function exportBomCsv(rows: BomRow[]) {
  const lines = [BOM_COLUMNS.map((c) => c.label), ...rows.map((r) => BOM_COLUMNS.map((c) => r[c.key]))];
  const blob = new Blob(['﻿' + lines.map((l) => l.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `bom-search-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export type BomF4Name = 'material' | 'plant' | 'usage' | 'bomno' | 'uom' | 'itemcat' | 'component' | 'costrel' | 'sparepart' | 'storloc';

/**
 * F4 lists of the BOM screen (GET <api>/me/mm-mdm/bom/f4/<name> -> SAP MaterialF4Set, PlantF4Set, UsageF4Set, BomNoF4Set): value = the code that goes
 * into the field, label = what is shown beside it in the list. `params` narrow the list (plant, usage, material); empty ones are left out.
 */
export async function getBomF4(name: BomF4Name, params: { plant?: string; usage?: string; material?: string } = {}): Promise<{ value: string; label: string; cols?: string[] }[]> {
  const q = Object.entries(params).filter(([, v]) => (v ?? '').trim()).map(([k, v]) => `${k}=${encodeURIComponent((v ?? '').trim())}`).join('&');
  let res: Response;
  try {
    res = await fetch(`${hubApiRoot()}/me/mm-mdm/bom/f4/${name}${q ? `?${q}` : ''}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${hubToken()}` },
      cache: 'no-store',
    });
  } catch {
    throw new BomApiError('The Bill of Materials service could not be reached. Check your connection and try again.', 0);
  }
  const text = await res.text();
  let body: unknown = null;
  try { body = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (res.status === 404) throw new BomApiError('This list is not available yet.', 404);
  if (!res.ok) throw new BomApiError((body as { error?: string } | null)?.error || `The list answered HTTP ${res.status}.`, res.status);
  return Array.isArray(body) ? (body as { key: string; text: string; cols?: string[] }[]).map((o) => ({ value: o.key, label: o.text, ...(o.cols ? { cols: o.cols } : {}) })) : [];
}

/** kind: success / warning = the BOM was created; question = information that asks Yes / No; error = it was not created */
export interface BomCreateResult { ok: boolean; kind?: 'success' | 'warning' | 'question' | 'error'; type: string; message: string; alternative: string; material: string; plant: string; usage: string }

/**
 * Creates the bill of material (GET <api>/me/mm-mdm/bom/create -> SAP CreateSelSet(Usage, Material, Plant)). This GET creates the BOM in SAP.
 * SAP answers with a message type and text: type E / A (error) comes back with ok = false, S / W / I with ok = true. Brand and the external
 * material group are not sent. A failed call (gateway, network) throws BomApiError.
 */
export async function createBom(p: { material: string; plant: string; usage: string }): Promise<BomCreateResult> {
  const q = Object.entries(p).map(([k, v]) => `${k}=${encodeURIComponent(v.trim())}`).join('&');
  let res: Response;
  try {
    res = await fetch(`${hubApiRoot()}/me/mm-mdm/bom/create?${q}`, { method: 'GET', headers: { Authorization: `Bearer ${hubToken()}` }, cache: 'no-store' });
  } catch {
    throw new BomApiError('The Bill of Materials service could not be reached. Check your connection and try again.', 0);
  }
  const text = await res.text();
  let body: unknown = null;
  try { body = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (res.status === 404) throw new BomApiError('Creating a BOM is not available yet.', 404);
  if (!res.ok) {
    // everything SAP / the hub said, one message per line (the error dialog keeps the line breaks)
    const b = body as { error?: string; messages?: { message?: string }[] } | null;
    const all = Array.isArray(b?.messages) ? b!.messages!.map((m) => String(m.message ?? '').trim()).filter(Boolean) : [];
    throw new BomApiError([...new Set(all.length ? all : [b?.error || `The Bill of Materials service answered HTTP ${res.status}.`])].join('\n'), res.status);
  }
  return body as BomCreateResult;
}
