import { describe, expect, it } from 'vitest';
import { buildTree, grandTotal, leafPrefix } from '@/lib/cost/tree';
import { isPackingType, pmOnlyRows } from '@/lib/cost/pmOnly';
import { leaf, parent } from './helpers';

// FG1: A (ROH 10) ; BULK (HALB parent) > [B1 (ROH 20) ; B2 (VERP 5)] ; BOT (VERP 7) ; CAP (PKGN 3) ; SUB (HALB, Sobsl 30, 4) > [S1 (PKGN 2) ; S2 (ROH 9)]
const rows = [
  leaf(1, 1, 'A', '10', '0', '1', { Mtart: 'ROH' }),
  parent(2, 1, 'BULK', '25', { Mtart: 'HALB' }),
  leaf(3, 2, 'B1', '20', '0', '1', { Mtart: 'ROH' }),
  leaf(4, 2, 'B2', '5', '0', '1', { Mtart: 'VERP' }),
  leaf(5, 1, 'BOT', '7', '0', '1', { Mtart: 'verp ' }),
  leaf(6, 1, 'CAP', '3', '0', '1', { Mtart: 'PKGN' }),
  parent(7, 1, 'SUB', '4', { Mtart: 'HALB', Sobsl: '30' }),
  leaf(8, 2, 'S1', '2', '0', '1', { Mtart: 'PKGN' }),
  leaf(9, 2, 'S2', '9', '0', '1', { Mtart: 'ROH' }),
];

describe('BOM costing, packing material only', () => {
  it('packing types', () => {
    expect(['VERP', 'pkgn', ' VERP '].every(isPackingType)).toBe(true);
    expect(['ROH', 'HALB', '', undefined].some((t) => isPackingType(t as string))).toBe(false);
  });
  it('keeps VERP / PKGN components and the structure above them, nothing else', () => {
    expect(pmOnlyRows(rows).map((r) => r.Idnrk)).toEqual(['BULK', 'B2', 'BOT', 'CAP', 'SUB', 'S1']);
  });
  it('totals are packing material only (a non-packing subcontracted assembly is a plain roll-up)', () => {
    const t = buildTree(pmOnlyRows(rows));
    expect(grandTotal(leafPrefix(t, (i) => t.rows[i].TotCostInr)).toFixed(2)).toBe('17.00'); // 5 + 7 + 3 + 2
    expect(pmOnlyRows(rows).find((r) => r.Idnrk === 'SUB')?.Sobsl).toBe('');
    expect(rows.find((r) => r.Idnrk === 'SUB')?.Sobsl).toBe('30'); // input untouched
  });
  it('a finished good without packing material leaves nothing', () => {
    expect(pmOnlyRows([leaf(1, 1, 'A', '10', '0', '1', { Mtart: 'ROH' })])).toEqual([]);
  });
});

import { navSections, sectionPath, tileAllowed } from '@/lib/nav/sections';
describe('BOM costing (only packing material) access', () => {
  const flags = { wac: false, ck: false, so: false, psum: false, marginRole: '', budgetRole: '' };
  it('a person limited to it sees only that tile and goes straight to its page', () => {
    const secs = navSections({ ...flags, tiles: ['pm-costing'] });
    expect(secs.map((s) => s.id)).toEqual(['costing']);
    expect(secs[0].items.map((i) => i.id)).toEqual(['pm-costing']);
    expect(sectionPath(secs[0])).toBe('/pm-costing/');
    expect(tileAllowed(['pm-costing'], 'mode-B')).toBe(false); // the full BOM costing stays closed
  });
  it('BOM costing alone does not open the packing material screen, and the other way round', () => {
    expect(navSections({ ...flags, tiles: ['mode-B'] })[0].items.map((i) => i.id)).toEqual(['mode-B']);
    expect(tileAllowed(['mode-B'], 'pm-costing')).toBe(false);
  });
});
