/**
 * Plant production summary: the conversion split. SAP (WacRowSet, EDSK9B0EU6) sends per piece the value of machine, labour, power, steam and the
 * conversion cost element (ZMB31_POUTILITY: cost elements 943201 / 943202 / 943204 / 943205 / 944201) and, with InclUtil, their activity
 * quantity per piece (machine and labour minutes, power kWh, steam kg, conversion pieces; units from SAP). Here: per piece x quantity
 * produced, added up (decimal.js), as the rest of the screen. '' from SAP (not updated yet) = not available, never 0.
 */
import Decimal from 'decimal.js';
import { dec } from '../wac/view';
import type { WacRow } from '../wac/types';
import type { FgValue } from './view';

const Z = new Decimal(0);

export type UtilKey = 'mach' | 'lab' | 'pow' | 'stm' | 'cvel';
export const UTIL_KEYS: UtilKey[] = ['mach', 'lab', 'pow', 'stm', 'cvel'];
export const UTIL_LABEL: Record<UtilKey, string> = { mach: 'Machine', lab: 'Labour', pow: 'Power', stm: 'Steam', cvel: 'Conversion' };
const F: Record<UtilKey, { act: keyof WacRow; qpc: keyof WacRow; unit: keyof WacRow }> = {
  mach: { act: 'ActMach', qpc: 'QpcMach', unit: 'UMach' },
  lab: { act: 'ActLab', qpc: 'QpcLab', unit: 'ULab' },
  pow: { act: 'ActPow', qpc: 'QpcPow', unit: 'UPow' },
  stm: { act: 'ActStm', qpc: 'QpcStm', unit: 'UStm' },
  cvel: { act: 'ActCvel', qpc: 'QpcCvel', unit: 'UCvel' },
};
const s = (r: WacRow, k: keyof WacRow) => String(r[k] ?? '').trim();

/** SAP sent the conversion split (EDSK9B0EU6 is in this system). */
export const hasSplit = (rows: WacRow[]): boolean => rows.some((r) => s(r, 'ActMach') !== '');
/** SAP worked out the activity quantities for this run (X); L = skipped, too many process orders. */
export const utilState = (rows: WacRow[]): '' | 'X' | 'L' => (rows.some((r) => r.UtilState === 'L') ? 'L' : rows.some((r) => r.UtilState === 'X') ? 'X' : '');

export interface UtilPart { value: Decimal | null; qty: Decimal | null; unit: string }
export type UtilSplit = Record<UtilKey, UtilPart> & { other: Decimal | null };

/** One finished good: value = per piece x quantity produced; quantity the same, only when SAP worked it out. */
export function utilOf(r: WacRow): UtilSplit {
  const qty = dec(r.Qty) ?? Z;
  const q = r.UtilState === 'X';
  const part = (k: UtilKey): UtilPart => {
    const a = dec(s(r, F[k].act)), p = dec(s(r, F[k].qpc));
    return { value: a ? a.times(qty) : null, qty: q && p ? p.times(qty) : null, unit: s(r, F[k].unit) };
  };
  const o = dec(s(r, 'ActOth'));
  return { mach: part('mach'), lab: part('lab'), pow: part('pow'), stm: part('stm'), cvel: part('cvel'), other: o ? o.times(qty) : null };
}

export interface UtilTotal { value: Decimal | null; qty: Decimal | null; unit: string }
/** Plant totals per part; a quantity total only when every finished good with a quantity has the same unit. */
export function utilTotals(values: FgValue[]): Record<UtilKey, UtilTotal> {
  const out = {} as Record<UtilKey, UtilTotal>;
  for (const k of UTIL_KEYS) {
    let value: Decimal | null = null, qty: Decimal | null = null;
    const units = new Set<string>();
    for (const v of values) {
      const p = utilOf(v.row)[k];
      if (p.value) value = (value ?? Z).plus(p.value);
      if (p.qty) { qty = (qty ?? Z).plus(p.qty); if (p.unit) units.add(p.unit); }
    }
    out[k] = { value, qty: units.size > 1 ? null : qty, unit: [...units][0] ?? '' };
  }
  return out;
}

export type AvgKey = 'rm' | 'pm' | 'perf' | UtilKey | 'other' | 'total';
export const AVG_KEYS: AvgKey[] = ['rm', 'pm', 'perf', 'mach', 'lab', 'pow', 'stm', 'cvel', 'other', 'total'];
export const AVG_LABEL: Record<AvgKey, string> = { rm: 'RM', pm: 'PM', perf: 'Perfume', ...UTIL_LABEL, other: 'Other', total: 'Total' };

/** Average cost per piece of each part: SAP's per-piece figures for one finished good; total = RM + PM + perfume + conversion (SAP's ActConv). */
export function avgPerPc(r: WacRow): Record<AvgKey, Decimal | null> {
  const n = (v: string | undefined) => dec(String(v ?? '').trim());
  const rm = n(r.ActRm), pm = n(r.ActPm), perf = n(r.ActPerf), conv = n(r.ActConv);
  const total = rm || pm || perf || conv ? (rm ?? Z).plus(pm ?? Z).plus(perf ?? Z).plus(conv ?? Z) : null;
  return { rm, pm, perf, mach: n(r.ActMach), lab: n(r.ActLab), pow: n(r.ActPow), stm: n(r.ActStm), cvel: n(r.ActCvel), other: n(r.ActOth), total };
}

/** Plant average per piece: each part's total value / total quantity produced (quantity-weighted). Parts SAP did not send stay null. */
export function plantAvgPerPc(values: FgValue[]): Record<AvgKey, Decimal | null> {
  const qty = values.reduce((t, v) => t.plus(v.qty), Z);
  const out = {} as Record<AvgKey, Decimal | null>;
  for (const k of AVG_KEYS) {
    let sum: Decimal | null = null;
    for (const v of values) { const p = avgPerPc(v.row)[k]; if (p) sum = (sum ?? Z).plus(p.times(v.qty)); }
    out[k] = sum && !qty.isZero() ? sum.div(qty) : null;
  }
  return out;
}
