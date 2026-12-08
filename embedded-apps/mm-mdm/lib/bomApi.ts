/**
 * Bill of Materials (ZMDM_BOM), front-end client. The hub route /me/mm-mdm-bom and the SAP service behind it are not built yet:
 * until they are, a search answers with a clear "not available" error and nothing is invented. Same sign-in and API root as
 * lib/mmApi.ts (hub token from localStorage).
 */
import { hubApiRoot, hubToken } from './phApi';

export interface BomCriteria {
  usage: string; bomGroup: string; material: string; bomText: string; description: string;
  validFrom: string; validTo: string; plant: string; component: string;
}
export type SearchType = 'AND' | 'OR';

export const EMPTY_CRITERIA: BomCriteria = {
  usage: '', bomGroup: '', material: '', bomText: '', description: '', validFrom: '', validTo: '', plant: '', component: '',
};

/** One bill of material of the result list */
export interface BomRow {
  material: string; description: string; plant: string; usage: string; alternative: string; bomGroup: string; bomText: string; validFrom: string;
}

export class BomApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export async function searchBoms(criteria: BomCriteria, searchType: SearchType): Promise<BomRow[]> {
  let res: Response;
  try {
    res = await fetch(`${hubApiRoot()}/me/mm-mdm-bom/search`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${hubToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...criteria, searchType }),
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
  { key: 'material', label: 'Material' },
  { key: 'description', label: 'Material description' },
  { key: 'plant', label: 'Plant' },
  { key: 'usage', label: 'Usage' },
  { key: 'alternative', label: 'Alt. BOM' },
  { key: 'bomGroup', label: 'BOM group' },
  { key: 'bomText', label: 'BOM text' },
  { key: 'validFrom', label: 'Valid from' },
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
