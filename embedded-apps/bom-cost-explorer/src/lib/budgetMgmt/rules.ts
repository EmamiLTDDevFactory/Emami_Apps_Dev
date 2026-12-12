/** Pure rules of the budget rate management screens: dates, material numbers, filters and the frontend validation. */
import Decimal from 'decimal.js';
import { LAST_PRICE_MODES, type BasePrcRow, type FrtDtlRow, type Segment, type ActionPayload, type AdjType, type BudHistGroup, type BudHistRow, type BudRateRow, type BudRateSrcDtlRow, type BudRateSrcRow, type HistoryFilter, type LastPriceMode, type RateEdit, type RateAction } from './types';

/** YYYYMMDD -> DD.MM.YYYY (anything else is shown as it is). */
export const showDate = (v: string) => (/^\d{8}$/.test(v) ? `${v.slice(6)}.${v.slice(4, 6)}.${v.slice(0, 4)}` : v);
/** <input type=date> value (YYYY-MM-DD) -> YYYYMMDD. */
export const toSapDate = (iso: string) => iso.replace(/-/g, '');
/** SAP date as <input type=date> value. */
export const toIsoDate = (sap: string) => (/^\d{8}$/.test(sap) ? `${sap.slice(0, 4)}-${sap.slice(4, 6)}-${sap.slice(6)}` : '');
/** SAP returns /Date(ms)/ for Edm.DateTime properties: normalised to YYYYMMDD. */
export function dateText(v: unknown): string {
  const s = String(v ?? '');
  const m = /^\/Date\((-?\d+)/.exec(s);
  if (!m) return s;
  const d = new Date(Number(m[1]));
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
}

export const padMatnr = (m: string) => { const t = m.trim().toUpperCase(); return /^\d+$/.test(t) ? t.padStart(18, '0') : t; };
export const stripZeros = (m: string) => (/^\d+$/.test(m) ? m.replace(/^0+(?=\d)/, '') : m);
export const csvList = (s: string) => Array.from(new Set(s.split(/[\s,;]+/).map((x) => x.trim().toUpperCase()).filter(Boolean)));
export const amount = (s: string) => Number(String(s).replace(/,/g, ''));

/** SAP fiscal year of a date (April start). */
export const fiscalYear = (d = new Date()) => String(d.getMonth() + 1 >= 4 ? d.getFullYear() : d.getFullYear() - 1);
/** The purchase history window of a fiscal year: the year before it (1 April - 31 March). */
export const defaultHistWindow = (gjahr: string) => { const y = Number(gjahr); return { from: `${y - 1}-04-01`, to: `${y}-03-31` }; };

export type Errors<K extends string = string> = Partial<Record<K, string>>;

export function validateHistory(f: HistoryFilter): Errors<keyof HistoryFilter> {
  const e: Errors<keyof HistoryFilter> = {};
  if (!f.land1) e.land1 = 'Country is required';
  if (!/^\d{4}$/.test(f.gjahr)) e.gjahr = 'Year must be 4 digits';
  if (!f.histFrom) e.histFrom = 'From date is required';
  if (!f.histTo) e.histTo = 'To date is required';
  if (f.histFrom && f.histTo && toSapDate(f.histFrom) >= toSapDate(f.histTo)) e.histFrom = 'From must be before To';
  const a = amount(f.catAFrom), b = amount(f.catBFrom);
  if (!Number.isFinite(a) || a <= 0) e.catAFrom = 'Enter the Category A limit';
  if (!Number.isFinite(b) || b <= 0) e.catBFrom = 'Enter the Category B limit';
  if (!e.catAFrom && !e.catBFrom && !(a > b)) e.catAFrom = 'Cat A limit must be greater than Cat B';
  return e;
}

export function validateEdit(r: RateEdit, base?: number): Errors<keyof RateEdit> {
  const e: Errors<keyof RateEdit> = {};
  if (r.adjType === 'P' || r.adjType === 'A') {
    const v = amount(r.adjValue);
    if (r.adjValue.trim() === '' || !Number.isFinite(v)) e.adjValue = 'Adjustment value is required';
    else if (r.adjType === 'P' && (v < -99 || v > 999)) e.adjValue = 'Percent must be between -99 and 999';
  }
  if (r.overrideRate.trim() !== '') {
    const o = amount(r.overrideRate);
    if (!Number.isFinite(o) || o <= 0) e.overrideRate = 'Override rate must be greater than 0';
    else if (!r.overrideRsn.trim()) e.overrideRsn = 'A reason is required with an override rate';
  }
  // The budgeted basic rate must stay above zero (a percent or amount adjustment can push it down, an override is checked above).
  if (base !== undefined && !e.adjValue && !e.overrideRate && r.overrideRate.trim() === '' && budgetedBasic(base, r) <= 0) e.adjValue = 'The budgeted basic rate would be zero or negative';
  return e;
}

export function validateAction(p: ActionPayload): Errors<'email' | 'reason' | 'gjahr' | 'land1'> {
  const e: Errors<'email' | 'reason' | 'gjahr' | 'land1'> = {};
  if (!p.email.trim()) e.email = 'Email is required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim())) e.email = 'Enter a valid email';
  if (!p.land1) e.land1 = 'Country is required';
  if (!/^\d{4}$/.test(p.gjahr)) e.gjahr = 'Year must be 4 digits';
  if (p.action === 'REJECT' && !p.reason.trim()) e.reason = 'A reason is required to reject';
  return e;
}

export const ACTION_FROM: Record<RateAction, { from: string; to: string }> = {
  SUBMIT: { from: 'D', to: 'S' }, APPROVE: { from: 'S', to: 'A' }, REJECT: { from: 'S', to: 'R' }, REVISE: { from: 'R', to: 'V' },
};
export const isEditable = (status: string) => status === 'D' || status === 'V';
export const adjLabel = (t: string): AdjType | string => t;

/**
 * History at material + country level: quantity and value are summed over the plants (the plant rows are kept for the drill-down), the average
 * rate is value / quantity. Country total and category are SAP's own country-level figures, the same on every plant row, so they are taken, not added.
 * A mixed unit of measure or currency across the plants is left blank rather than added up wrongly.
 */
export function groupHistory(rows: BudHistRow[]): BudHistGroup[] {
  const by = new Map<string, BudHistRow[]>();
  for (const r of rows) { const k = `${r.Matnr}|${r.Land1}`; by.set(k, [...(by.get(k) ?? []), r]); }
  return Array.from(by, ([key, plants]) => {
    const h = plants[0];
    const qty = plants.reduce((s, r) => s.plus(String(r.NetQty)), new Decimal(0));
    const val = plants.reduce((s, r) => s.plus(String(r.NetValue)), new Decimal(0));
    const same = (f: (r: BudHistRow) => string) => (plants.every((r) => f(r) === f(h)) ? f(h) : '');
    const mapOnly = isMapRow(plants);
    return {
      key, Matnr: h.Matnr, Maktx: h.Maktx, Land1: h.Land1, Mtart: same((r) => r.Mtart), Matkl: h.Matkl, Segment: segmentOf(same((r) => r.Mtart) || h.Mtart, h.Matkl), BaseUom: same((r) => r.BaseUom), Currency: same((r) => r.Currency),
      NetQty: qty.toNumber(), NetValue: val.toNumber(), AvgRate: qty.isZero() ? (mapOnly ? mapRate(plants) : 0) : val.div(qty).toNumber(), CtryValue: h.CtryValue, Matcat: h.Matcat,
      plants: [...plants].sort((a, b) => a.Werks.localeCompare(b.Werks)),
      ...(mapOnly ? { MapOnly: true } : {}),
    };
  });
}

/**
 * (29.11.2026) A material NOT bought in the history window but consumed (movement 261): SAP sends it with nil quantity and value and its moving average
 * price (MBEW) as the average rate. It shows that price only: no last purchase price, no avg base price, and the rate taken is the moving average price.
 * A bought material never comes with nil quantity and a price, so nothing else is affected.
 */
export const isMapRow = (plants: Pick<BudHistRow, 'NetQty' | 'NetValue' | 'AvgRate'>[]): boolean =>
  plants.length > 0 && plants.every((r) => r.NetQty === 0 && r.NetValue === 0) && plants.some((r) => r.AvgRate > 0);
/** The moving average price of such a material (SAP sends one country row; several rows: their average). */
const mapRate = (plants: Pick<BudHistRow, 'AvgRate'>[]): number => {
  const p = plants.filter((r) => r.AvgRate > 0);
  return p.length ? p.reduce((a, r) => a.plus(String(r.AvgRate)), new Decimal(0)).div(p.length).toNumber() : 0;
};

/** Biggest country total first (the order of the History table). */
export const sortByCountryTotal = (groups: BudHistGroup[]): BudHistGroup[] => [...groups].sort((a, b) => b.CtryValue - a.CtryValue);

/** Projected rate = the latest rate of the rate sources (greatest ValidFrom, INR per piece); null when there is none. */
export function latestSourceRate(rows: BudRateSrcRow[]): number | null {
  let best: BudRateSrcRow | null = null;
  for (const r of rows) if (r.RatePc > 0 && (!best || r.ValidFrom > best.ValidFrom)) best = r;
  return best ? best.RatePc : null;
}

/** Projected value = quantity x projected rate. */
export const projectedValue = (qty: number, rate: number): number => new Decimal(String(qty)).times(String(rate)).toNumber();

/** Material filter (number or description, a comma / space list matches any) and category filter (A / B / C, none = all) of the loaded History. */
export function filterHistory(groups: BudHistGroup[], q: string, cats: string[]): BudHistGroup[] {
  const terms = q.split(/[\s,;]+/).map((t) => t.trim().toLowerCase()).filter(Boolean);
  return groups.filter((g) => (!cats.length || cats.includes(g.Matcat))
    && (!terms.length || terms.some((t) => g.Matnr.toLowerCase().includes(t) || stripZeros(g.Matnr).toLowerCase().includes(t) || g.Maktx.toLowerCase().includes(t))));
}


/* ---- Rate derivation (spec sections 7-10): the client-side preview of what the adjustment and override give. SAP stays the source of truth. ---- */

/** Rate source codes as the History drill-down (BudRateSrcSet) and BOM costing name them, folded to the priority codes (CONTRACT, INFOREC, MARKT, CONSUMP, MBEW = C-Map). */
export function srcCode(s: string): string {
  const c = String(s ?? '').trim().toUpperCase().replace(/[\s_-]+/g, '');
  if (c.startsWith('CONT')) return 'CONTRACT';
  if (c.startsWith('INFO')) return 'INFOREC';
  if (c.startsWith('MARK')) return 'MARKT';
  if (c.startsWith('CONS')) return 'CONSUMP';
  if (c === 'MBEW' || c === 'CMAP' || c === 'MAP') return 'MBEW';
  return c;
}
/** C-Map (SAP's moving average price): no freight / delivery conditions (spec 7.3 and 9.1). */
export const isCMap = (src: string) => srcCode(src) === 'MBEW';
/** Freight applies to Contract, Info record, a manual rate and a selected rate of one of those; not to C-Map. */
export const freightApplies = (src: string) => !isCMap(src);

/** Base x (1 + percent / 100) or base + amount; no adjustment returns the base. */
export function adjustRate(base: number, type: string, value: number): number {
  if (type === 'P') return new Decimal(String(base)).times(new Decimal(100).plus(String(value)).div(100)).toNumber();
  if (type === 'A') return new Decimal(String(base)).plus(String(value)).toNumber();
  return base;
}
/** The budgeted basic rate of an edit: the override when one is entered (section 10), else the base with the adjustment. */
export function budgetedBasic(base: number, e: RateEdit): number {
  const o = amount(e.overrideRate);
  if (e.overrideRate.trim() !== '' && Number.isFinite(o)) return o;
  if (e.adjType === 'N') return base;
  const v = amount(e.adjValue);
  return Number.isFinite(v) && e.adjValue.trim() !== '' ? adjustRate(base, e.adjType, v) : base;
}
/** Landed rate = budgeted basic rate + the applicable delivery conditions. */
export const landedRate = (basic: number, freight: number, applies: boolean): number => (applies ? new Decimal(String(basic)).plus(String(freight)).toNumber() : basic);

/** First source of the priority list that has a rate, with its latest rate (greatest ValidFrom); null when none has. Spec 7.2. */
export function pickByPriority<T extends { RateSrc: string; RatePc: number; ValidFrom: string }>(rows: T[], prio: readonly string[]): { source: string; rate: number; row: T } | null {
  for (const p of prio) {
    const code = srcCode(p);
    let best: T | null = null;
    for (const r of rows) if (srcCode(r.RateSrc) === code && r.RatePc > 0 && (!best || r.ValidFrom > best.ValidFrom)) best = r;
    if (best) return { source: code, rate: best.RatePc, row: best };
  }
  return null;
}
/** Market rate for comparison: the latest rate of the market source, null when there is none. */
export function marketRate(rows: BudRateSrcRow[]): BudRateSrcRow | null {
  let best: BudRateSrcRow | null = null;
  for (const r of rows) if (srcCode(r.RateSrc) === 'MARKT' && r.RatePc > 0 && (!best || r.ValidFrom > best.ValidFrom)) best = r;
  return best;
}
/** Category C: the latest Info record first, then C-Map (MBEW). */
export const C_PRIORITY = ['INFOREC', 'MBEW'] as const;
/** Default priority of Category B (spec 7.2): Contract, Info record, C-Map. */
export const DEFAULT_B_PRIORITY = ['CONTRACT', 'INFOREC', 'MBEW'] as const;

/** Rule and breakup of a rate row by category (spec 7-10): which rule gave the derived rate, and the steps from source rate to landed rate. */
export interface RateBreakup { rule: string; steps: { k: string; v: number; curr?: string }[] }
export function rateBreakup(r: BudRateRow, prio: readonly string[] = DEFAULT_B_PRIORITY): RateBreakup {
  const src = r.RateSrc || '—';
  const overriding = r.OverrideRate > 0;
  const adj = r.AdjType === 'P' || r.AdjType === 'A';
  const sign = (v: number) => (v < 0 ? '−' : '+');
  const adjText = r.AdjType === 'P' ? `${sign(r.AdjValue)}${Math.abs(r.AdjValue)}%` : `${sign(r.AdjValue)}${Math.abs(r.AdjValue)}`;
  const base = r.Matcat === 'A' ? 'Category A' : r.Matcat === 'B' ? `Category B (priority ${prio.map(srcCode).join(' › ')})` : r.Matcat === 'C' ? 'Category C (latest Info record, else avg base price)' : 'Category';
  const how = overriding ? (r.Matcat === 'A' ? 'manual rate' : 'override rate') : adj ? (r.AdjType === 'P' ? `percentage adjustment ${adjText}` : `absolute adjustment ${adjText}`) : r.Matcat === 'A' ? 'selected rate' : `source rate (${src})`;
  const steps: RateBreakup['steps'] = [{ k: `Source rate (${src})`, v: r.SrcRate }];
  if (overriding) steps.push({ k: 'Override', v: r.OverrideRate });
  else if (adj) steps.push({ k: `Adjustment ${adjText}`, v: adjustRate(r.SrcRate, r.AdjType, r.AdjValue) });
  steps.push({ k: 'Derived basic', v: r.DerivedRate });
  if (freightApplies(r.RateSrc) || overriding) steps.push({ k: 'Freight', v: r.FrtTotal });
  steps.push({ k: 'Landed', v: r.LandedRate });
  return { rule: `${base}: ${how}`, steps };
}

/**
 * Rule and breakup of a material before any rate is saved, from its BudRateSrcDtlSet rows (BASE = average base price, INFO / CONT = last Info record / Contract price).
 * The set carries no consumption, C-Map or market rows, so: A = the last purchase price (Info record / Contract in the chosen order) else the average base price;
 * B = the priority list (Contract / Info record) else the average base price; C = the latest Info record else the average base price.
 * Each row also carries its freight line items, total and landed rate.
 */
export function historyBreakup(cat: string, rows: BudRateSrcDtlRow[], prio: readonly string[] = DEFAULT_B_PRIORITY, mode: LastPriceMode = 'IR_C'): RateBreakup & { derived: number | null; pick: BudRateSrcDtlRow | null } {
  const latest = (code: string) => { let b: BudRateSrcDtlRow | null = null; for (const r of rows) if (r.RatePc > 0 && srcCode(r.RateSrc) === code && (!b || r.ValidFrom > b.ValidFrom)) b = r; return b; };
  const step = (k: string, r: BudRateSrcDtlRow | null) => ({ k, v: r ? r.RatePc : 0 });
  const out = (pick: BudRateSrcDtlRow | null, rule: string) => ({ pick, derived: pick ? pick.RatePc : null, rule, steps: pick ? [step(`${pick.RateSrc}`, pick)] : [] });
  const base = latest('BASE');
  if (cat === 'A') {
    const lp = lastPrice(rows, mode);
    return lp ? out(lp.row, `Category A: last purchase price (${LAST_PRICE_MODES.find((m) => m.v === mode)?.label}) — ${srcCode(lp.row.RateSrc)}`) : out(base, `Category A: no Info record / Contract price${base ? ' — avg base price' : ''}`);
  }
  if (cat === 'B') {
    const order = prio.map(srcCode).filter((c) => c === 'CONTRACT' || c === 'INFOREC');
    const list = order.length ? order : ['CONTRACT', 'INFOREC'];
    for (const c of list) { const b = latest(c); if (b) return out(b, `Category B: priority ${list.join(' › ')} — first valid is ${c}`); }
    return out(base, `Category B: priority ${list.join(' › ')} — none has a price${base ? ', avg base price' : ''}`);
  }
  if (cat === 'C') {
    const b = latest('INFOREC');
    return b ? out(b, 'Category C: latest Info record') : out(base, `Category C: no Info record${base ? ' — avg base price' : ''}`);
  }
  return out(null, '—');
}

/** Category B source priority as set in Rates & Edit (kept in this browser); the default when none is saved. */
export function readBPriority(): string[] {
  try { const v = JSON.parse(localStorage.getItem('bud-mgmt-b-priority') ?? 'null'); if (Array.isArray(v) && v.length) return v.map(String); } catch { /* default */ }
  return [...DEFAULT_B_PRIORITY];
}


/** Average base price of BudRateSrcDtlSet (source BASE, weighted average, material + country level); null when the material has none. */
export function avgBasePrice(rows: BudRateSrcDtlRow[]): BudRateSrcDtlRow | null {
  let b: BudRateSrcDtlRow | null = null;
  for (const r of rows) if (r.RateSrc.trim().toUpperCase() === 'BASE' && r.RatePc > 0 && (!b || r.ValidFrom > b.ValidFrom)) b = r;
  return b;
}
const LAST_ORDER: Record<LastPriceMode, readonly string[]> = { IR_C: ['INFOREC', 'CONTRACT'], C_IR: ['CONTRACT', 'INFOREC'], IR: ['INFOREC'], C: ['CONTRACT'] };
/** Last price: the first source of the chosen priority (Info record / Contract) that has a price, its latest one (material + company code level); null when none has. */
export function lastPrice(rows: BudRateSrcDtlRow[], mode: LastPriceMode): { source: string; row: BudRateSrcDtlRow } | null {
  for (const code of LAST_ORDER[mode]) {
    let b: BudRateSrcDtlRow | null = null;
    for (const r of rows) if (srcCode(r.RateSrc) === code && r.RatePc > 0 && (!b || r.ValidFrom > b.ValidFrom)) b = r;
    if (b) return { source: code, row: b };
  }
  return null;
}

/** Browser keys shared by the History and Rates tabs: the global Last Price priority and the History rate basis. */
export const LASTP_KEY = 'bud-mgmt-lastprice-mode';
export const BASIS_KEY = 'bud-mgmt-hist-basis';
export const CATBASIS_KEY = 'bud-mgmt-hist-catbasis';
export const CATLASTP_KEY = 'bud-mgmt-lastprice-bycat';
/** Rate basis of the History projection: the average base price or the last price (Info record / Contract). */
export type RateBasis = 'AVG' | 'LAST';
export const RATE_BASES: { v: RateBasis; label: string }[] = [{ v: 'AVG', label: 'Avg base price' }, { v: 'LAST', label: 'Last purchase price' }];

/* ---- Column filters (every column of the tables): one expression per column ---- */
export type ColFilters = Record<string, string>;
/**
 * Does a cell match the filter expression? Text: contains, any case. Numbers also take `>10`, `>=10`, `<10`, `<=10`, `=10`, `!=10` and ranges `10..20`.
 * `blank` matches an empty cell, `!blank` a filled one. Several expressions separated by `|` match any (a, b).
 */
export function matchExpr(value: string | number | null | undefined, expr: string): boolean {
  const e = expr.trim();
  if (!e) return true;
  if (e.includes('|')) return e.split('|').some((x) => matchExpr(value, x));
  const empty = value === null || value === undefined || value === '' || (typeof value === 'number' && Number.isNaN(value));
  const low = e.toLowerCase();
  if (low === 'blank') return empty;
  if (low === '!blank') return !empty;
  if (empty) return false;
  const num = typeof value === 'number' ? value : null;
  const n = (t: string) => Number(t.replace(/,/g, ''));
  if (num !== null) {
    const op = /^(>=|<=|!=|>|<|=)\s*(-?[\d.,]+)$/.exec(e);
    if (op) { const x = n(op[2]); if (Number.isFinite(x)) return op[1] === '>' ? num > x : op[1] === '>=' ? num >= x : op[1] === '<' ? num < x : op[1] === '<=' ? num <= x : op[1] === '=' ? Math.abs(num - x) < 1e-9 : Math.abs(num - x) >= 1e-9; }
    const rg = /^(-?[\d.,]+)\s*\.\.\s*(-?[\d.,]+)$/.exec(e);
    if (rg) { const a = n(rg[1]), b = n(rg[2]); if (Number.isFinite(a) && Number.isFinite(b)) return num >= Math.min(a, b) && num <= Math.max(a, b); }
    return [String(num), num.toFixed(2), num.toFixed(3), num.toLocaleString('en-IN')].some((t) => t.toLowerCase().includes(low));
  }
  return String(value).toLowerCase().includes(low);
}
/** True when every column filter matches the row's values. */
export const rowMatches = (vals: Record<string, string | number | null | undefined>, filters: ColFilters): boolean =>
  Object.entries(filters).every(([k, e]) => !e.trim() || matchExpr(vals[k], e));

/** Freight line items as text: `ZFR4 9.78 + ZOTC 17.31`; empty when there are none. */
export const freightText = (lines: { cond: string; rate: number }[]): string => lines.map((l) => `${l.cond || '—'} ${l.rate.toFixed(2)}`).join(' + ');


/** The calculation behind the Avg Base Price: weighted average = total value / total quantity over the purchase-order lines (BasePrcDetSet rows of type D). */
export interface BasePrcBreakup {
  lines: (BasePrcRow & { rate: number | null; qtyShare: number })[];
  totalQty: number; totalValue: number; avg: number | null;
  /** SAP's own summary row (type S), when it sent one. */
  sapAvg: number | null; sapQty: number | null; sapValue: number | null; agrees: boolean;
  byVendor: { vendor: string; qty: number; value: number; avg: number | null; qtyShare: number; /** LFA1 name ('' when SAP sent none) */ vendorName?: string }[];
  byMonth: { month: string; qty: number; value: number; avg: number | null }[];
  currency: string; uom: string;
}
/** The PO lines (no SAP summary row) whose goods receipt was posted inside the selection screen's From / To window (any date text with 8 digits, yyyymmdd compare). Without a usable window every row is kept. */
export function basePrcInWindow(rows: BasePrcRow[], from?: string, to?: string): BasePrcRow[] {
  const f = (from ?? '').replace(/\D/g, ''), t = (to ?? '').replace(/\D/g, '');
  if (f.length !== 8 && t.length !== 8) return rows;
  return rows.filter((r) => r.Rowtype !== 'S' && (f.length !== 8 || r.Podate >= f) && (t.length !== 8 || r.Podate <= t));
}

/** BudRateSrcDtlSet's BASE row is SAP's average over the last year; restate it as the weighted average of the POs inside the window (no PO in the window = no base price). */
export function withWindowBase(dtl: BudRateSrcDtlRow[], po: BasePrcRow[], from?: string, to?: string): BudRateSrcDtlRow[] {
  if ((from ?? '').replace(/\D/g, '').length !== 8 && (to ?? '').replace(/\D/g, '').length !== 8) return dtl;
  const avg = basePrcBreakup(basePrcInWindow(po, from, to)).avg;
  const isBase = (r: BudRateSrcDtlRow) => r.RateSrc.trim().toUpperCase() === 'BASE';
  if (avg === null) return dtl.filter((r) => !isBase(r));
  return dtl.map((r) => (isBase(r) ? { ...r, Rate: avg, RatePc: avg, PriceUnit: 1, LandedRate: r.LandedRate > 0 ? avg + r.FrtTotal : r.LandedRate } : r));
}

export function basePrcBreakup(rows: BasePrcRow[]): BasePrcBreakup {
  const det = rows.filter((r) => r.Rowtype !== 'S');
  const sum = rows.find((r) => r.Rowtype === 'S') ?? null;
  const qty = det.reduce((a, r) => a.plus(String(r.Qtybase)), new Decimal(0));
  const val = det.reduce((a, r) => a.plus(String(r.Valuelocal)), new Decimal(0));
  const rate = (v: Decimal, q: Decimal) => (q.isZero() ? null : v.div(q).toNumber());
  const lines = [...det].sort((a, b) => b.Podate.localeCompare(a.Podate) || a.Ebeln.localeCompare(b.Ebeln)).map((r) => ({
    ...r, rate: r.Qtybase === 0 ? null : new Decimal(String(r.Valuelocal)).div(String(r.Qtybase)).toNumber(), qtyShare: qty.isZero() ? 0 : new Decimal(String(r.Qtybase)).div(qty).toNumber(),
  }));
  const group = <K extends string>(key: (r: BasePrcRow) => K) => {
    const m = new Map<K, { q: Decimal; v: Decimal }>();
    for (const r of det) { const k = key(r); const g = m.get(k) ?? { q: new Decimal(0), v: new Decimal(0) }; g.q = g.q.plus(String(r.Qtybase)); g.v = g.v.plus(String(r.Valuelocal)); m.set(k, g); }
    return m;
  };
  const names = new Map<string, string>();
  for (const r of det) if (r.Vendname && !names.has(r.Vendor || '—')) names.set(r.Vendor || '—', r.Vendname);
  const byVendor = Array.from(group((r) => r.Vendor || '—'), ([vendor, g]) => ({ vendor, qty: g.q.toNumber(), value: g.v.toNumber(), avg: rate(g.v, g.q), qtyShare: qty.isZero() ? 0 : g.q.div(qty).toNumber(), ...(names.has(vendor) ? { vendorName: names.get(vendor) } : {}) })).sort((a, b) => b.value - a.value);
  const byMonth = Array.from(group((r) => (/^\d{8}$/.test(r.Podate) ? `${r.Podate.slice(0, 4)}-${r.Podate.slice(4, 6)}` : '—')), ([month, g]) => ({ month, qty: g.q.toNumber(), value: g.v.toNumber(), avg: rate(g.v, g.q) })).sort((a, b) => a.month.localeCompare(b.month));
  const avg = rate(val, qty);
  const sapAvg = sum ? sum.Wtdavglocal : null;
  return {
    lines, totalQty: qty.toNumber(), totalValue: val.toNumber(), avg, sapAvg, sapQty: sum ? sum.Qtybase : null, sapValue: sum ? sum.Valuelocal : null,
    agrees: avg !== null && sapAvg !== null && Math.abs(avg - sapAvg) < 0.0005, byVendor, byMonth,
    currency: det.find((r) => r.Localcurr)?.Localcurr ?? '', uom: det.find((r) => r.Baseunit)?.Baseunit ?? '',
  };
}


/** The PO lines of the breakup grouped by purchase order (07.12.2026): one group per PO with its quantity, value and weighted rate, the lines inside it
 *  (dates newest first, then item). Groups are ordered by their latest posting date, newest first. */
export interface BasePrcPoGroup { po: string; vendor: string; vendorName: string; plants: string[]; lastDate: string; qty: number; value: number; rate: number | null; qtyShare: number; uom: string; lines: BasePrcBreakup['lines'] }
export function basePrcByPo(lines: BasePrcBreakup['lines']): BasePrcPoGroup[] {
  const m = new Map<string, BasePrcBreakup['lines']>();
  for (const l of lines) { const k = l.Ebeln || '—'; const a = m.get(k); if (a) a.push(l); else m.set(k, [l]); }
  const total = lines.reduce((a, l) => a.plus(String(l.Qtybase)), new Decimal(0));
  return Array.from(m, ([po, ls]) => {
    const q = ls.reduce((a, l) => a.plus(String(l.Qtybase)), new Decimal(0));
    const v = ls.reduce((a, l) => a.plus(String(l.Valuelocal)), new Decimal(0));
    const sorted = [...ls].sort((a, b) => b.Podate.localeCompare(a.Podate) || a.Ebelp.localeCompare(b.Ebelp));
    return {
      po, vendor: ls[0].Vendor, vendorName: ls.find((l) => l.Vendname)?.Vendname ?? '', plants: Array.from(new Set(ls.map((l) => l.Plant).filter(Boolean))),
      lastDate: sorted[0].Podate, qty: q.toNumber(), value: v.toNumber(), rate: q.isZero() ? null : v.div(q).toNumber(), qtyShare: total.isZero() ? 0 : q.div(total).toNumber(),
      uom: ls.find((l) => l.Baseunit)?.Baseunit ?? '', lines: sorted,
    };
  }).sort((a, b) => b.lastDate.localeCompare(a.lastDate) || a.po.localeCompare(b.po));
}


/** Freight of a material in a country over the history window: the condition types (each total amount ÷ total quantity = rate per unit) and the freight total per unit,
 *  which is the sum of the per-unit rates of ALL condition types (SAP also sends it as the 'TOTA' row; the app's own sum is the check). Landed rate = final basic rate + freight total. */
export interface FrtBreakup { lines: (FrtDtlRow & { share: number })[]; total: number; sapTotal: number | null; agrees: boolean; currency: string; landed: number | null }
export function frtBreakup(rows: FrtDtlRow[], finalBasic: number | null = null): FrtBreakup {
  const det = rows.filter((r) => !r.isTotal);
  const sum = det.reduce((a, r) => a.plus(String(r.avgRate)), new Decimal(0));
  const tot = rows.find((r) => r.isTotal) ?? null;
  const total = tot ? tot.avgRate : sum.toNumber();
  const lines = det.map((r) => ({ ...r, share: total === 0 ? 0 : r.avgRate / total }));
  return { lines, total, sapTotal: tot ? tot.avgRate : null, agrees: !tot || sum.minus(String(tot.avgRate)).abs().lt('0.0005'), currency: rows.find((r) => r.curr)?.curr ?? '', landed: finalBasic === null ? null : new Decimal(String(total)).plus(String(finalBasic)).toNumber() };
}

/** Perfume = material type ROH with material group 106; every other material is Raw Material. */
export const isPerfume = (mtart: string, matkl: string): boolean => mtart.trim().toUpperCase() === 'ROH' && matkl.trim().replace(/^0+(?=\d)/, '') === '106';
export const segmentOf = (mtart: string, matkl: string): Segment => (isPerfume(mtart, matkl) ? 'Perfume' : 'Raw Material');

/* ---------- Avg base price breakup charts (27.11.2026: the old chart gave every PO line an equal bar, so a 1 KG line weighed as much as a 20,000 KG one
   and the weighted average looked wrong) ---------- */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export interface BasePrcMonth { month: string; label: string; /** weighted average of the month (value / quantity); null when nothing was bought */ rate: number | null; qty: number; value: number; lines: number }
/** One point per calendar month from the first to the last GR posting date (months without a purchase kept, empty), each the weighted average of its lines. */
export function basePrcMonthly(b: Pick<BasePrcBreakup, 'lines'>): BasePrcMonth[] {
  const m = new Map<string, { q: Decimal; v: Decimal; n: number }>();
  for (const l of b.lines) {
    if (!/^\d{8}$/.test(l.Podate)) continue;
    const k = `${l.Podate.slice(0, 4)}-${l.Podate.slice(4, 6)}`;
    const g = m.get(k) ?? { q: new Decimal(0), v: new Decimal(0), n: 0 };
    g.q = g.q.plus(String(l.Qtybase)); g.v = g.v.plus(String(l.Valuelocal)); g.n++;
    m.set(k, g);
  }
  const keys = [...m.keys()].sort();
  if (!keys.length) return [];
  const out: BasePrcMonth[] = [];
  let [y, mo] = keys[0].split('-').map(Number);
  const [ey, em] = keys[keys.length - 1].split('-').map(Number);
  while (y < ey || (y === ey && mo <= em)) {
    const k = `${y}-${String(mo).padStart(2, '0')}`;
    const g = m.get(k);
    out.push({ month: k, label: `${MONTHS[mo - 1]} ${String(y).slice(2)}`, rate: g && !g.q.isZero() ? g.v.div(g.q).toNumber() : null, qty: g ? g.q.toNumber() : 0, value: g ? g.v.toNumber() : 0, lines: g?.n ?? 0 });
    mo++; if (mo > 12) { mo = 1; y++; }
  }
  return out;
}
export interface BasePrcPoint { t: number; date: string; rate: number; qty: number; value: number; po: string; vendor: string }
/** One dot per PO line with a quantity: x = GR posting date, y = its rate, size = its quantity. */
export function basePrcPoints(b: Pick<BasePrcBreakup, 'lines'>): BasePrcPoint[] {
  return b.lines.filter((l) => l.rate !== null && /^\d{8}$/.test(l.Podate)).map((l) => ({
    t: Date.UTC(Number(l.Podate.slice(0, 4)), Number(l.Podate.slice(4, 6)) - 1, Number(l.Podate.slice(6))), date: showDate(l.Podate), rate: l.rate as number, qty: l.Qtybase, value: l.Valuelocal,
    po: `${l.Ebeln}/${l.Ebelp}`, vendor: l.Vendname ? `${l.Vendor} · ${l.Vendname}` : l.Vendor,
  })).sort((a, c) => a.t - c.t);
}

/**
 * The overall delivery charge of a material (the "Delivery Charges" of the History screen and what plant HO00 / plants without a charge of their own get):
 * the plain average of the plant totals of the plants that have a charge (plants left out and plants without a charge not counted).
 */
export function overallFrt(plants: { Total: number; Excluded: boolean }[]): { total: number; n: number } {
  const own = plants.filter((p) => !p.Excluded && p.Total > 0);
  return { total: own.length ? own.reduce((a, p) => a + p.Total, 0) / own.length : 0, n: own.length };
}
