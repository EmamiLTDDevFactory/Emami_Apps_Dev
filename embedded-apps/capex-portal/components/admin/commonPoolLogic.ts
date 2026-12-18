/**
 * Pure logic for the Common Pool upload admin screen (EDSK9B0F51, 2026-12-17 handoff §3.1 /
 * UploadCommonPool). No React, no network - mirrors components/budget/logic.ts's own Excel-parsing
 * pattern (guardCell/guardRow reused as-is from there).
 */
import { guardRow } from '@/components/budget/logic';

export const TEMPLATE_COLUMNS = ['Budget ID (leave blank to create new)', 'Plant', 'Fiscal Year', 'Category', 'Title', 'Amount'] as const;

export interface CommonPoolRow { budgetId: string; werks: string; fiscalYear: string; category: string; title: string; amount: number }

const cellText = (v: unknown) => (v === null || v === undefined ? '' : String(v).trim());

export type SheetParse =
  | { kind: 'error'; reason: 'invalid' | 'empty' }
  | { kind: 'rows'; rows: CommonPoolRow[] };

/** Array-of-arrays (header row first) -> one CommonPoolRow per data row. Header must contain the
 * first four template columns (Amount/Title are checked by position just like Plant/Category, but
 * named last so a reordered sheet still gets a clear "doesn't look like the template" error). */
export function parseCommonPoolSheet(aoa: unknown[][]): SheetParse {
  const rows = aoa.map((r) => (r || []).map(cellText)).filter((r) => r.some((s) => s !== ''));
  if (!rows.length) return { kind: 'error', reason: 'empty' };
  const header = rows[0].map((s) => s.toLowerCase());
  if (!TEMPLATE_COLUMNS.every((c) => header.includes(c.toLowerCase()))) return { kind: 'error', reason: 'invalid' };
  const data = rows.slice(1);
  if (!data.length) return { kind: 'error', reason: 'empty' };
  const col = (row: string[], name: string) => { const i = header.indexOf(name.toLowerCase()); return i > -1 ? (row[i] || '').trim() : ''; };
  return {
    kind: 'rows',
    rows: data.map((row) => ({
      budgetId: col(row, TEMPLATE_COLUMNS[0]),
      werks: col(row, 'Plant'),
      fiscalYear: col(row, 'Fiscal Year'),
      category: col(row, 'Category'),
      title: col(row, 'Title'),
      amount: Number(col(row, 'Amount')) || 0,
    })),
  };
}

export function buildTemplateSheet(): unknown[][] {
  return [
    [...TEMPLATE_COLUMNS],
    guardRow(['', 'UN13', '2026', 'MT', 'Moulds pool', 500000]),
    guardRow(['B-2026-004', '', '2026', 'IT', 'IT pool re-value', 750000]),
  ];
}

/** The UploadCommonPool JSON body: new pool when budgetId is blank, re-value when it is set. Rows
 * with no title/amount are dropped before sending rather than sent as a guaranteed-to-fail row. */
export function buildUploadJson(rows: CommonPoolRow[]): string {
  return JSON.stringify(rows.filter((r) => r.title && r.amount > 0).map((r) => ({
    budgetId: r.budgetId || undefined,
    werks: r.werks,
    fiscalYear: r.fiscalYear,
    category: r.category,
    title: r.title,
    amount: r.amount,
  })));
}
