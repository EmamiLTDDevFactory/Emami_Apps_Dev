import { describe, expect, it } from 'vitest';
import { expandPlantText } from '@/components/Pickers';

const all = ['UB01', 'UB02', 'UB05', 'UN01', 'UN13', 'DP12'];
describe('expandPlantText (SAP-style plant ranges)', () => {
  it('keeps single codes and upper-cases them', () => expect(expandPlantText('ub01, un13', all).codes).toEqual(['UB01', 'UN13']));
  it('expands a range, both ends included', () => {
    expect(expandPlantText('UB01-UB05', all).codes).toEqual(['UB01', 'UB02', 'UB05']);
    expect(expandPlantText('UB01 to UB02', all).codes).toEqual(['UB01', 'UB02']);
    expect(expandPlantText('UB02 : UB01', all).codes).toEqual(['UB01', 'UB02']);
  });
  it('expands a pattern and mixes with codes without duplicates', () => expect(expandPlantText('UN*, UN13, DP12', all).codes).toEqual(['UN01', 'UN13', 'DP12']));
  it('reports a range or pattern that matches nothing', () => expect(expandPlantText('ZZ1-ZZ9 QQ*', all)).toEqual({ codes: [], empty: ['ZZ1-ZZ9', 'QQ*'] }));
});
