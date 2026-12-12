import { describe, expect, it } from 'vitest';
import { brandByYear, mergeSalesRows, splitFy, yearTotals } from '@/lib/dash/yearly';
import type { SalesRow } from '@/lib/dash/types';

const row = (o: Partial<SalesRow>): SalesRow => ({ Grain: 'B', Zbrand: 'B1', Matnr: '', Maktx: '', Matkl: '', Vtweg: '', VtwegTxt: '', SoldQty: '0', Gsv: '0', Deductions: '0', Nsv: '0', CogmQty: '0', NsvCmp: '0', Cogm: '0', CogmPc: '0', SkuCnt: 1, SkuNocogm: 0, Msg: '', ...o });

describe('splitFy', () => {
  it('splits a three-year range into financial years, clipping the ends', () => {
    const s = splitFy('2024-04-01', '2026-12-07');
    expect(s.map((x) => x.fy)).toEqual(['FY 2024-25', 'FY 2025-26', 'FY 2026-27']);
    expect(s[0]).toMatchObject({ from: '2024-04-01', to: '2025-03-31', label: 'FY 2024-25' });
    expect(s[2]).toMatchObject({ from: '2026-04-01', to: '2026-12-07' }); expect(s[2].label).toContain('07.12.2026');
  });
  it('one year, a range inside a year, and a range over the March / April turn', () => {
    expect(splitFy('2026-04-01', '2027-03-31')).toHaveLength(1);
    expect(splitFy('2026-05-10', '2026-06-10')).toEqual([{ fy: 'FY 2026-27', label: 'FY 2026-27 (10.05.2026 - 10.06.2026)', from: '2026-05-10', to: '2026-06-10' }]);
    expect(splitFy('2026-03-31', '2026-04-01').map((x) => x.fy)).toEqual(['FY 2025-26', 'FY 2026-27']);
  });
  it('bad or reversed dates give nothing', () => { expect(splitFy('', '2026-01-01')).toEqual([]); expect(splitFy('2026-02-01', '2026-01-01')).toEqual([]); });
});

describe('mergeSalesRows', () => {
  it('adds the years of a brand and re-derives the cost per piece', () => {
    const a = row({ SoldQty: '100', Gsv: '1000', Nsv: '900', Deductions: '100', CogmQty: '100', NsvCmp: '900', Cogm: '500', CogmPc: '5' });
    const b = row({ SoldQty: '300', Gsv: '3600', Nsv: '3300', Deductions: '300', CogmQty: '300', NsvCmp: '3300', Cogm: '2100', CogmPc: '7' });
    const [m] = mergeSalesRows([[a], [b]]);
    expect(m.SoldQty).toBe('400'); expect(m.Gsv).toBe('4600'); expect(m.Nsv).toBe('4200'); expect(m.Cogm).toBe('2600'); expect(m.CogmPc).toBe('6.5');
  });
  it('keeps different SKUs / channels apart and a single part untouched', () => {
    const s1 = row({ Grain: 'S', Matnr: '1', Vtweg: '10', SoldQty: '5' }), s2 = row({ Grain: 'S', Matnr: '1', Vtweg: '20', SoldQty: '7' });
    expect(mergeSalesRows([[s1], [s2]])).toHaveLength(2);
    const only = [s1]; expect(mergeSalesRows([only])).toBe(only);
  });
});

describe('year totals and brand matrix', () => {
  const segs = splitFy('2025-04-01', '2026-12-07');
  const years = [
    { seg: segs[0], rows: [row({ Zbrand: 'B1', SoldQty: '100', Gsv: '1000', Nsv: '800', NsvCmp: '800', Cogm: '600' }), row({ Zbrand: 'B2', SoldQty: '50', Nsv: '200', NsvCmp: '200', Cogm: '100' })] },
    { seg: segs[1], rows: [row({ Zbrand: 'B1', SoldQty: '150', Gsv: '1500', Nsv: '1200', NsvCmp: '1200', Cogm: '900' })] },
  ];
  it('totals per year with growth over the previous year', () => {
    const t = yearTotals(years);
    expect(t[0].qty.toNumber()).toBe(150); expect(t[0].qtyGrowth).toBeNull();
    expect(t[1].qty.toNumber()).toBe(150); expect(t[1].qtyGrowth?.toNumber()).toBe(0);
    expect(t[1].nsvGrowth?.toNumber()).toBe(20);   // 1000 -> 1200
    expect(t[1].gmPct?.toNumber()).toBe(25);
  });
  it('brand by year: a brand missing in a year is empty, biggest brand of the latest year first', () => {
    const m = brandByYear(years, 'qty');
    expect(m.map((r) => r.brand)).toEqual(['B1', 'B2']);
    expect(m[0].values.map((v) => v?.toNumber())).toEqual([100, 150]); expect(m[0].growth[1]?.toNumber()).toBe(50);
    expect(m[1].values[1]).toBeNull();
    expect(brandByYear(years, 'gmPct')[0].values[0]?.toNumber()).toBe(25);
  });
});
