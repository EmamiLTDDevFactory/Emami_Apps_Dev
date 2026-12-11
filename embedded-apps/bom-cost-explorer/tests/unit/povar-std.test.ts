import { describe, expect, it } from 'vitest';
import { BASIS_LABEL, breakupOf, byMaterial, ckReleased, crosses, hasCk } from '@/lib/povar/view';
import type { PoVarRow } from '@/lib/povar/fields';

const row = (o: Partial<PoVarRow> = {}): PoVarRow => ({
  Rowid: 1, Grain: 'O', Aufnr: '200483389', Matnr: '400014230', Maktx: 'FG', Mtart: 'FERT', Matkl: '', Cat: 'O', Werks: 'UN13', Charg: 'KU0866', PostType: '01', Mblnr: '', Mjahr: '',
  Budat: null, Erdat: '2026-11-30', Zbusiness: '', Crssku: '', Level: 0, Parent: '', IsWip: '', Menge: '54', Meins: 'PC', BaseUom: 'PC', FgQty: '54',
  Rm: '0', Pm: '0', Perf: '0', Oth: '0', Conv: '0', Cons: '0', Trd: '0', Total: '1417.5', ActPc: '26.25', Bwtar: '', Vprsv: 'S', Peinh: '1', Stprs: '23.95', Verpr: '0',
  StdPc: '23.95', StdVal: '0', VarVal: '124', VarFgPc: '0', DiffPct: '-9.62', Flag: '', Msg: '',
  CkPc: '23.95', CkKadky: '2026-10-01', CkStatus: 'FR', CkKlvar: 'PPC1', CkDiffPct: '-9.62', CkVarVal: '124', ...o,
});

describe('Std / pc = latest released costing, current standard = CMAP', () => {
  it('only a released estimate (FR) is the Std / pc', () => {
    expect(ckReleased(row())).toBe(true);
    expect(hasCk(row())).toBe(true);
    expect(ckReleased(row({ CkStatus: 'KA' }))).toBe(false);
    expect(hasCk(row({ CkStatus: 'KA' }))).toBe(false);
    expect(ckReleased(row({ CkStatus: '' }))).toBe(true); // an SAP without the status
  });
  it('an unreleased estimate never flags an order on the Std / pc; CMAP still does', () => {
    const r = row({ CkStatus: 'KA', CkDiffPct: '-30', DiffPct: '-1' });
    expect(crosses(r, 4, 'both', 'ck')).toBe(false);
    expect(crosses(r, 4, 'both', 'either')).toBe(false);
    expect(crosses(row({ CkStatus: 'KA', DiffPct: '-9' }), 4, 'both', 'mbew')).toBe(true);
  });
  it('labels', () => {
    expect(BASIS_LABEL.ck).toBe('Std / pc (released costing)');
    expect(BASIS_LABEL.mbew).toBe('Current standard (CMAP)');
  });
  it('cost breakup on material code', () => {
    const c = (Matnr: string, VarVal: string) => row({ Grain: 'C', Matnr, VarVal, StdPc: '1', ActPc: '1.1', Rowid: Number(Matnr.slice(-3)) });
    const b = breakupOf([c('151047016', '10'), c('000000000100006393', '-500'), c('151021908', '900'), row({ Grain: 'H' })]);
    expect(b.comps.map((r) => r.Matnr.replace(/^0+/, ''))).toEqual(['100006393', '151021908', '151047016']);
    expect(['B10', 'A2', '9', '10'].sort(byMaterial)).toEqual(['9', '10', 'A2', 'B10']);
  });
});
