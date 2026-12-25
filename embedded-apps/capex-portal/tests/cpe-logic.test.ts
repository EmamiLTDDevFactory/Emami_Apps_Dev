import { describe, expect, it } from 'vitest';
import {
  buildCpePayload, buildEmptyAttachments, canEvaluate, cpeFieldsEditable, cpePlantEditable, draftFromCpe, draftMetrics, emptyDraft, fieldErrors, inFiscalYear, matchesStatus, mapVendor,
  missingCategories, missingDocuments, newVendor, nextId, nonL1Narrative, nonL1Selected, patchVendor, requiredDocumentCategories,
  resizeAttachmentSlots, savingVsL1, selectVendor, statusCounts, submitCpeParams, validateDraft, validateEvaluation, withRanks,
  type CpeDraft, type DraftVendor,
} from '@/components/cpe/logic';
import type { CPE } from '@/lib/entities';

const v = (id: string, quote: string, extra: Partial<DraftVendor> = {}): DraftVendor => ({ ...newVendor([]), id, name: 'Vendor ' + id, quote, ...extra });

describe('vendor table (indexed updates, log #46)', () => {
  it('ids stay unique after a removal in the middle', () => {
    const rows = [{ id: 'V1' }, { id: 'V3' }];
    expect(nextId('V', rows)).toBe('V4');
  });
  it('ranks by quote and keeps untouched rows by identity', () => {
    const a = v('V1', '300'); const b = v('V2', '100'); const c = v('V3', '');
    const out = withRanks([a, b, c]);
    expect(out.map((x) => x.rank)).toEqual(['L2', 'L1', '']);
    expect(out[2]).toBe(c);
    expect(withRanks(out)[0]).toBe(out[0]);
  });
  it('patchVendor changes only the addressed row', () => {
    const rows = [v('V1', '1'), v('V2', '2')];
    const out = patchVendor(rows, 'V2', { name: 'X' });
    expect(out[0]).toBe(rows[0]);
    expect(out[1].name).toBe('X');
  });
  it('selectVendor leaves exactly one selected', () => {
    const rows = selectVendor([v('V1', '1', { selected: true }), v('V2', '2')], 'V2');
    expect(rows.map((x) => x.selected)).toEqual([false, true]);
  });
  it('detects a non-L1 pick and writes the narrative', () => {
    const rows = withRanks([v('V1', '100000', { deliveryDays: '30' }), v('V2', '150000', { deliveryDays: '20', selected: true })]);
    expect(nonL1Selected(rows)).toBe(true);
    expect(nonL1Narrative(rows, 'create')).toContain('more than L1');
    expect(nonL1Narrative(rows, 'evaluation')).toContain('TCO premium over L1');
    expect(nonL1Narrative(rows, 'evaluation')).toContain('10 days faster');
  });
  it('selecting L1 is not a non-L1 pick', () => {
    expect(nonL1Selected(withRanks([v('V1', '100', { selected: true }), v('V2', '200')]))).toBe(false);
  });
});

describe('attachment matrix', () => {
  it('three slots by default, one for Single Vendor, slot 1 survives the resize', () => {
    const att = buildEmptyAttachments();
    expect(att.rfq).toHaveLength(3);
    att.rfq[0].title = 'kept';
    const single = resizeAttachmentSlots(att, true);
    expect(single.rfq).toHaveLength(1);
    expect(single.quotation).toHaveLength(1);
    expect(single.rfq[0].title).toBe('kept');
    expect(resizeAttachmentSlots(single, false).rfq).toHaveLength(3);
  });
  it('lists every empty mandatory slot', () => {
    expect(missingDocuments(buildEmptyAttachments(1))[0]).toBe('Required documents are missing: RFQ 1, Quotation 1, Techno Commercial Comparative, Negotiation History, Justification Note');
  });
  it('only checks RFQ/Quotation for vendors actually entered, not every reserved slot (EDSK9B0EQW check_attachments)', () => {
    const att = buildEmptyAttachments(3); // 3 reserved slots, but only 2 vendors on this CPE
    expect(missingDocuments(att, 2)[0]).toBe('Required documents are missing: RFQ 1, RFQ 2, Quotation 1, Quotation 2, Techno Commercial Comparative, Negotiation History, Justification Note');
    expect(missingDocuments(att, 0)[0]).toBe('Required documents are missing: Techno Commercial Comparative, Negotiation History, Justification Note');
    // Filling exactly the 2 vendor slots (not slot 3) clears everything but the 3 single docs.
    const filled = { ...att, rfq: att.rfq.map((s, i) => (i < 2 ? { ...s, fileName: 'a.pdf' } : s)), quotation: att.quotation.map((s, i) => (i < 2 ? { ...s, fileName: 'b.pdf' } : s)) };
    expect(missingDocuments(filled, 2)[0]).toBe('Required documents are missing: Techno Commercial Comparative, Negotiation History, Justification Note');
  });
  it('requiredDocumentCategories/missingCategories mirror the backend check_attachments rule, capped at 3 vendors', () => {
    expect(requiredDocumentCategories(2)).toEqual(['RFQ1', 'QUOTE1', 'RFQ2', 'QUOTE2', 'TCC', 'NEGOTIATION', 'JUSTIFICATION']);
    expect(requiredDocumentCategories(5)).toEqual(requiredDocumentCategories(3)); // never more than the 3 reserved slots
    expect(missingCategories(['RFQ1', 'QUOTE1', 'TCC'], 1)).toEqual(['NEGOTIATION', 'JUSTIFICATION']);
    expect(missingCategories(requiredDocumentCategories(2), 2)).toEqual([]);
  });
});

describe('validateDraft', () => {
  const base = (): CpeDraft => ({
    ...emptyDraft('B1'), title: 'Press', amount: '500000', specs: 'a long enough specification',
    vendors: withRanks([v('V1', '400000', { selected: true })]), targetDate: '2099-01-01',
  });
  const rules = { budgetSufficient: true, documentsEnabled: false };
  it('passes a complete draft and skips documents while disabled', () => {
    expect(validateDraft(base(), rules)).toEqual([]);
  });
  it('enforces documents only when enabled', () => {
    expect(validateDraft(base(), { ...rules, documentsEnabled: true })).toHaveLength(1);
  });
  it('target completion date: required, and cannot be in the past (EDSK9B0F51, 2026-12-17 gap report)', () => {
    expect(validateDraft({ ...base(), targetDate: '' }, rules)).toEqual(['Target completion date is required.']);
    expect(validateDraft({ ...base(), targetDate: '2020-01-01' }, rules)).toEqual(['Target completion date cannot be in the past.']);
  });
  it('needs three quotes above the limit and a Single Vendor justification', () => {
    const d = { ...base(), amount: '2000000', singleCpe: true };
    const errs = validateDraft(d, rules);
    expect(errs).toContain('Capex above ₹10 L requires three quotes (L1, L2 and L3).');
    expect(errs).toContain('A justification is required when Single Vendor is checked.');
  });
  it('blocks an insufficient budget', () => {
    expect(validateDraft(base(), { ...rules, budgetSufficient: false })[0]).toMatch(/Budget is insufficient/);
  });
  it('plant is required only when plantEditable is set (EDSK9B0F6I, 2026-12-18 handoff §1)', () => {
    expect(validateDraft({ ...base(), plant: '' }, rules)).toEqual([]); // not required under a non-COMMONPOOL budget
    expect(validateDraft({ ...base(), plant: '' }, { ...rules, plantEditable: true })).toEqual(['Select a plant.']);
    expect(validateDraft({ ...base(), plant: 'UN13' }, { ...rules, plantEditable: true })).toEqual([]);
  });
  it('blocks a CPE amount over the common pool CPE limit (EDSK9B0F6I §2)', () => {
    expect(validateDraft({ ...base(), amount: '600000' }, { ...rules, cpCpeLimit: 500000 })[0]).toMatch(/exceeds the common pool CPE limit/);
    expect(validateDraft({ ...base(), amount: '500000' }, { ...rules, cpCpeLimit: 500000 })).toEqual([]); // inclusive boundary
    expect(validateDraft(base(), { ...rules, cpCpeLimit: 0 })).toEqual([]); // 0 = no ceiling
  });
});

describe('cpeFieldsEditable (EDSK9B0F51, 2026-12-17 gap report §3)', () => {
  it('true for COMMONPOOL/ADDITIONAL/PROJECTS, false for BUDGETED and the legacy types', () => {
    expect(cpeFieldsEditable('COMMONPOOL')).toBe(true);
    expect(cpeFieldsEditable('ADDITIONAL')).toBe(true);
    expect(cpeFieldsEditable('PROJECTS')).toBe(true);
    expect(cpeFieldsEditable('BUDGETED')).toBe(false);
    expect(cpeFieldsEditable('IT')).toBe(false);
    expect(cpeFieldsEditable('MANUFACTURING')).toBe(false);
    expect(cpeFieldsEditable('MOULDS')).toBe(false);
    expect(cpeFieldsEditable('')).toBe(false);
  });
});

describe('cpePlantEditable (EDSK9B0F6I §1, widened by EDSK9B0F7G 2026-12-22 handoff §2)', () => {
  const isOpenType = (t: string) => ['COMMONPOOL', 'PROJECTS', 'ADDITIONAL'].includes(t);

  it('true for any type the caller\'s isOpenType predicate says is open', () => {
    expect(cpePlantEditable('COMMONPOOL', isOpenType)).toBe(true);
    expect(cpePlantEditable('ADDITIONAL', isOpenType)).toBe(true);
    expect(cpePlantEditable('PROJECTS', isOpenType)).toBe(true);
    expect(cpePlantEditable('BUDGETED', isOpenType)).toBe(false);
    expect(cpePlantEditable('', isOpenType)).toBe(false);
  });

  it('defers entirely to the predicate - a narrower one (e.g. the feature off, or COMMONPOOL-only) changes the result', () => {
    const commonpoolOnly = (t: string) => t === 'COMMONPOOL';
    expect(cpePlantEditable('COMMONPOOL', commonpoolOnly)).toBe(true);
    expect(cpePlantEditable('ADDITIONAL', commonpoolOnly)).toBe(false);
    expect(cpePlantEditable('COMMONPOOL', () => false)).toBe(false);
  });
});

describe('fieldErrors plant/cpCpeLimit flags (EDSK9B0F6I, 2026-12-18 handoff §1/§2)', () => {
  const draft = (p: Partial<CpeDraft> = {}): CpeDraft => ({ ...emptyDraft('B1'), title: 'Press', amount: '500000', ...p });
  it('plant flag only set when plantEditable and blank', () => {
    expect(fieldErrors(draft({ plant: '' }), {}).plant).toBe(false);
    expect(fieldErrors(draft({ plant: '' }), {}, { plantEditable: true }).plant).toBe(true);
    expect(fieldErrors(draft({ plant: 'UN13' }), {}, { plantEditable: true }).plant).toBe(false);
  });
  it('cpCpeLimit flag only set when amount exceeds a positive limit', () => {
    expect(fieldErrors(draft({ amount: '600000' }), {}, { cpCpeLimit: 500000 }).cpCpeLimit).toBe(true);
    expect(fieldErrors(draft({ amount: '400000' }), {}, { cpCpeLimit: 500000 }).cpCpeLimit).toBe(false);
    expect(fieldErrors(draft({ amount: '600000' }), {}, { cpCpeLimit: 0 }).cpCpeLimit).toBe(false);
  });
});

describe('buildCpePayload', () => {
  const d: CpeDraft = {
    ...emptyDraft('B1'), plant: 'UN13', capexType: 'MANUFACTURING', categoryCode: 'PM', category: 'Plant & Machinery', title: 'T',
    amount: '1500000', specs: 's', deliveryWeeks: '12', cf: ['400000', '500000', '', '', ''],
    vendors: withRanks([v('V1', '1500000', { lifnr: '0000004258', deliveryDays: '30', selected: true }), v('V2', '1400000')]),
  };
  const p = buildCpePayload(d, 'FY2026', draftMetrics(d)) as Record<string, any>;
  it('sends the category code, 3-decimal money and X flags', () => {
    expect(p.Category).toBe('PM');
    expect(p.Fiscalyear).toBe('2026');
    expect(p.Amount).toBe('1500000.000');
    expect(p.MetricsOn).toBe('X');
    expect(p.HurdleRate).toBe('8.00');
    expect(p.PoolBudgetid).toBe('');
  });
  it('deep-inserts vendors with a raw numeric Quality and the selected sequence', () => {
    const rows = p.CPEToVendors.results;
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ Vendorseq: '0001', Lifnr: '0000004258', QuoteAmt: '1500000.000', Quality: 3, Selected: 'X', Ranking: '2', WarrantyMon: '12', GstCompliant: 'X' });
    expect(typeof rows[0].Quality).toBe('number');
    expect(rows[1].Ranking).toBe('1');
    expect(p.SelVendor).toBe('0001');
  });
  it('always sends 5 cash-flow years', () => {
    expect(p.CPEToCashFlows.results.map((c: any) => c.Yearnr)).toEqual(['01', '02', '03', '04', '05']);
    expect(p.CPEToCashFlows.results[1].Amount).toBe('500000.000');
  });
  it('TargetDate sent as the doc-specified literal ("<date>T00:00:00"), blank when not set', () => {
    expect(p.TargetDate).toBe('');
    expect((buildCpePayload({ ...d, targetDate: '2027-03-31' }, '2026', draftMetrics(d)) as any).TargetDate).toBe('2027-03-31T00:00:00');
  });
  it('Classification/Department sent as plain strings, blank when not set (EDSK9B0F51 gap report §3)', () => {
    expect(p.Classification).toBe('');
    expect(p.Department).toBe('');
    const withBoth = { ...d, classification: 'STRATEGIC', department: 'PROD' };
    expect((buildCpePayload(withBoth, '2026', draftMetrics(d)) as any).Classification).toBe('STRATEGIC');
    expect((buildCpePayload(withBoth, '2026', draftMetrics(d)) as any).Department).toBe('PROD');
  });
  it('Single Vendor justification only when ticked', () => {
    expect(p.SingleVendJust).toBe('');
    expect((buildCpePayload({ ...d, singleCpe: true, singleVendorJustification: 'sole source' }, '2026', draftMetrics(d)) as any).SingleVendJust).toBe('sole source');
  });
  it('SubmitCPE params follow the metadata names', () => {
    expect(submitCpeParams('CPE-1', 'B1', '1500000.000')).toEqual({ CpeId: 'CPE-1', BudgetId: 'B1', Amount: 1500000, PoolBudgetId: '', PoolAmount: 0 });
  });
  it('Cpeid is only sent when editing an existing draft (EDSK9B0EQW: deep create updates in place when Cpeid is set)', () => {
    expect('Cpeid' in p).toBe(false);
    expect((buildCpePayload({ ...d, cpeId: 'CPE-0050' }, '2026', draftMetrics(d)) as any).Cpeid).toBe('CPE-0050');
  });
});

describe('draftFromCpe (edit mode, EDSK9B0EQW)', () => {
  const cpe: CPE = {
    BudgetTitle: '', TechCompliant: '', SingleVendJust: 'sole source available', Banfn: '', IsQuota: '', Cpeid: 'CPE-0050', MetricsOn: 'X',
    Budgetid: 'B1', RolloutFlag: '', Fiscalyear: '2026', PlantName: 'EMAMI LTD, Pachoria', Title: 'Packing line', CategoryText: 'Plant & Machinery',
    Werks: 'UN13', Capextype: 'MANUFACTURING', DaysPending: 0, Category: 'PM', Classification: 'STRATEGIC', Department: 'PROD', TargetDate: '/Date(1806883200000)/', SlaState: '', Amount: '1500000.000', TechBy: '', TechOn: '',
    Waers: 'INR', Status: 'DRAFT', CurrLevel: '', HurdleRate: '8.00', Investment: '1500000.000', Specs: 'specs here', Irr: '0.00', Terms: 'terms here',
    DeliveryWeeks: 12, Npv: '0.000', Payback: '0.00', PoolBudgetid: '', TechRemark: '', PoolAmount: '0.000', SelVendor: '0001', BlockReason: '',
    Nonl1Justif: '', Doaid: '', SavingVsL1: '', SubmittedBy: '', SubmittedOn: '', ApprovedOn: '', CreatedBy: '', CreatedByName: '', CreatedOn: '',
    CreatedAt: '', ChangedBy: '', ChangedOn: '',
    CPEToVendors: { results: [{ Cpeid: 'CPE-0050', Quality: 3, GstCompliant: 'X', Selected: 'X', Vendorseq: '0001', Ranking: '1', Lifnr: '0000004258', Vendorname: 'Acme', QuoteAmt: '1500000.000', Totalcost: '0.000', Waers: 'INR', DeliveryDays: 30, WarrantyMon: '12' }] },
    CPEToCashFlows: { results: [{ Cpeid: 'CPE-0050', Yearnr: '01', Amount: '400000.000', Waers: 'INR' }, { Cpeid: 'CPE-0050', Yearnr: '02', Amount: '500000.000', Waers: 'INR' }] },
  };
  const docs = [
    { Category: 'RFQ1', Filename: 'rfq1.pdf', DocTitle: 'RFQ 1 doc' },
    { Category: 'QUOTE1', Filename: 'quote1.pdf' },
    { Category: 'TCC', Filename: 'tcc.pdf' },
    { Category: 'NEGOTIATION', Filename: 'neg.pdf' },
    { Category: 'JUSTIFICATION', Filename: 'just.pdf' },
    { Category: 'GEN', Filename: 'extra.pdf', Note: 'spec sheet' },
  ];
  const d = draftFromCpe(cpe, docs);
  it('carries Cpeid, header fields and infers Single Vendor from SingleVendJust', () => {
    expect(d.cpeId).toBe('CPE-0050');
    expect(d.budgetId).toBe('B1');
    expect(d.plant).toBe('UN13');
    expect(d.singleCpe).toBe(true);
    expect(d.singleVendorJustification).toBe('sole source available');
    expect(d.amount).toBe('1500000');
    expect(d.targetDate).toBe('2027-04-05');
    expect(d.classification).toBe('STRATEGIC');
    expect(d.department).toBe('PROD');
  });
  it('rebuilds vendors and 5-slot cash flows from the expanded nav properties', () => {
    expect(d.vendors).toHaveLength(1);
    expect(d.vendors[0]).toMatchObject({ name: 'Acme', lifnr: '0000004258', quote: '1500000', selected: true, rank: 'L1' });
    expect(d.cf).toEqual(['400000', '500000', '', '', '']);
  });
  it('already-uploaded documents show as already selected, by category, and extras land in General', () => {
    expect(d.attachments.rfq).toHaveLength(1); // Single Vendor -> 1 slot
    expect(d.attachments.rfq[0].fileName).toBe('rfq1.pdf');
    expect(d.attachments.rfq[0].title).toBe('RFQ 1 doc');
    expect(d.attachments.quotation[0].fileName).toBe('quote1.pdf');
    expect(d.attachments.tcc.fileName).toBe('tcc.pdf');
    expect(d.attachments.negotiation.fileName).toBe('neg.pdf');
    expect(d.attachments.justification.fileName).toBe('just.pdf');
    expect(d.attachments.general).toHaveLength(1);
    expect(d.attachments.general[0]).toMatchObject({ fileName: 'extra.pdf', note: 'spec sheet' });
    expect(missingDocuments(d.attachments, d.vendors.length)).toEqual([]); // nothing missing: every mandatory slot is filled
  });
});

describe('metrics', () => {
  it('blank when switched off or no flows', () => {
    const d = { ...emptyDraft(), amount: '1000' };
    expect(draftMetrics(d).irr).toBeNull();
    expect(draftMetrics({ ...d, metricsEnabled: false, cf: ['500', '', '', '', ''] }).npv).toBeNull();
  });
  it('computes for real flows', () => {
    const m = draftMetrics({ ...emptyDraft(), amount: '1000', cf: ['600', '600', '', '', ''] });
    expect(m.irr).toBeGreaterThan(0);
    expect(m.payback).toBeGreaterThan(1);
  });
});

describe('SAP rows', () => {
  const sap = { Cpeid: 'C', Vendorseq: '0002', Ranking: '2', Vendorname: 'N', QuoteAmt: '250.000', Totalcost: '0.000', DeliveryDays: 5, Quality: 3, WarrantyMon: '12', GstCompliant: 'X', Selected: '', Lifnr: '', Waers: 'INR' };
  it('maps ranking with or without the L prefix and decimals', () => {
    expect(mapVendor(sap).rank).toBe('L2');
    expect(mapVendor({ ...sap, Ranking: 'L1' }).rank).toBe('L1');
    expect(mapVendor(sap).quote).toBe(250);
  });
  it('saving vs L1 falls back to quote when TCO is zero', () => {
    const l1 = mapVendor({ ...sap, Vendorseq: '1', Ranking: '1', QuoteAmt: '100' });
    const sel = mapVendor({ ...sap, Vendorseq: '2', Selected: 'X', QuoteAmt: '130' });
    expect(savingVsL1([l1, sel])).toBe(-30);
  });
});

describe('list + status rules', () => {
  it('matches a truncated 12-char Under Evaluation status (log #17)', () => {
    expect(matchesStatus('UNDER_EVALUA', 'UNDER_EVALUATION')).toBe(true);
    expect(matchesStatus('DRAFT', 'UNDER_EVALUATION')).toBe(false);
    expect(matchesStatus('anything', 'ALL')).toBe(true);
  });
  it('counts every tab (log #116)', () => {
    const c = statusCounts([{ Status: 'DRAFT' }, { Status: 'UNDER_EVALUA' }, { Status: 'APPROVED' }, { Status: 'APPROVED' }]);
    expect(c).toMatchObject({ ALL: 4, DRAFT: 1, UNDER_EVALUATION: 1, APPROVED: 2, IN_APPROVAL: 0, BLOCKED: 0 });
  });
  it('fiscal year compares digits only', () => {
    expect(inFiscalYear('2026', 'FY 2026-27')).toBe(true);
    expect(inFiscalYear('2025', 'FY2026')).toBe(false);
    expect(inFiscalYear('2025', '')).toBe(true);
  });
  it('Evaluate shows for any status that is under evaluation (EDSK9B0F6I: SAP itself now scopes who may even see the CPE)', () => {
    expect(canEvaluate('UNDER_EVALUA')).toBe(true);
    expect(canEvaluate('DRAFT')).toBe(false);
    expect(canEvaluate('APPROVED')).toBe(false);
  });
});

describe('validateEvaluation', () => {
  const ok = { technicalRemark: 'verified every spec point', amount: 500000, nonL1Justification: '', vendors: [{ quote: 100, selected: true, rank: 'L1' }] };
  it('accepts a complete evaluation', () => expect(validateEvaluation(ok, {})).toEqual([]));
  it('requires remarks, a selection, three quotes and a non-L1 reason', () => {
    const errs = validateEvaluation({ ...ok, technicalRemark: 'x', amount: 2000000, vendors: [{ quote: 100, selected: false, rank: 'L1' }, { quote: 200, selected: false, rank: 'L2' }] }, {});
    expect(errs).toHaveLength(3);
    const nonL1 = validateEvaluation({ ...ok, vendors: [{ quote: 100, selected: false, rank: 'L1' }, { quote: 200, selected: true, rank: 'L2' }] }, {});
    expect(nonL1[0]).toMatch(/non-L1/);
  });
});
