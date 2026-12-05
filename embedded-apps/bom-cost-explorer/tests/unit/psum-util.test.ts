import { describe, expect, it } from 'vitest';
import { fgValues } from '@/lib/psum/view';
import { avgPerPc, hasSplit, plantAvgPerPc, utilOf, utilState, utilTotals } from '@/lib/psum/util';
import { buildWacFilter } from '@/lib/wac/filter';
import { unknownInclUtil } from '@/lib/psum/useSummary';
import type { WacRow } from '@/lib/wac/types';

const row = (p: Partial<WacRow> = {}): WacRow => ({
  Rowid: 1, Matnr: '400010165', Maktx: 'FG', Werks: 'UN13', Mtart: 'FERT', Zbrand: 'B', Prodha: 'P', Zskugrcodecrs: '', Zskugroupcrs: '', Uom: 'PC', Docs: 2, Batches: 1, DupDocs: 0, Qty: '201',
  ActRm: '10', ActPm: '5', ActPerf: '1', ActMat: '16', ActConv: '5.497512', ActLanded: '22', ActRecon: '0', VarpSel: '', VarpCmap: '', VarpCon: '', VarpAvg: '', FlagSel: '', FlagCmap: '', FlagCon: '', FlagAvg: '', Status: '', Msg: '',
  ActMach: '1.542289', ActLab: '2.985075', ActPow: '0.970149', ActStm: '0', ActCvel: '0', ActOth: '0',
  QpcMach: '1.004975', QpcLab: '2.512438', QpcPow: '1.507463', QpcStm: '0', QpcCvel: '0', UMach: 'MIN', ULab: 'MIN', UPow: 'KWH', UStm: '', UCvel: '', UtilState: 'X', ...p,
});

describe('Plant production summary: conversion split', () => {
  it('asks SAP for the quantities on the main selection only', () => {
    const f = { plants: ['UN13'], dateFrom: '2026-11-01', dateTo: '2026-11-30' };
    expect(buildWacFilter({ ...f, inclUtil: true }, 'ROWS')).toContain("InclUtil eq 'X'");
    expect(buildWacFilter(f, 'ROWS')).not.toContain('InclUtil');
    expect(buildWacFilter({ ...f, inclUtil: true }, 'COMP')).not.toContain('InclUtil');
    expect(unknownInclUtil(new Error("Property 'InclUtil' is invalid"))).toBe(true);
    expect(unknownInclUtil(new Error('timeout'))).toBe(false);
  });
  it('value and quantity of each part for a finished good (per piece x pieces)', () => {
    const u = utilOf(row());
    expect(u.mach.value?.toFixed(2)).toBe('310.00');
    expect(u.lab.value?.toFixed(2)).toBe('600.00');
    expect(u.pow.value?.toFixed(2)).toBe('195.00');
    expect(u.mach.qty?.toFixed(1)).toBe('202.0');
    expect([u.mach.unit, u.pow.unit]).toEqual(['MIN', 'KWH']);
  });
  it('not sent by SAP = not available, never 0; quantities only when SAP worked them out', () => {
    const old = row({ ActMach: undefined, QpcMach: undefined, UtilState: undefined });
    expect(utilOf(old).mach).toEqual({ value: null, qty: null, unit: 'MIN' });
    expect(hasSplit([old])).toBe(false);
    expect(utilOf(row({ UtilState: 'L' })).mach.qty).toBeNull();
    expect(utilState([row(), row({ UtilState: 'L' })])).toBe('L');
  });
  it('plant totals: a quantity total only for one unit', () => {
    const v = fgValues([row(), row({ Matnr: '2', Qty: '100', UMach: 'H' })]);
    const t = utilTotals(v);
    expect(t.mach.value?.toFixed(2)).toBe('464.23'); // 310 + 154.2289
    expect(t.mach.qty).toBeNull(); // MIN and H
    expect(t.lab.qty?.toFixed(1)).toBe('756.2'); // 505.0 + 251.2
  });
  it('average per piece: per FG, and quantity-weighted for the plant', () => {
    const a = avgPerPc(row());
    expect(a.total?.toFixed(6)).toBe('21.497512');
    expect(a.mach?.toFixed(6)).toBe('1.542289');
    const p = plantAvgPerPc(fgValues([row({ Qty: '100', ActRm: '10' }), row({ Matnr: '2', Qty: '300', ActRm: '20' })]));
    expect(p.rm?.toFixed(2)).toBe('17.50');
  });
});
