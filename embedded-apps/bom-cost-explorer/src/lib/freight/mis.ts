/**
 * Freight MIS (management summary of the Transport MIS mail): freight spend by transport mode and by category, consignments by mode,
 * and Air / Train actual vs standard per category - for one month and the financial year to date (April to that month).
 *
 *   spend          = ACTUAL freight (invoice postings, Vgabe 2 / 3), INR, net of debit and credit (postingFigures), by posting date
 *   mode           = SAP's transport mode of the freight invoice (RBKP-ZTMODE, FreightRowSet Ztmode, domain ZTMODE); a posting without one takes
 *                    the mode of the other invoice postings of its PO line
 *   category       = material group (MARA-MATKL, MatGrpSet) mapped to the MIS categories (DEFAULT_GROUP_CATEGORY, changeable on screen)
 *   consignments   = distinct freight invoice documents (Belnr + Gjahr, Vgabe 2) in the period
 *   actual vs std  = PO lines with an invoice posting in the period: their actual in the period against the standard (goods receipt) of the same lines
 *
 * Pure functions on the rows already loaded for the Freight analysis: nothing here calls SAP. decimal.js for every amount.
 */
import Decimal from 'decimal.js';
import type { FreightRow } from '../sap/fields';
import { postingFigures, type Component } from './analysis';

export const ZERO = new Decimal(0);
const tx = (v: unknown) => String(v ?? '').trim();
const strip = (v: unknown) => tx(v).replace(/^0+(?=\d)/, '');
const day = (v: unknown) => { const s = tx(v).slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ''; };

/** SAP domain ZTMODE (RBKP-ZTMODE), texts as in DD07T. */
export const MODE_TEXT: Record<string, string> = {
  COA: 'AIR (Courier - Air)', RAE: 'RAIL EXPRESS', RAC: 'RAIL CARGO / PARCEL', ROF: 'ROAD - FTL', ROP: 'ROAD - PTL', ROC: 'ROAD CONTAINER',
  COS: 'COURIER - SURFACE', LOC: 'LOCAL', NOF: 'NO FREIGHT', '': 'MODE NOT GIVEN',
};
export const MODE_ORDER = ['COA', 'RAE', 'RAC', 'ROC', 'ROF', 'ROP', 'COS', 'LOC', 'NOF', ''];
export const modeText = (m: string) => MODE_TEXT[m] ?? m;

/** The comparison blocks of the MIS: Air and Train against the standard. */
export const VERSUS_GROUPS: { key: string; label: string; modes: string[] }[] = [
  { key: 'AIR', label: 'Air', modes: ['COA'] },
  { key: 'TRAIN', label: 'Train', modes: ['RAE', 'RAC'] },
];

export const MIS_CATEGORIES = ['LLP', 'RRBO', 'RIGID', 'CHEMICALS', 'FLEXIBLE', 'PERFUMES', 'HERBS', 'OTHERS'] as const;
export type MisCategory = (typeof MIS_CATEGORIES)[number];

const groups = (cat: MisCategory, codes: string) => codes.split(/\s+/).filter(Boolean).map((c) => [c, cat] as const);
/** Material group (T023) -> MIS category. LLP = light liquid paraffin (105), RRBO = rice bran oil (104 fats & oils). Any other group: OTHERS. */
export const DEFAULT_GROUP_CATEGORY: Record<string, MisCategory> = Object.fromEntries([
  ...groups('LLP', '105'),
  ...groups('RRBO', '104'),
  ...groups('CHEMICALS', '101 107 108 109 111'),
  ...groups('PERFUMES', '106'),
  ...groups('HERBS', '102 103 404'),
  ...groups('FLEXIBLE', '205 206 207 208 209 210 212 213 215 218 220 221 224 225 226 227 231 232 311 325 326 934'),
  ...groups('RIGID', '201 202 203 204 211 214 216 217 219 222 223 228 230 233 234 235 236 301 302 303 304 305 306 307 308 309 310 312 313 314 315 316 317 318 319 320 321 322 323 324 327 328 329 330 331 935 936'),
]);

export interface MatGroup { matkl: string; wgbez: string }

/** MIS category of a material group: the person's own choice first, then the default, else OTHERS. */
export function categoryOf(matkl: string, overrides: Record<string, MisCategory> = {}): MisCategory {
  const g = tx(matkl);
  return overrides[g] ?? DEFAULT_GROUP_CATEGORY[g] ?? 'OTHERS';
}

/** Financial year start (1 April) of a month YYYY-MM. */
export function fyStart(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${m >= 4 ? y : y - 1}-04-01`;
}
/** Last day of a month YYYY-MM. */
export function monthEnd(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m, 0));
  return d.toISOString().slice(0, 10);
}
/** "Oct'26" */
export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]}'${String(y).slice(2)}`;
}

export interface MisInput {
  rows: FreightRow[];
  components: Component[];
  /** material group by material (leading zeros dropped); missing = group unknown (OTHERS) */
  groups: Map<string, MatGroup>;
  /** YYYY-MM */
  month: string;
  overrides?: Record<string, MisCategory>;
  /** only this plant ('' = all) */
  plant?: string;
}

export interface Pair { month: Decimal; ytd: Decimal }
export interface SpendRow { key: string; label: string; month: Decimal; ytd: Decimal }
export interface CountRow { key: string; label: string; month: number; ytd: number }
export interface VersusRow { category: MisCategory; actual: Decimal; standard: Decimal; diff: Decimal; diffPct: Decimal | null; ytdActual: Decimal; ytdStandard: Decimal; ytdDiff: Decimal; ytdPct: Decimal | null }
export interface VersusBlock { key: string; label: string; modes: string[]; rows: VersusRow[]; total: VersusRow }
export interface Mis {
  month: string; from: string; to: string; ytdFrom: string;
  byMode: SpendRow[]; byCategory: SpendRow[]; consignments: CountRow[];
  total: Pair; consignmentTotal: { month: number; ytd: number };
  versus: VersusBlock[];
  /** materials with freight in the year whose material group is not known (MatGrpSet missing or no group) */
  noGroup: number;
}

interface Posting { line: string; material: string; side: 'actual' | 'standard'; amount: Decimal; date: string; mode: string; doc: string; vgabe: string }

/** The months (YYYY-MM) that have an actual freight posting, newest first. */
export function misMonths(rows: FreightRow[]): string[] {
  const s = new Set<string>();
  for (const r of rows) {
    if (tx(r.UsedSrc).toUpperCase() === 'EXCLUDED') continue;
    const f = postingFigures(r);
    const d = day(r.Cpudt) || day(r.Podate);
    if (f.side === 'actual' && d) s.add(d.slice(0, 7));
  }
  return [...s].sort().reverse();
}

const pct = (d: Decimal, base: Decimal) => (base.isZero() ? null : d.div(base).times(100));

export function buildMis(inp: MisInput): Mis {
  const comp = new Set(inp.components.filter((c) => !inp.plant || c.plant === inp.plant).map((c) => `${c.plant}|${c.material}`));
  const from = `${inp.month}-01`, to = monthEnd(inp.month), ytdFrom = fyStart(inp.month);
  const list: Posting[] = [];
  for (const r of inp.rows) {
    if (tx(r.UsedSrc).toUpperCase() === 'EXCLUDED') continue;
    if (!comp.has(`${tx(r.Plant)}|${tx(r.Material)}`)) continue;
    const f = postingFigures(r);
    list.push({
      line: [tx(r.Plant), strip(r.Material), strip(r.Purchasedocument), strip(r.Purchaseline), tx(r.Conditiontype)].join('|'), material: strip(r.Material),
      side: f.side, amount: f.amount, date: day(r.Cpudt) || day(r.Podate), mode: f.side === 'actual' ? tx(r.Ztmode).toUpperCase() : '', doc: `${tx(r.Belnr)}|${tx(r.Gjahr)}`, vgabe: tx(r.Vgabe),
    });
  }
  // the mode of a PO line: the mode its invoices carry most often (a posting without a mode takes it)
  const votes = new Map<string, Map<string, number>>();
  for (const p of list) if (p.side === 'actual' && p.mode) { const v = votes.get(p.line) ?? new Map<string, number>(); v.set(p.mode, (v.get(p.mode) ?? 0) + 1); votes.set(p.line, v); }
  const lineMode = new Map<string, string>();
  for (const [l, v] of votes) lineMode.set(l, [...v.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0]);
  const modeOf = (p: Posting) => p.mode || lineMode.get(p.line) || '';
  const catOf = (material: string) => categoryOf(inp.groups.get(material)?.matkl ?? '', inp.overrides);
  const inMonth = (d: string) => d >= from && d <= to;
  const inYtd = (d: string) => d >= ytdFrom && d <= to;

  const modeSum = new Map<string, Pair>(), catSum = new Map<string, Pair>();
  const docs = new Map<string, { month: Set<string>; ytd: Set<string> }>();
  const total: Pair = { month: ZERO, ytd: ZERO };
  const noGroup = new Set<string>();
  const add = (m: Map<string, Pair>, k: string, p: Posting) => {
    const e = m.get(k) ?? { month: ZERO, ytd: ZERO };
    m.set(k, { month: inMonth(p.date) ? e.month.plus(p.amount) : e.month, ytd: e.ytd.plus(p.amount) });
  };
  for (const p of list) {
    if (p.side !== 'actual' || !inYtd(p.date)) continue;
    const mode = modeOf(p);
    add(modeSum, mode, p);
    add(catSum, catOf(p.material), p);
    if (!inp.groups.get(p.material)?.matkl) noGroup.add(p.material);
    total.ytd = total.ytd.plus(p.amount);
    if (inMonth(p.date)) total.month = total.month.plus(p.amount);
    if (p.vgabe !== '3' && p.doc !== '|') {
      const e = docs.get(mode) ?? { month: new Set<string>(), ytd: new Set<string>() };
      e.ytd.add(p.doc);
      if (inMonth(p.date)) e.month.add(p.doc);
      docs.set(mode, e);
    }
  }
  const byMode = MODE_ORDER.filter((m) => modeSum.has(m)).concat([...modeSum.keys()].filter((m) => !MODE_ORDER.includes(m)).sort())
    .map((m) => ({ key: m, label: modeText(m), ...modeSum.get(m)! }));
  const byCategory = MIS_CATEGORIES.map((c) => ({ key: c, label: c, ...(catSum.get(c) ?? { month: ZERO, ytd: ZERO }) }));
  const consignments = byMode.map((m) => ({ key: m.key, label: m.label, month: docs.get(m.key)?.month.size ?? 0, ytd: docs.get(m.key)?.ytd.size ?? 0 }));
  const allDocs = { month: new Set<string>(), ytd: new Set<string>() };
  for (const e of docs.values()) { e.month.forEach((d) => allDocs.month.add(d)); e.ytd.forEach((d) => allDocs.ytd.add(d)); }

  // Actual vs standard: PO lines of the mode group with an invoice posting in the period; standard = the goods receipt postings of those lines (any date)
  const stdOfLine = new Map<string, Decimal>();
  for (const p of list) if (p.side === 'standard') stdOfLine.set(p.line, (stdOfLine.get(p.line) ?? ZERO).plus(p.amount));
  const versus = VERSUS_GROUPS.map((g) => {
    const acc = new Map<MisCategory, { a: Decimal; s: Decimal; ya: Decimal; ys: Decimal; mLines: Set<string>; yLines: Set<string> }>();
    for (const p of list) {
      if (p.side !== 'actual' || !inYtd(p.date) || !g.modes.includes(modeOf(p))) continue;
      const c = catOf(p.material);
      const e = acc.get(c) ?? { a: ZERO, s: ZERO, ya: ZERO, ys: ZERO, mLines: new Set<string>(), yLines: new Set<string>() };
      e.ya = e.ya.plus(p.amount);
      e.yLines.add(p.line);
      if (inMonth(p.date)) { e.a = e.a.plus(p.amount); e.mLines.add(p.line); }
      acc.set(c, e);
    }
    const rows: VersusRow[] = [];
    const tot = { a: ZERO, s: ZERO, ya: ZERO, ys: ZERO };
    for (const c of MIS_CATEGORIES) {
      const e = acc.get(c);
      if (!e) continue;
      const s = [...e.mLines].reduce((x, l) => x.plus(stdOfLine.get(l) ?? ZERO), ZERO);
      const ys = [...e.yLines].reduce((x, l) => x.plus(stdOfLine.get(l) ?? ZERO), ZERO);
      tot.a = tot.a.plus(e.a); tot.s = tot.s.plus(s); tot.ya = tot.ya.plus(e.ya); tot.ys = tot.ys.plus(ys);
      rows.push({ category: c, actual: e.a, standard: s, diff: e.a.minus(s), diffPct: pct(e.a.minus(s), s), ytdActual: e.ya, ytdStandard: ys, ytdDiff: e.ya.minus(ys), ytdPct: pct(e.ya.minus(ys), ys) });
    }
    const total: VersusRow = { category: 'OTHERS', actual: tot.a, standard: tot.s, diff: tot.a.minus(tot.s), diffPct: pct(tot.a.minus(tot.s), tot.s), ytdActual: tot.ya, ytdStandard: tot.ys, ytdDiff: tot.ya.minus(tot.ys), ytdPct: pct(tot.ya.minus(tot.ys), tot.ys) };
    return { key: g.key, label: g.label, modes: g.modes, rows, total };
  });

  return {
    month: inp.month, from, to, ytdFrom, byMode, byCategory, consignments, total,
    consignmentTotal: { month: allDocs.month.size, ytd: allDocs.ytd.size }, versus, noGroup: noGroup.size,
  };
}

/** INR -> lakhs (the MIS unit), 2 decimals as text. */
export const lakhs = (v: Decimal) => v.div(100000).toFixed(2);
/** share of a total, as "43.8%" ('' when the total is 0) */
export const share = (v: Decimal, t: Decimal) => (t.isZero() ? '' : `${v.div(t).times(100).toFixed(1)}%`);
export const shareN = (v: number, t: number) => (t ? `${((v / t) * 100).toFixed(1)}%` : '');

/* ---------- year wise comparison ---------- */

export interface YearCol { key: string; label: string; /** the loaded data does not cover all of the period */ partial: boolean }
export interface YearRow { key: string; label: string; values: Decimal[] }
export interface Yearly { basis: 'fy' | 'ytd'; years: YearCol[]; byMode: YearRow[]; byCategory: YearRow[]; total: Decimal[]; consignments: number[]; periodNote: string }

/** Financial year (April to March) of a day YYYY-MM-DD: its first calendar year. */
const fyOf = (d: string) => { const y = Number(d.slice(0, 4)), m = Number(d.slice(5, 7)); return m >= 4 ? y : y - 1; };
const fyIndex = (d: string) => (Number(d.slice(5, 7)) + 8) % 12; // April = 0 ... March = 11

/**
 * Actual freight spend by financial year, side by side: by mode, by category, total and number of freight invoices.
 * basis 'fy' = the whole year; 'ytd' = April up to the month chosen (the same part of every year, so a running year compares fairly).
 * `loaded` is the PO date range of the data: a year it does not fully cover is marked partial.
 */
export function buildYearly(inp: Omit<MisInput, 'month'> & { month: string; basis: 'fy' | 'ytd'; loaded: { from: string; to: string } }): Yearly {
  const comp = new Set(inp.components.filter((c) => !inp.plant || c.plant === inp.plant).map((c) => `${c.plant}|${c.material}`));
  const upTo = fyIndex(`${inp.month}-01`);
  type P = { line: string; material: string; amount: Decimal; fy: number; mode: string; doc: string; vgabe: string };
  const list: P[] = [];
  for (const r of inp.rows) {
    if (tx(r.UsedSrc).toUpperCase() === 'EXCLUDED' || !comp.has(`${tx(r.Plant)}|${tx(r.Material)}`)) continue;
    const f = postingFigures(r);
    const d = day(r.Cpudt) || day(r.Podate);
    if (f.side !== 'actual' || !d) continue;
    if (inp.basis === 'ytd' && fyIndex(d) > upTo) continue;
    list.push({ line: [tx(r.Plant), strip(r.Material), strip(r.Purchasedocument), strip(r.Purchaseline), tx(r.Conditiontype)].join('|'), material: strip(r.Material), amount: f.amount, fy: fyOf(d), mode: tx(r.Ztmode).toUpperCase(), doc: `${tx(r.Belnr)}|${tx(r.Gjahr)}`, vgabe: tx(r.Vgabe) });
  }
  const votes = new Map<string, Map<string, number>>();
  for (const p of list) if (p.mode) { const v = votes.get(p.line) ?? new Map<string, number>(); v.set(p.mode, (v.get(p.mode) ?? 0) + 1); votes.set(p.line, v); }
  const lineMode = new Map<string, string>();
  for (const [l, v] of votes) lineMode.set(l, [...v.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0]);
  const years = [...new Set(list.map((p) => p.fy))].sort((a, b) => a - b);
  const col = (y: number) => years.indexOf(y);
  const zeros = () => years.map(() => ZERO);
  const modes = new Map<string, Decimal[]>(), cats = new Map<string, Decimal[]>(), total = zeros(), docs = years.map(() => new Set<string>());
  for (const p of list) {
    const c = col(p.fy), m = p.mode || lineMode.get(p.line) || '', k = categoryOf(inp.groups.get(p.material)?.matkl ?? '', inp.overrides);
    const a = modes.get(m) ?? zeros(); a[c] = a[c].plus(p.amount); modes.set(m, a);
    const b = cats.get(k) ?? zeros(); b[c] = b[c].plus(p.amount); cats.set(k, b);
    total[c] = total[c].plus(p.amount);
    if (p.vgabe !== '3' && p.doc !== '|') docs[c].add(p.doc);
  }
  const monthName = monthLabel(inp.month).split("'")[0];
  const cols: YearCol[] = years.map((y) => {
    const from = `${y}-04-01`, end = inp.basis === 'ytd' ? monthEnd(`${y + (Number(inp.month.slice(5, 7)) >= 4 ? 0 : 1)}-${inp.month.slice(5, 7)}`) : `${y + 1}-03-31`;
    return { key: String(y), label: `FY ${y}-${String(y + 1).slice(2)}`, partial: inp.loaded.from > from || inp.loaded.to < end };
  });
  const mk = (m: Map<string, Decimal[]>, order: readonly string[], label: (k: string) => string): YearRow[] =>
    [...order.filter((k) => m.has(k)), ...[...m.keys()].filter((k) => !order.includes(k)).sort()].map((k) => ({ key: k, label: label(k), values: m.get(k)! }));
  return {
    basis: inp.basis, years: cols, byMode: mk(modes, MODE_ORDER, modeText), byCategory: mk(cats, MIS_CATEGORIES, (k) => k), total, consignments: docs.map((s) => s.size),
    periodNote: inp.basis === 'ytd' ? `April to ${monthName} of each year` : 'April to March of each year',
  };
}
