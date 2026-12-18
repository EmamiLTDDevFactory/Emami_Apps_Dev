import { describe, expect, it } from 'vitest';
import { buildTemplateSheet, buildUploadJson, parseCommonPoolSheet, TEMPLATE_COLUMNS } from '../components/admin/commonPoolLogic';

describe('parseCommonPoolSheet (EDSK9B0F51, 2026-12-17 handoff §3.1)', () => {
  it('parses a valid sheet into rows', () => {
    const aoa = [[...TEMPLATE_COLUMNS], ['', 'UN13', '2026', 'MT', 'Moulds pool', 500000], ['B-2026-004', 'A021', '2026', 'IT', 'IT pool', '750000']];
    const r = parseCommonPoolSheet(aoa);
    if (r.kind !== 'rows') throw new Error('expected rows');
    expect(r.rows).toEqual([
      { budgetId: '', werks: 'UN13', fiscalYear: '2026', category: 'MT', title: 'Moulds pool', amount: 500000 },
      { budgetId: 'B-2026-004', werks: 'A021', fiscalYear: '2026', category: 'IT', title: 'IT pool', amount: 750000 },
    ]);
  });
  it('rejects a sheet that is not the template', () => {
    expect(parseCommonPoolSheet([['Foo', 'Bar'], ['1', '2']])).toEqual({ kind: 'error', reason: 'invalid' });
  });
  it('rejects an empty sheet and a header-only sheet', () => {
    expect(parseCommonPoolSheet([])).toEqual({ kind: 'error', reason: 'empty' });
    expect(parseCommonPoolSheet([[...TEMPLATE_COLUMNS]])).toEqual({ kind: 'error', reason: 'empty' });
  });
  it('buildTemplateSheet starts with the header row and real example rows', () => {
    const sheet = buildTemplateSheet();
    expect(sheet[0]).toEqual([...TEMPLATE_COLUMNS]);
    expect(sheet.length).toBeGreaterThan(1);
  });
});

describe('buildUploadJson', () => {
  it('drops rows with no title or non-positive amount, blank budgetId becomes undefined (new pool)', () => {
    const json = JSON.parse(buildUploadJson([
      { budgetId: '', werks: 'UN13', fiscalYear: '2026', category: 'MT', title: 'Moulds pool', amount: 500000 },
      { budgetId: 'B-2026-004', werks: 'A021', fiscalYear: '2026', category: 'IT', title: 'IT pool', amount: 750000 },
      { budgetId: '', werks: 'UN13', fiscalYear: '2026', category: 'MT', title: '', amount: 500000 },
      { budgetId: '', werks: 'UN13', fiscalYear: '2026', category: 'MT', title: 'Zero amount', amount: 0 },
    ]));
    expect(json).toEqual([
      { werks: 'UN13', fiscalYear: '2026', category: 'MT', title: 'Moulds pool', amount: 500000 },
      { budgetId: 'B-2026-004', werks: 'A021', fiscalYear: '2026', category: 'IT', title: 'IT pool', amount: 750000 },
    ]);
  });
});
