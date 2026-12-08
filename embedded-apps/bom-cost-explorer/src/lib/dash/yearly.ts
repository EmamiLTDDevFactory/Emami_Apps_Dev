/** Year-wise sales (Costing dashboard, Sales view): a range over several financial years (April to March) is read as one SAP call per year, in parallel,
 *  so every call is small and fast; the overall figures are the sum of the years and the year-wise table comes free. */
import Decimal from 'decimal.js';
import type { SalesRow } from './types';

export interface FySegment { fy: string; label: string; from: string; to: string }
const p2 = (n: number) => String(n).padStart(2, '0');
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const fyStartYear = (day: string) => { const y = Number(day.slice(0, 4)), m = Number(day.slice(5, 7)); return m < 4 ? y - 1 : y; };
export const fyName = (startYear: number) => `FY ${startYear}-${p2((startYear + 1) % 100)}`;

/** The financial years a from/to range touches, each clipped to the range (an invalid or reversed range gives none). */
export function splitFy(from: string, to: string): FySegment[] {
  if (!DAY.test(from) || !DAY.test(to) || from > to) return [];
  const out: FySegment[] = [];
  for (let y = fyStartYear(from); y <= fyStartYear(to); y++) {
    const s = `${y}-04-01`, e = `${y + 1}-03-31`;
    const a = from > s ? from : s, b = to < e ? to : e;
    const partial = a !== s || b !== e;
    out.push({ fy: fyName(y), label: partial ? `${fyName(y)} (${a.split('-').reverse().join('.')} - ${b.split('-').reverse().join('.')})` : fyName(y), from: a, to: b });
  }
  return out;
}

const d = (v: string | number | null | undefined) => { try { return new Decimal(String(v ?? '0') || '0'); } catch { return new Decimal(0); } };
const key = (r: SalesRow) => [r.Grain, r.Zbrand, r.Prodha ?? '', r.Matnr, r.Vtweg, r.Vkorg ?? ''].join('|');

/** Sums the rows of several periods into one set (same grain, brand, product, material, channel, sales org). Quantities and values add up; the cost per piece
 *  is re-derived as total COGM / quantity that has a cost; SKU counts take the largest period. Each period was costed at its own year's actual cost. */
export function mergeSalesRows(parts: SalesRow[][]): SalesRow[] {
  if (parts.length === 1) return parts[0];
  const m = new Map<string, SalesRow>();
  for (const rows of parts) for (const r of rows) {
    const k = key(r), x = m.get(k);
    if (!x) { m.set(k, { ...r }); continue; }
    const add = (a: string, b: string) => d(a).plus(d(b)).toString();
    x.SoldQty = add(x.SoldQty, r.SoldQty); x.Gsv = add(x.Gsv, r.Gsv); x.Deductions = add(x.Deductions, r.Deductions); x.Nsv = add(x.Nsv, r.Nsv);
    x.CogmQty = add(x.CogmQty, r.CogmQty); x.NsvCmp = add(x.NsvCmp, r.NsvCmp); x.Cogm = add(x.Cogm, r.Cogm);
    x.SkuCnt = Math.max(x.SkuCnt, r.SkuCnt); x.SkuNocogm = Math.max(x.SkuNocogm, r.SkuNocogm);
    if (!x.Msg && r.Msg) x.Msg = r.Msg;
    if (!x.Maktx && r.Maktx) x.Maktx = r.Maktx;
  }
  for (const x of m.values()) x.CogmPc = d(x.CogmQty).gt(0) ? d(x.Cogm).div(d(x.CogmQty)).toString() : '0';
  return Array.from(m.values());
}

export interface YearTotals { fy: string; label: string; qty: Decimal; gsv: Decimal; deductions: Decimal; nsv: Decimal; nsvCmp: Decimal; cogm: Decimal; gm: Decimal; gmPct: Decimal | null; qtyGrowth: Decimal | null; nsvGrowth: Decimal | null }
/** Growth of a year over the one before it, in %, null for the first year or when the earlier year is zero. */
const growth = (cur: Decimal, prev: Decimal | undefined) => (prev && prev.gt(0) ? cur.minus(prev).div(prev).times(100) : null);

/** Brand-grain totals per year (the 'B' rows of each year), oldest year first, with the growth over the previous year. */
export function yearTotals(years: { seg: FySegment; rows: SalesRow[] }[]): YearTotals[] {
  const out: YearTotals[] = [];
  for (const { seg, rows } of years) {
    const b = rows.filter((r) => r.Grain === 'B');
    const sum = (f: (r: SalesRow) => string) => b.reduce((s, r) => s.plus(d(f(r))), new Decimal(0));
    const nsvCmp = sum((r) => r.NsvCmp), cogm = sum((r) => r.Cogm), gm = nsvCmp.minus(cogm), prev = out[out.length - 1];
    const qty = sum((r) => r.SoldQty), nsv = sum((r) => r.Nsv);
    out.push({ fy: seg.fy, label: seg.label, qty, gsv: sum((r) => r.Gsv), deductions: sum((r) => r.Deductions), nsv, nsvCmp, cogm, gm, gmPct: nsvCmp.gt(0) ? gm.div(nsvCmp).times(100) : null, qtyGrowth: growth(qty, prev?.qty), nsvGrowth: growth(nsv, prev?.nsv) });
  }
  return out;
}

export type YearMetric = 'qty' | 'gsv' | 'nsv' | 'gm' | 'gmPct';
export interface BrandYearRow { brand: string; values: (Decimal | null)[]; growth: (Decimal | null)[] }
/** Brand x year matrix of one metric (brand rows of each year); biggest brand first (by the latest year's value, then the sum). */
export function brandByYear(years: { seg: FySegment; rows: SalesRow[] }[], metric: YearMetric): BrandYearRow[] {
  const val = (r: SalesRow): Decimal | null => {
    if (metric === 'qty') return d(r.SoldQty); if (metric === 'gsv') return d(r.Gsv); if (metric === 'nsv') return d(r.Nsv);
    const cmp = d(r.NsvCmp), gm = cmp.minus(d(r.Cogm));
    return metric === 'gm' ? gm : cmp.gt(0) ? gm.div(cmp).times(100) : null;
  };
  const brands = new Set<string>();
  for (const y of years) for (const r of y.rows) if (r.Grain === 'B') brands.add(r.Zbrand);
  const out: BrandYearRow[] = Array.from(brands).map((brand) => {
    const values = years.map((y) => { const r = y.rows.find((x) => x.Grain === 'B' && x.Zbrand === brand); return r ? val(r) : null; });
    const growthOf = values.map((v, i) => (metric === 'gmPct' ? (v && values[i - 1] ? v.minus(values[i - 1] as Decimal) : null) : i > 0 && v && values[i - 1] ? growth(v, values[i - 1] as Decimal) : null));
    return { brand, values, growth: growthOf };
  });
  const sum = (r: BrandYearRow) => r.values.reduce((s: Decimal, v) => s.plus(v ?? 0), new Decimal(0));
  return out.sort((a, b) => (b.values[b.values.length - 1] ?? new Decimal(0)).comparedTo(a.values[a.values.length - 1] ?? new Decimal(0)) || sum(b).comparedTo(sum(a)));
}
