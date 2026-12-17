import { describe, it, expect } from 'vitest';
import {
  TEMPLATE_COLUMNS, BUDGET_TITLE_MAX, JUSTIFICATION_MAX,
  parseBudgetSheet, buildBudgetPayload, buildCashFlowPayload, validateDraft, guardCell, buildTemplateSheets,
  newDraft, effectiveAmount, draftFromParsed, resolveKey, textOf, usesPoolReference, todayIso, type ParseContext,
} from '../components/budget/logic';

/** A safely-future date for tests that aren't about TargetDate itself - keeps those tests isolated
 * from the "Target completion date is required" rule the same way a valid title/amount/justification
 * already does for their own rules. */
const FAR_FUTURE = '2099-01-01';

const ctx: ParseContext = {
  plants: [{ key: 'UN13', text: 'EMAMI LTD, Pachoria' }, { key: 'A021', text: 'Emami Limited Amazon' }],
  capexTypes: [{ key: 'BUDGETED', text: 'Budgeted' }, { key: 'COMMONPOOL', text: 'Common Pool' }, { key: 'PROJECTS', text: 'Projects' }],
  categories: [{ key: 'PM', text: 'Plant & Machinery' }],
  defaultPlant: 'UN13',
};
const classifications = [{ key: 'STRATEGIC', text: 'Strategic' }, { key: 'MAINTENANCE', text: 'Maintenance' }];
const departments = [{ key: 'PROD', text: 'Production' }, { key: 'QA', text: 'Quality Assurance' }];
const ctxWithClassifDept: ParseContext = { ...ctx, classifications, departments, defaultClassification: 'MAINTENANCE', defaultDepartment: 'PROD' };
const H = [...TEMPLATE_COLUMNS] as string[];
const row = (o: Record<string, string | number>) => H.map((h) => o[h] ?? '');

describe('parseBudgetSheet', () => {
  it('one row = one budget - no grouping by Budget Title any more', () => {
    const r = parseBudgetSheet([
      H,
      row({ 'Budget Title': 'A', Plant: 'Un13', 'Capex Type': 'Budgeted', Category: 'Plant & Machinery', Amount: 100, Justification: 'j', 'Cash Flow Year 1': 100 }),
      row({ 'Budget Title': 'B', Plant: 'A021', 'Capex Type': 'Common Pool', Category: 'PM', Amount: 50, 'Enable Financial Metrics (Yes/No)': 'No' }),
    ], ctx);
    expect(r.kind).toBe('budgets');
    if (r.kind !== 'budgets') return;
    expect(r.budgets.map((b) => b.title)).toEqual(['A', 'B']);
    const [a, b] = r.budgets;
    expect(a.plant).toBe('UN13');
    expect(a.amount).toBe('100');
    expect(a.cf[0]).toBe('100');
    expect(a.metricsEnabled).toBe(true);
    expect(b.metricsEnabled).toBe(false);
    expect(b.plant).toBe('A021');
    expect(draftFromParsed(a).amount).toBe('100');
  });
  it('Reference Budget only carried through for Projects type', () => {
    const r = parseBudgetSheet([
      H,
      row({ 'Budget Title': 'P', Plant: 'UN13', 'Capex Type': 'Projects', 'Reference Budget': 'B-2026-001', Category: 'PM', Amount: 10 }),
      row({ 'Budget Title': 'Q', Plant: 'UN13', 'Capex Type': 'Budgeted', 'Reference Budget': 'B-2026-002', Category: 'PM', Amount: 10 }),
    ], ctx);
    if (r.kind !== 'budgets') throw new Error('x');
    expect(r.budgets[0].refBudgetid).toBe('B-2026-001');
    expect(r.budgets[1].refBudgetid).toBe(''); // dropped - not a Projects row
  });
  it('Carry Forward (Yes/No) column parsed as a boolean', () => {
    const r = parseBudgetSheet([H, row({ 'Budget Title': 'A', Amount: 10, 'Carry Forward (Yes/No)': 'Yes' })], ctx);
    if (r.kind !== 'budgets') throw new Error('x');
    expect(r.budgets[0].carryFwd).toBe(true);
  });
  it('defaults and warns on unknown plant/type/category', () => {
    const r = parseBudgetSheet([H, row({ 'Budget Title': 'A', Plant: 'Nowhere', 'Capex Type': 'Space', Category: 'Magic', Amount: 10 })], ctx);
    if (r.kind !== 'budgets') throw new Error('x');
    expect(r.budgets[0].plant).toBe('UN13');
    expect(r.budgets[0].capexType).toBe('BUDGETED');
    expect(r.budgets[0].category).toBe('PM');
    expect(r.budgets[0].warnings).toEqual(['Plant "Nowhere"', 'Capex Type "Space"', 'Category "Magic"']);
  });
  it('bad header / empty -> errors', () => {
    expect(parseBudgetSheet([['a', 'b'], ['1', '2']], ctx)).toEqual({ kind: 'error', reason: 'invalid' });
    expect(parseBudgetSheet([], ctx)).toEqual({ kind: 'error', reason: 'empty' });
    expect(parseBudgetSheet([H], ctx)).toEqual({ kind: 'error', reason: 'empty' });
  });

  it('Classification/Department: resolved from text and warned on unknown when the lists are provided (EDSK9B0EQW)', () => {
    const r = parseBudgetSheet([
      H,
      row({ 'Budget Title': 'A', Plant: 'UN13', 'Capex Type': 'Budgeted', Category: 'Plant & Machinery', Classification: 'strategic', Department: 'quality assurance', Amount: 10 }),
      row({ 'Budget Title': 'B', Plant: 'UN13', 'Capex Type': 'Budgeted', Category: 'Plant & Machinery', Classification: 'Nonsense', Department: 'Nowhere', Amount: 5 }),
    ], ctxWithClassifDept);
    if (r.kind !== 'budgets') throw new Error('x');
    const [a, b] = r.budgets;
    expect(a.classification).toBe('STRATEGIC');
    expect(a.department).toBe('QA');
    expect(b.classification).toBe('MAINTENANCE'); // defaultClassification, with a warning
    expect(b.department).toBe('PROD'); // defaultDepartment, with a warning
    expect(b.warnings).toEqual(['Classification "Nonsense"', 'Department "Nowhere"']);
  });

  it('Classification/Department: read as plain text with no warning when the lists are not provided (SEGW not regenerated yet)', () => {
    const r = parseBudgetSheet([H, row({ 'Budget Title': 'A', Classification: 'anything', Department: 'anything-else', Amount: 1 })], ctx);
    if (r.kind !== 'budgets') throw new Error('x');
    expect(r.budgets[0].classification).toBe('anything');
    expect(r.budgets[0].department).toBe('anything-else');
    expect(r.budgets[0].warnings).toEqual([]);
  });
});

describe('payload', () => {
  const d = { ...newDraft('UN13'), title: 'T', justification: 'x'.repeat(25), amount: '1000', cf: ['100', '', '200', '', '', '', '', '', '', ''] };
  it('cash flows trim trailing years, Yearnr zero padded; off when metrics off', () => {
    expect(buildCashFlowPayload(d)).toEqual([{ Yearnr: '01', Amount: '100.000', Waers: 'INR' }, { Yearnr: '02', Amount: '0.000', Waers: 'INR' }, { Yearnr: '03', Amount: '200.000', Waers: 'INR' }]);
    expect(buildCashFlowPayload({ ...d, metricsEnabled: false })).toEqual([]);
  });
  it('flags are X/"" strings, metrics null -> 0, id kept when editing', () => {
    const p = buildBudgetPayload({ ...d, budgetId: 'B-1', fiscalYear: '2025' }, { irr: null, npv: null, payback: NaN }, '2026');
    expect(p.MetricsOn).toBe('X');
    expect(p.FundingSrc).toBe('NEW');
    expect(p.Fiscalyear).toBe('2025');
    expect(p.Budgetid).toBe('B-1');
    expect(p.AmtApproved).toBe('1000.000');
    expect(p.HurdleRate).toBe('8.00');
    expect([p.Irr, p.Npv, p.Payback]).toEqual(['0.00', '0.000', '0.00']);
    expect(buildBudgetPayload({ ...d, metricsEnabled: false }, { irr: 1, npv: 2, payback: 3 }, '2026').MetricsOn).toBe('');
    expect('Budgetid' in buildBudgetPayload(d, { irr: 1, npv: 2, payback: 3 }, '2026')).toBe(false);
    expect(buildBudgetPayload(d, { irr: 1, npv: 2, payback: 3 }, '2026').Fiscalyear).toBe('2026');
  });
  it('Classification/Department: sent as plain strings, blank when not set (EDSK9B0EQW)', () => {
    expect(buildBudgetPayload(d, { irr: null, npv: null, payback: null }, '2026').Classification).toBe('');
    expect(buildBudgetPayload(d, { irr: null, npv: null, payback: null }, '2026').Department).toBe('');
    const withBoth = { ...d, classification: 'STRATEGIC', department: 'QA' };
    expect(buildBudgetPayload(withBoth, { irr: null, npv: null, payback: null }, '2026').Classification).toBe('STRATEGIC');
    expect(buildBudgetPayload(withBoth, { irr: null, npv: null, payback: null }, '2026').Department).toBe('QA');
  });
  it('TargetDate sent as the doc-specified literal ("<date>T00:00:00"), blank when not set', () => {
    expect(buildBudgetPayload(d, { irr: null, npv: null, payback: null }, '2026').TargetDate).toBe('');
    const withDate = { ...d, targetDate: '2027-03-31' };
    expect(buildBudgetPayload(withDate, { irr: null, npv: null, payback: null }, '2026').TargetDate).toBe('2027-03-31T00:00:00');
  });
  it('RefBudgetid only sent for Projects type, dropped (not just left stale) on any other type', () => {
    const projects = { ...d, capexType: 'PROJECTS', refBudgetid: 'B-2026-001' };
    expect(buildBudgetPayload(projects, { irr: null, npv: null, payback: null }, '2026').RefBudgetid).toBe('B-2026-001');
    const switchedAway = { ...projects, capexType: 'BUDGETED' };
    expect(buildBudgetPayload(switchedAway, { irr: null, npv: null, payback: null }, '2026').RefBudgetid).toBe('');
  });
  it('CarryFwd is X/"" like the other SAP flags', () => {
    expect(buildBudgetPayload({ ...d, carryFwd: true }, { irr: null, npv: null, payback: null }, '2026').CarryFwd).toBe('X');
    expect(buildBudgetPayload({ ...d, carryFwd: false }, { irr: null, npv: null, payback: null }, '2026').CarryFwd).toBe('');
  });
  it('usesPoolReference', () => {
    expect(usesPoolReference('PROJECTS')).toBe(true);
    expect(usesPoolReference('ADDITIONAL')).toBe(true);
    expect(usesPoolReference('BUDGETED')).toBe(false);
    expect(usesPoolReference('COMMONPOOL')).toBe(false);
  });
});

describe('validateDraft', () => {
  it('lists every problem', () => {
    const e = validateDraft(newDraft(''), 20);
    expect(e).toEqual(['Budget title is required.', 'Plant / unit is required.', 'Target completion date is required.', 'Budget amount must be greater than zero.', 'Business justification must be at least 20 characters.']);
  });
  it('Projects type without a reference budget is rejected', () => {
    const d = { ...newDraft('UN13'), title: 'T', amount: '100', justification: 'y'.repeat(30), capexType: 'PROJECTS', refBudgetid: '', targetDate: FAR_FUTURE };
    expect(validateDraft(d)).toEqual(['Reference budget (the common pool to draw from) is required for a Projects or Additional budget.']);
    expect(validateDraft({ ...d, refBudgetid: 'B-2026-001' })).toEqual([]);
  });
  it('Additional type without a reference budget is rejected too (same rule as Projects)', () => {
    const d = { ...newDraft('UN13'), title: 'T', amount: '100', justification: 'y'.repeat(30), capexType: 'ADDITIONAL', refBudgetid: '', targetDate: FAR_FUTURE };
    expect(validateDraft(d)).toEqual(['Reference budget (the common pool to draw from) is required for a Projects or Additional budget.']);
    expect(validateDraft({ ...d, refBudgetid: 'B-2026-001' })).toEqual([]);
  });
  it('Budget Title over SAP\'s Budget.Title MaxLength=100 (previously the client allowed 120, looser than SAP)', () => {
    const over = 'x'.repeat(BUDGET_TITLE_MAX + 1);
    const d = { ...newDraft('UN13'), title: over, amount: '100', justification: 'y'.repeat(30), targetDate: FAR_FUTURE };
    expect(validateDraft(d)).toEqual([`Budget title must be ${BUDGET_TITLE_MAX} characters or fewer (currently ${over.length}).`]);
    expect(validateDraft({ ...d, title: 'x'.repeat(BUDGET_TITLE_MAX) })).toEqual([]);
  });
  it('Justification over SAP\'s Budget.Justification MaxLength=255 (previously the client allowed 1000, looser than SAP)', () => {
    const over = 'x'.repeat(JUSTIFICATION_MAX + 1);
    const d = { ...newDraft('UN13'), title: 'T', amount: '100', justification: over, targetDate: FAR_FUTURE };
    expect(validateDraft(d)).toEqual([`Business justification must be ${JUSTIFICATION_MAX} characters or fewer (currently ${over.length}).`]);
    expect(validateDraft({ ...d, justification: 'x'.repeat(JUSTIFICATION_MAX) })).toEqual([]);
  });
  it('Target completion date: required, and cannot be in the past', () => {
    const d = { ...newDraft('UN13'), title: 'T', amount: '100', justification: 'y'.repeat(30) };
    expect(validateDraft(d)).toEqual(['Target completion date is required.']);
    expect(validateDraft({ ...d, targetDate: '2020-01-01' })).toEqual(['Target completion date cannot be in the past.']);
    expect(validateDraft({ ...d, targetDate: todayIso() })).toEqual([]);
    expect(validateDraft({ ...d, targetDate: FAR_FUTURE })).toEqual([]);
  });
  it('Classification/Department are required on Submit only once that domain actually has values configured (EDSK9B0EQW)', () => {
    const d = { ...newDraft('UN13'), title: 'T', amount: '1000', justification: 'z'.repeat(25), targetDate: FAR_FUTURE };
    // No lists passed at all (existing call sites, pre-regen) -> no new errors, same as before this feature existed.
    expect(validateDraft(d, 20)).toEqual([]);
    // Lists passed but both empty (ValueHelpSet has no rows yet) -> still not required.
    expect(validateDraft(d, 20, { classifications: [], departments: [] })).toEqual([]);
    // A configured, non-empty domain makes its field mandatory.
    expect(validateDraft(d, 20, { classifications: [{ key: 'STRATEGIC', text: 'Strategic' }], departments: [] }))
      .toEqual(['Classification is required.']);
    expect(validateDraft(d, 20, { classifications: [{ key: 'STRATEGIC', text: 'Strategic' }], departments: [{ key: 'PROD', text: 'Production' }] }))
      .toEqual(['Classification is required.', 'Department is required.']);
    // Both filled in -> no error.
    expect(validateDraft({ ...d, classification: 'STRATEGIC', department: 'PROD' }, 20, { classifications: [{ key: 'STRATEGIC', text: 'Strategic' }], departments: [{ key: 'PROD', text: 'Production' }] }))
      .toEqual([]);
  });
});

describe('excel guards', () => {
  it('prefixes formula starters with a quote', () => {
    expect(guardCell('=1+1')).toBe("'=1+1");
    expect(guardCell('+x')).toBe("'+x");
    expect(guardCell('-x')).toBe("'-x");
    expect(guardCell('@SUM(A1)')).toBe("'@SUM(A1)");
    expect(guardCell('plain')).toBe('plain');
    expect(guardCell(-5)).toBe(-5);
  });
  it('template sheets: header only on the data sheet, guarded instruction cells', () => {
    const s = buildTemplateSheets({ plants: [{ key: 'X', text: '=evil()' }], capexTypes: [], categories: [] });
    expect(s.template).toEqual([[...TEMPLATE_COLUMNS]]);
    expect(JSON.stringify(s.instructions)).toContain("'=evil()");
  });
  it('resolveKey matches key or text', () => {
    expect(resolveKey(ctx.plants, 'a021')).toBe('A021');
    expect(resolveKey(ctx.plants, 'emami limited amazon')).toBe('A021');
    expect(resolveKey(ctx.plants, 'nope')).toBe('');
  });
  it('textOf shows the value text, falls back to the raw key when unrecognised or blank', () => {
    expect(textOf(classifications, 'STRATEGIC')).toBe('Strategic');
    expect(textOf(classifications, 'UNKNOWN')).toBe('UNKNOWN');
    expect(textOf(classifications, '')).toBe('');
  });
  it('template sheets: Classification/Department instruction blocks only appear once that domain has values', () => {
    const noDomains = buildTemplateSheets({ plants: ctx.plants, capexTypes: ctx.capexTypes, categories: ctx.categories });
    expect(JSON.stringify(noDomains.instructions)).not.toContain('Allowed Classification values');
    expect(JSON.stringify(noDomains.instructions)).not.toContain('Allowed Department values');
    const withDomains = buildTemplateSheets({ plants: ctx.plants, capexTypes: ctx.capexTypes, categories: ctx.categories, classifications, departments });
    expect(JSON.stringify(withDomains.instructions)).toContain('Allowed Classification values');
    expect(JSON.stringify(withDomains.instructions)).toContain('Allowed Department values');
    expect(withDomains.template).toEqual([[...TEMPLATE_COLUMNS]]);
  });
});
