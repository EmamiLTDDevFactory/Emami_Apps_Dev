import { describe, expect, it } from 'vitest';
import Decimal from 'decimal.js';
import { ckCompare, clubAssemblies } from '@/lib/povar/view';
import { explosionFromStructure } from '@/lib/dash/ckItemVariance';
import type { StructNode } from '@/lib/ck/structure';
import type { CkItemRow } from '@/lib/ck/types';
import type { PoVarRow } from '@/lib/povar/fields';

const D = (v: string | number) => new Decimal(v);
let seq = 0;
const node = (matnr: string, mtart: string, qty: string, val: string, children: StructNode[] = [], typps = 'M'): StructNode => ({
  id: `n${seq++}`, depth: 1, matnr, qty: D(qty), baseQty: D(qty), value: D(val), itemValue: D(val), own: null, basis: 'item', children,
  item: { Typps: typps, Idnrk: matnr, ItemTxt: `T${matnr}`, Mtart: mtart, Uom: 'PC' } as unknown as CkItemRow,
});
const comp = (matnr: string, qty: string, total: string, sobsl = '30'): PoVarRow => ({ Grain: 'C', Matnr: matnr, Maktx: `T${matnr}`, Cat: 'P', Menge: qty, Meins: 'PC', Total: total, Sobsl: sobsl } as unknown as PoVarRow);

// FG 400022684: assembly 151047262 (PKGN, own BOM) = 151021908 (0.65) + 151047016 (0.07) + its own charge 0.30 -> 1.02 per piece; a cap bought as such
const tree = () => [
  node('151047262', 'PKGN', '1', '1.02', [node('151021908', 'VERP', '1', '0.65'), node('151047016', 'VERP', '1', '0.07'), node('', '', '0', '0.30', [], 'L')]),
  node('151018062', 'VERP', '1', '0.27'),
  node('', '', '0', '0.50', [], 'E'),
];

describe('Variance check: assemblies clubbed with their child items', () => {
  it('compares the consumed assembly with its own cost + child items, and drops the child lines', () => {
    const nodes = tree();
    const comps = [comp('151047262', '1000', '1050'), comp('151018062', '1000', '270')];
    const c = ckCompare(comps, explosionFromStructure(nodes), D(1000), nodes);
    expect(c.lines.map((l) => l.matnr).sort()).toEqual(['151018062', '151047262']);
    const a = c.lines.find((l) => l.matnr === '151047262')!;
    expect([a.status, a.ckVal!.toString(), a.totVar.toString(), a.rateVar!.toString(), a.qtyVar!.toString()]).toEqual(['both', '1020', '30', '30', '0']);
    expect(a.club!.children.map((x) => `${x.matnr}:${x.val}`)).toEqual(['151021908:650', '151047016:70']);
    expect(a.club!.ownVal.toString()).toBe('300');
    expect(c.convCk.toString()).toBe('500');
  });

  it('keeps the assembly opened when it was not consumed (its items were), and without the structure as before', () => {
    const nodes = tree();
    const comps = [comp('151021908', '1000', '650'), comp('151047016', '1000', '70')];
    const c = ckCompare(comps, explosionFromStructure(nodes), D(1000), nodes);
    expect(c.lines.some((l) => l.club)).toBe(false);
    expect(c.lines.find((l) => l.matnr === '151021908')!.status).toBe('both');
    const old = ckCompare([comp('151047262', '1000', '1050')], explosionFromStructure(nodes), D(1000));
    expect(old.lines.find((l) => l.matnr === '151047262')!.status).toBe('actual-only');
    expect(old.lines.find((l) => l.matnr === '151021908')!.status).toBe('ck-only');
  });

  it('clubs only a subcontracted assembly (MARC-SOBSL 30): without it, or on a SAP that does not send it, the assembly stays opened', () => {
    const nodes = tree();
    const noField = { ...comp('151047262', '1000', '1050') }; delete noField.Sobsl;
    for (const r of [comp('151047262', '1000', '1050', ''), comp('151047262', '1000', '1050', '50'), noField]) {
      const c = ckCompare([r], explosionFromStructure(nodes), D(1000), nodes);
      expect(c.lines.some((l) => l.club)).toBe(false);
      expect(c.lines.find((l) => l.matnr === '151047262')!.status).toBe('actual-only');
    }
  });

  it('clubs only RM / PM types (a consumed bulk / semi-finished stays opened)', () => {
    const nodes = [node('300001', 'HALB', '1', '5', [node('100001', 'ROH', '1', '5')])];
    expect(clubAssemblies(nodes, [comp('300001', '1', '5')]).clubs.size).toBe(0);
  });
});
