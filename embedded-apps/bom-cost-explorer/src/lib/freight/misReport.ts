'use client';
/**
 * Freight MIS: material groups from SAP (MatGrpSet, EDSK9B0ESV), the Excel workbook (download or mail attachment), the mail body (HTML tables),
 * and the send call to the hub backend (POST <access api>/me/freight-mis/send). A mail leaves only when the person presses Send.
 */
import { odataString } from '../sap/filter';
import { readSet, type FieldMap } from '../price-context/odata';
import { sanitizeCell } from '../client/spreadsheetSafe';
import { HUB_TOKEN_KEY } from '../client/session';
import { DEFAULT_GROUP_CATEGORY, MIS_CATEGORIES, categoryOf, lakhs, monthLabel, share, shareN, type MatGroup, type Mis, type MisCategory, type VersusRow } from './mis';

/* ------------------------------------------------ material groups ------------------------------------------------ */
export const MAT_GRP_SET = 'MatGrpSet';
const MAT_GRP_FIELDS = { Matnr: ['Matnr', 's'], Mtart: ['Mtart', 's'], Matkl: ['Matkl', 's'], Wgbez: ['Wgbez', 's'] } as const satisfies FieldMap;
interface MatGrpRow { Matnr: string; Mtart: string; Matkl: string; Wgbez: string }
const strip = (v: unknown) => String(v ?? '').trim().replace(/^0+(?=\d)/, '');

/** Material group of each material (leading zeros dropped), 40 materials per request. */
export async function fetchMatGroups(materials: string[], signal?: AbortSignal): Promise<Map<string, MatGroup>> {
  const list = Array.from(new Set(materials.map(strip).filter((m) => /^[A-Za-z0-9_-]{1,40}$/.test(m))));
  const out = new Map<string, MatGroup>();
  for (let i = 0; i < list.length; i += 40) {
    const part = list.slice(i, i + 40);
    const f = part.length === 1 ? `Matnr eq ${odataString(part[0])}` : `(${part.map((m) => `Matnr eq ${odataString(m)}`).join(' or ')})`;
    const r = await readSet<MatGrpRow>(MAT_GRP_SET, MAT_GRP_FIELDS, new Set(), f, signal);
    for (const row of r.rows) out.set(strip(row.Matnr), { matkl: String(row.Matkl ?? '').trim(), wgbez: String(row.Wgbez ?? '').trim() });
  }
  return out;
}

/* ------------------------------------------------ diesel (typed by the person) ------------------------------------------------ */
export interface DieselRow { city: string; rate: string }
export const DIESEL_CITIES = ['KOLKATA', 'DELHI', 'MUMBAI', 'CHENNAI'];
export const DEFAULT_DIESEL: DieselRow[] = DIESEL_CITIES.map((city) => ({ city, rate: '' }));

/** Monthly average of PPAC's daily diesel retail price per metro (hub backend /me/diesel-rates, backend/dieselRates.js). */
export interface DieselMonthly {
  month: string;
  cities: { city: string; average: string | null; days: number; min: string | null; max: string | null; from: string | null; to: string | null; partial: boolean }[];
  source: { url: string; posted: string; fetchedAt: string; name: string };
  warning?: string;
}
export async function fetchDieselMonthly(month: string, signal?: AbortSignal): Promise<DieselMonthly> {
  let token = '';
  try { token = localStorage.getItem(HUB_TOKEN_KEY) || ''; } catch { /* storage blocked */ }
  let res: Response;
  try {
    res = await fetch(`${apiBase()}/me/diesel-rates/monthly?month=${encodeURIComponent(month)}`, { headers: token ? { Authorization: `Bearer ${token}` } : {}, cache: 'no-store', signal });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new Error('The diesel price service could not be reached.');
  }
  const j = (await res.json().catch(() => ({}))) as DieselMonthly & { success?: boolean; error?: string };
  if (!res.ok || j.success === false) throw new Error(j.error || `Diesel prices could not be read (HTTP ${res.status}).`);
  return j;
}
/** PPAC averages as MIS rows (Kolkata, Delhi, Mumbai, Chennai) */
export const dieselRowsOf = (d: DieselMonthly): DieselRow[] => DIESEL_CITIES.map((city) => ({ city, rate: d.cities.find((c) => c.city === city)?.average ?? '' }));
export function dieselAverage(rows: DieselRow[]): string {
  const v = rows.map((r) => Number(r.rate)).filter((n) => Number.isFinite(n) && n > 0);
  return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(2) : '';
}

/* ------------------------------------------------ tables (shared by screen, Excel and mail) ------------------------------------------------ */
export interface Table { title: string; head: string[]; rows: string[][]; foot?: string[]; note?: string }

const pctText = (v: { toFixed: (n: number) => string } | null) => (v ? `${v.toFixed(0)}%` : '');
const vrow = (label: string, r: VersusRow) => [label, lakhs(r.actual), lakhs(r.standard), lakhs(r.diff), pctText(r.diffPct), lakhs(r.ytdStandard), lakhs(r.ytdDiff), pctText(r.ytdPct)];

export function misTables(m: Mis, diesel: DieselRow[], dieselNote?: string): Table[] {
  const mon = monthLabel(m.month), ytd = `YTD ${mon}`;
  const t: Table[] = [
    {
      title: 'Mode-wise - Total freight spend (Rs lakhs)', head: ['Mode', mon, '%', ytd, '%'],
      rows: m.byMode.map((r) => [r.label, lakhs(r.month), share(r.month, m.total.month), lakhs(r.ytd), share(r.ytd, m.total.ytd)]),
      foot: ['Total', lakhs(m.total.month), '', lakhs(m.total.ytd), ''],
    },
    {
      title: 'Category-wise - Total freight spend (Rs lakhs)', head: ['Category', mon, '%', ytd, '%'],
      rows: m.byCategory.map((r) => [r.label, lakhs(r.month), share(r.month, m.total.month), lakhs(r.ytd), share(r.ytd, m.total.ytd)]),
      foot: ['Total', lakhs(m.total.month), '', lakhs(m.total.ytd), ''],
    },
    {
      title: 'Mode-wise - No. of consignments (freight invoices)', head: ['Mode', mon, '%', ytd, '%'],
      rows: m.consignments.map((r) => [r.label, String(r.month), shareN(r.month, m.consignmentTotal.month), String(r.ytd), shareN(r.ytd, m.consignmentTotal.ytd)]),
      foot: ['Total', String(m.consignmentTotal.month), '', String(m.consignmentTotal.ytd), ''],
    },
    ...m.versus.map((v) => ({
      title: `Difference amount - ${v.label} vs standard (Rs lakhs)`, head: ['Category', 'Actual', 'Standard', 'Diff.', 'Diff. %', 'YTD Std', 'YTD Diff', '%'],
      rows: v.rows.map((r) => vrow(r.category, r)), foot: vrow('Total', v.total),
      note: v.rows.length ? undefined : `No ${v.label.toLowerCase()} freight in ${mon} / year to date.`,
    })),
  ];
  const dz = diesel.filter((d) => d.city.trim() || d.rate.trim());
  if (dz.some((d) => d.rate.trim())) t.push({ title: 'Diesel rate trend', head: ['City', 'Rate', 'Month'], rows: dz.map((d) => [d.city, d.rate, mon]), foot: ['Average', dieselAverage(dz), ''], note: dieselNote });
  return t;
}

/* ------------------------------------------------ Excel ------------------------------------------------ */
export async function misWorkbook(m: Mis, diesel: DieselRow[], groups: Map<string, MatGroup>, overrides: Record<string, MisCategory>, params: [string, string][], dieselNote?: string): Promise<ArrayBuffer> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Costing Cockpit';
  wb.created = new Date();
  const ws = wb.addWorksheet('Freight MIS');
  ws.columns = [{ width: 34 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 12 }, { width: 14 }, { width: 14 }, { width: 10 }];
  for (const t of misTables(m, diesel, dieselNote)) {
    const title = ws.addRow([sanitizeCell(t.title)]);
    title.font = { bold: true, size: 12 };
    const h = ws.addRow(t.head.map(sanitizeCell));
    h.font = { bold: true };
    h.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8ECF4' } }; });
    const num = (s: string) => (/^-?\d+(\.\d+)?$/.test(s) ? Number(s) : sanitizeCell(s));
    for (const r of t.rows) ws.addRow(r.map((c, i) => (i === 0 ? sanitizeCell(c) : num(c))));
    if (t.foot) ws.addRow(t.foot.map((c, i) => (i === 0 ? sanitizeCell(c) : num(c)))).font = { bold: true };
    if (t.note) ws.addRow([sanitizeCell(t.note)]).font = { italic: true };
    ws.addRow([]);
  }
  // the category mapping used (so the reader sees what each category holds)
  const map = wb.addWorksheet('Category mapping');
  map.columns = [{ header: 'Material group', width: 16 }, { header: 'Group text', width: 28 }, { header: 'MIS category', width: 16 }, { header: 'Changed on screen', width: 18 }];
  map.getRow(1).font = { bold: true };
  const seen = new Map<string, string>();
  for (const g of groups.values()) if (g.matkl) seen.set(g.matkl, g.wgbez);
  for (const [k, text] of [...seen.entries()].sort()) map.addRow([sanitizeCell(k), sanitizeCell(text), categoryOf(k, overrides), overrides[k] ? 'Yes' : '']);
  const ps = wb.addWorksheet('Parameters');
  ps.columns = [{ header: 'Parameter', width: 28 }, { header: 'Value', width: 90 }];
  ps.getRow(1).font = { bold: true };
  for (const [k, v] of params) ps.addRow([k, sanitizeCell(v)]);
  return wb.xlsx.writeBuffer() as Promise<ArrayBuffer>;
}

export function downloadBuffer(buf: ArrayBuffer, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

export function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/* ------------------------------------------------ mail ------------------------------------------------ */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Mail HTML as the server builds it (backend/freightMis.js buildHtml), for a preview: the person's text and then the MIS tables, every text escaped. */
export function misMailHtml(body: string, tables: Table[]): string {
  const td = 'border:1px solid #c9d1e0;padding:4px 8px;font:12px Arial,sans-serif';
  const para = body.split(/\n{2,}/).map((p) => `<p style="font:13px Arial,sans-serif;margin:0 0 10px">${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  const tbl = tables.map((t) => `<p style="font:bold 13px Arial,sans-serif;margin:16px 0 6px">${esc(t.title)}</p>`
    + `<table style="border-collapse:collapse"><tr>${t.head.map((h) => `<th style="${td};background:#e8ecf4;text-align:left">${esc(h)}</th>`).join('')}</tr>`
    + t.rows.map((r) => `<tr>${r.map((c, i) => `<td style="${td}${i ? ';text-align:right' : ''}">${esc(c)}</td>`).join('')}</tr>`).join('')
    + (t.foot ? `<tr>${t.foot.map((c, i) => `<td style="${td};font-weight:bold${i ? ';text-align:right' : ''}">${esc(c)}</td>`).join('')}</tr>` : '')
    + `</table>${t.note ? `<p style="font:italic 12px Arial,sans-serif">${esc(t.note)}</p>` : ''}`).join('');
  return `<div>${para}${tbl}</div>`;
}

export const EMAIL_RE = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[A-Za-z]{2,}$/;
/** "a@x.com; b@y.com, c@z.com" -> unique addresses; bad ones listed separately */
export function parseEmails(s: string): { ok: string[]; bad: string[] } {
  const parts = s.split(/[;,\s]+/).map((x) => x.trim()).filter(Boolean);
  const ok = Array.from(new Set(parts.filter((p) => EMAIL_RE.test(p)).map((p) => p.toLowerCase())));
  return { ok, bad: parts.filter((p) => !EMAIL_RE.test(p)) };
}

function apiBase(): string {
  const env = process.env.NEXT_PUBLIC_ACCESS_API_URL;
  if (env) return env.replace(/\/+$/, '');
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  return `https://audit-capa-api.emamiapps.in${host.includes('dev') || host === 'localhost' ? '/dev-api/api' : '/api'}`;
}

/** What the browser sends: the server builds the mail HTML itself from `body` and the table data (no HTML is sent). */
export interface MisMail { to: string[]; cc: string[]; subject: string; body: string; tables: Table[]; attachment?: { filename: string; content: string } }

/** Sends the mail through the hub backend (signed-in user's session). Throws with the server's message on failure. */
export async function sendMisMail(mail: MisMail): Promise<void> {
  let token = '';
  try { token = localStorage.getItem(HUB_TOKEN_KEY) || ''; } catch { /* storage blocked */ }
  let res: Response;
  try {
    res = await fetch(`${apiBase()}/me/freight-mis/send`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(mail), cache: 'no-store' });
  } catch {
    throw new Error('The mail service could not be reached. Check the network and try again.');
  }
  const j = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string };
  if (!res.ok || j.success === false) throw new Error(j.error || `The mail could not be sent (HTTP ${res.status}).`);
}

export { DEFAULT_GROUP_CATEGORY, MIS_CATEGORIES };
