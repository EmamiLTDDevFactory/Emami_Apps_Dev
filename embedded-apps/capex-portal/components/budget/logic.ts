/**
 * Pure Budget Create logic (no React, no network): draft shape, validation, BudgetSet payload, Excel template
 * rows and Excel row parsing. Ported from BudgetCreate.controller.js (_validate, _buildBudgetPayload,
 * _buildCashFlowPayload, _applyUploadedWorkbook, _bulkImportBudgets, _saveBudgetFromRows), then reworked for the
 * EDSK9B0F51 redesign (2026-12-16): BudgetItem/BudgetItemSet is gone - one budget = one row, one plain amount,
 * no line items. Unit-tested in tests/budget-logic.test.ts.
 */
import { todayIso } from '@/lib/format';
export { todayIso };

/** Discount / hurdle rate is a fixed company figure (log #45), not the ConfigSet DEFAULT_HURDLE_RATE row. */
export const HURDLE_RATE = 8;
export const DEFAULT_JUSTIF_MIN_CHARS = 20;
/** Budget.Title MaxLength=100 and Budget.Justification MaxLength=255 in metadata.live.xml - the
 * client previously allowed 120/1000, both looser than SAP, so an over-length value could fail the
 * whole budget submission with a raw Gateway error (log #26 class of bug). */
export const BUDGET_TITLE_MAX = 100;
export const JUSTIFICATION_MAX = 255;
export const CASHFLOW_YEARS = 10;

export const TEMPLATE_COLUMNS = [
  'Budget Title', 'Plant', 'Capex Type', 'Reference Budget', 'Category', 'Classification', 'Department',
  'Amount', 'Currency', 'Carry Forward (Yes/No)',
  'Justification', 'Expected Benefit',
  'Enable Financial Metrics (Yes/No)',
  'Cash Flow Year 1', 'Cash Flow Year 2', 'Cash Flow Year 3', 'Cash Flow Year 4', 'Cash Flow Year 5',
  'Cash Flow Year 6', 'Cash Flow Year 7', 'Cash Flow Year 8', 'Cash Flow Year 9', 'Cash Flow Year 10',
] as const;

export interface Option { key: string; text: string }

export interface BudgetDraft {
  budgetId?: string;
  fiscalYear?: string;
  title: string;
  plant: string;
  capexType: string;
  /** EDSK9B0F51 - only meaningful when usesPoolReference(capexType) (PROJECTS or ADDITIONAL): the
   * approved COMMONPOOL budget this one draws from. '' = stand-alone project/additional budget. */
  refBudgetid: string;
  category: string;
  /** New fields (EDSK9B0EQW, 2026-11-27): classification/department, each from its own ValueHelpSet
   * domain. Blank until SEGW regenerates Classification/Department on the Budget entity, and only
   * mandatory on Submit once the admin has actually configured at least one value in that domain
   * - see validateDraft. */
  classification: string;
  department: string;
  /** typed amount (string so the input can be edited freely) */
  amount: string;
  currency: string;
  /** EDSK9B0F51 - carry the unused amount to next fiscal year once approved. */
  carryFwd: boolean;
  justification: string;
  expectedBenefit: string;
  metricsEnabled: boolean;
  /** cash flow years 1..10 as typed */
  cf: string[];
  /** EDSK9B0F51 (2026-12-17 gap report): "yyyy-mm-dd" for <input type="date">, '' = not set yet.
   * SAP now refuses Submit without it ("Target completion date is required"); Save Draft doesn't
   * check it. Sent as "<value>T00:00:00" per the handoff doc - see buildBudgetPayload. */
  targetDate: string;
}

export const emptyCashFlows = (): string[] => Array.from({ length: CASHFLOW_YEARS }, () => '');

export function newDraft(defaultPlant: string, defaults: { capexType?: string; category?: string; classification?: string; department?: string } = {}): BudgetDraft {
  return {
    title: '', plant: defaultPlant, capexType: defaults.capexType ?? 'BUDGETED', refBudgetid: '', category: defaults.category ?? 'PM',
    classification: defaults.classification ?? '', department: defaults.department ?? '',
    amount: '', currency: 'INR', carryFwd: false, justification: '', expectedBenefit: '', metricsEnabled: true, cf: emptyCashFlows(),
    targetDate: '',
  };
}


const n0 = (v: unknown) => Number(v) || 0;

export function effectiveAmount(d: Pick<BudgetDraft, 'amount'>): number {
  return n0(d.amount);
}

/** Does this draft's type use a pool reference? PROJECTS and ADDITIONAL both do - the handoff doc
 * (EDSK9B0F51 redesign, §1.2) states ADDITIONAL "behaves exactly like PROJECTS". Named for what it
 * checks rather than just one of the two matching types, so a third type never gets missed the way
 * ADDITIONAL originally was (this function used to be isProjectsType() and only matched 'PROJECTS'). */
export function usesPoolReference(capexType: string): boolean {
  return capexType === 'PROJECTS' || capexType === 'ADDITIONAL';
}

/** BudgetCreate._validate messages (Submit only; Save Draft just needs a title). `lists` is the
 * live ValueHelpSet options for Classification/Department - each one is only mandatory once the
 * admin has actually configured at least one value for that domain (empty domain = field not in
 * use yet, per the 2026-11-27 handover: "I made them required on Submit only when the list is
 * non-empty" - pending business confirmation on whether both should always be mandatory). */
export function validateDraft(
  d: BudgetDraft,
  justifMinChars = DEFAULT_JUSTIF_MIN_CHARS,
  lists?: { classifications?: Option[]; departments?: Option[] },
): string[] {
  const errors: string[] = [];
  if (!d.title.trim()) errors.push('Budget title is required.');
  else if (d.title.trim().length > BUDGET_TITLE_MAX) errors.push(`Budget title must be ${BUDGET_TITLE_MAX} characters or fewer (currently ${d.title.trim().length}).`);
  if (!d.plant) errors.push('Plant / unit is required.');
  if (!d.capexType) errors.push('Capex type is required.');
  if (usesPoolReference(d.capexType) && !d.refBudgetid.trim()) errors.push('Reference budget (the common pool to draw from) is required for a Projects or Additional budget.');
  if (!d.category) errors.push('Category is required.');
  if ((lists?.classifications?.length ?? 0) > 0 && !d.classification) errors.push('Classification is required.');
  if ((lists?.departments?.length ?? 0) > 0 && !d.department) errors.push('Department is required.');
  if (!d.targetDate) errors.push('Target completion date is required.');
  else if (d.targetDate < todayIso()) errors.push('Target completion date cannot be in the past.');
  if (!(effectiveAmount(d) > 0)) errors.push('Budget amount must be greater than zero.');
  if (d.justification.trim().length < justifMinChars) errors.push(`Business justification must be at least ${justifMinChars} characters.`);
  else if (d.justification.trim().length > JUSTIFICATION_MAX) errors.push(`Business justification must be ${JUSTIFICATION_MAX} characters or fewer (currently ${d.justification.trim().length}).`);
  return errors;
}

export interface CashFlowRow { Yearnr: string; Amount: string; Waers: string }
export interface BudgetPayload {
  Budgetid?: string;
  Fiscalyear: string; Title: string; Capextype: string; Category: string; Werks: string; Waers: string;
  Classification: string; Department: string;
  Justification: string; ExpectedBenefit: string; AmtApproved: string; Investment: string; HurdleRate: string;
  Irr: string; Npv: string; Payback: string; MetricsOn: string; FundingSrc: string; SrcAufnr: string;
  RefBudgetid: string; CarryFwd: string;
  TargetDate: string;
  BudgetToCashFlows: CashFlowRow[];
}

/** _buildCashFlowPayload: trailing unentered years trimmed; none when metrics are off. Yearnr is "01".."10". */
export function buildCashFlowPayload(d: Pick<BudgetDraft, 'metricsEnabled' | 'cf'>): CashFlowRow[] {
  if (!d.metricsEnabled) return [];
  let last = -1;
  d.cf.forEach((v, i) => { if (n0(v)) last = i; });
  return d.cf.slice(0, last + 1).map((v, i) => ({ Yearnr: (i + 1 < 10 ? '0' : '') + (i + 1), Amount: n0(v).toFixed(3), Waers: 'INR' }));
}

export interface MetricValues { irr: number | null; npv: number | null; payback: number | null }

/**
 * _buildBudgetPayload. Irr/Npv/Payback are Nullable=false in SAP, so a metric never calculated goes over as 0.
 * MetricsOn is 'X'/'' (a JS boolean is rejected before CREATE_ENTITY). Funding is always NEW (log #44/#131).
 * RefBudgetid is only sent for PROJECTS/ADDITIONAL - the server drops a reference on any other type anyway
 * (rule 2 of the EDSK9B0F51 handoff), but there's no reason to send stale leftover text from a type the
 * user switched away from.
 * Editing a draft keeps its own fiscal year; a new budget takes the current one.
 */
export function buildBudgetPayload(d: BudgetDraft, m: MetricValues, fiscalYearDigits: string): BudgetPayload {
  const metric = (v: number | null, dec: number) => (v === null || v === undefined || isNaN(v) ? 0 : v).toFixed(dec);
  const amount = effectiveAmount(d);
  const payload: BudgetPayload = {
    Fiscalyear: d.fiscalYear || fiscalYearDigits,
    Title: d.title, Capextype: d.capexType, Category: d.category, Werks: d.plant, Waers: d.currency || 'INR',
    Classification: d.classification || '', Department: d.department || '',
    Justification: d.justification, ExpectedBenefit: d.expectedBenefit || '',
    AmtApproved: amount.toFixed(3), Investment: amount.toFixed(3), HurdleRate: HURDLE_RATE.toFixed(2),
    Irr: metric(m.irr, 2), Npv: metric(m.npv, 3), Payback: metric(m.payback, 2),
    MetricsOn: d.metricsEnabled ? 'X' : '', FundingSrc: 'NEW', SrcAufnr: '',
    RefBudgetid: usesPoolReference(d.capexType) ? d.refBudgetid.trim() : '',
    CarryFwd: d.carryFwd ? 'X' : '',
    // Doc-specified literal format ('2027-03-31T00:00:00'), not toSapDate()'s "/Date(ms)/" - SAP's
    // write side for this field takes the ISO literal directly (confirmed live, 2026-12-17 handoff).
    TargetDate: d.targetDate ? `${d.targetDate}T00:00:00` : '',
    BudgetToCashFlows: buildCashFlowPayload(d),
  };
  if (d.budgetId) payload.Budgetid = d.budgetId;
  return payload;
}

// ------------------------------------------------------------------ Excel

/** Guard against spreadsheet formula injection: a cell starting with = + - @ (or tab/CR) gets a leading quote. */
export function guardCell<T>(v: T): T | string {
  if (typeof v !== 'string') return v;
  return /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
}
export const guardRow = (row: unknown[]): unknown[] => row.map(guardCell);

export interface TemplateOptions { plants: Option[]; capexTypes: Option[]; categories: Option[]; classifications?: Option[]; departments?: Option[] }

/** The two sheets of Budget_Upload_Template.xlsx as arrays of rows (onDownloadTemplate). All text cells are formula-guarded.
 * Classification/Department instruction blocks only appear once that domain actually has values configured (EDSK9B0EQW) -
 * an empty "Allowed ... values" list would read as "nothing is allowed", not "this field isn't in use yet". */
export function buildTemplateSheets(o: TemplateOptions): { template: unknown[][]; instructions: unknown[][] } {
  const plant = o.plants[0]?.text || 'Pacharia Plant';
  const capexType = o.capexTypes.find((p) => p.key !== 'COMMONPOOL')?.text || o.capexTypes[0]?.text || 'Budgeted';
  const category = o.categories[0]?.text || 'Plant & Machinery';
  const classification = o.classifications?.[0]?.text || '';
  const department = o.departments?.[0]?.text || '';
  const cols = [...TEMPLATE_COLUMNS];
  const instructions: unknown[][] = [
    ['How to fill in the Budget Template sheet'],
    ['One row per budget - each row in the sheet creates its own, separate budget (no more grouping several rows into one budget by Budget Title).'],
    ['Reference Budget only applies when Capex Type is Projects - the Budget ID of an approved Common Pool budget to draw from. Leave blank otherwise.'],
    ['Carry Forward (Yes/No): enter Yes to flag this budget to carry its unused amount to next fiscal year once approved.'],
    [],
    ['Allowed Plant values'], ...o.plants.map((p) => [p.text]),
    [], ['Allowed Capex Type values'], ...o.capexTypes.map((p) => [p.text]),
    [], ['Allowed Category values'], ...o.categories.map((p) => [p.text]),
    ...(o.classifications?.length ? [[], ['Allowed Classification values'], ...o.classifications.map((p) => [p.text])] : []),
    ...(o.departments?.length ? [[], ['Allowed Department values'], ...o.departments.map((p) => [p.text])] : []),
    [],
    ['Enable Financial Metrics (Yes/No) - enter Yes or No'],
    [],
    ['EXAMPLE - two separate budgets (two rows, each its own budget):'],
    cols,
    ['Expansion of Line 3', plant, capexType, '', category, classification, department, 2000000, 'INR', 'No', 'Capacity constraint on Line 3 during peak season.', '15% throughput increase.', 'Yes', 250000, 300000, 300000, 300000, 300000, '', '', '', '', ''],
    ['Replacement AHU Unit 2', plant, capexType, '', category, classification, department, 450000, 'INR', 'No', 'Existing AHU unit has exceeded its useful life.', 'Reduced maintenance cost.', 'No', '', '', '', '', '', '', '', '', '', ''],
  ];
  return { template: [cols], instructions: instructions.map(guardRow) };
}

/** Resolves a typed Plant / Capex Type / Category (key or text, case-insensitive) to its key; '' when unrecognised. */
export function resolveKey(list: Option[], value: string): string {
  const needle = value.trim().toLowerCase();
  if (!needle) return '';
  return list.find((o) => o.key.toLowerCase() === needle || o.text.toLowerCase() === needle)?.key ?? '';
}

export interface ParsedBudget {
  title: string; plant: string; capexType: string; refBudgetid: string; category: string;
  classification: string; department: string;
  amount: string; currency: string; carryFwd: boolean;
  justification: string; expectedBenefit: string; metricsEnabled: boolean;
  cf: string[];
  /** Plant / Capex Type / Category values the sheet had but SAP's lists did not recognise (the default was used) */
  warnings: string[];
}

export type SheetParse =
  | { kind: 'error'; reason: 'invalid' | 'empty' }
  | { kind: 'budgets'; budgets: ParsedBudget[] };

/** classifications/departments are optional: undefined means that ValueHelpSet domain isn't wired
 * up yet (SEGW pending, EDSK9B0EQW) - the cell is then read as plain text with no key-resolution
 * or warning, same as any field with nothing to validate against. */
export interface ParseContext {
  plants: Option[]; capexTypes: Option[]; categories: Option[]; classifications?: Option[]; departments?: Option[];
  defaultPlant: string; defaultCapexType?: string; defaultCategory?: string; defaultClassification?: string; defaultDepartment?: string;
}

const cellText = (v: unknown) => (v === null || v === undefined ? '' : String(v).trim());
const numOrBlank = (s: string) => { const f = parseFloat(s); return f ? String(f) : ''; };

/**
 * _applyUploadedWorkbook: array-of-arrays (header row first) -> one ParsedBudget per data row (EDSK9B0F51: no more
 * grouping several rows under the same Budget Title into one budget's line items - each row is its own, separate
 * budget). The header must contain the first four template columns. Rows with no non-blank cell are ignored.
 */
export function parseBudgetSheet(aoa: unknown[][], ctx: ParseContext): SheetParse {
  const rows = aoa.map((r) => (r || []).map(cellText)).filter((r) => r.some((s) => s !== ''));
  if (!rows.length) return { kind: 'error', reason: 'empty' };
  const header = rows[0].map((s) => s.toLowerCase());
  if (!TEMPLATE_COLUMNS.slice(0, 4).every((c) => header.includes(c.toLowerCase()))) return { kind: 'error', reason: 'invalid' };
  const data = rows.slice(1);
  if (!data.length) return { kind: 'error', reason: 'empty' };

  const col = (row: string[], name: string) => { const i = header.indexOf(name.toLowerCase()); return i > -1 ? (row[i] || '').trim() : ''; };
  const build = (row: string[]): ParsedBudget => {
    const warnings: string[] = [];
    const pick = (label: string, list: Option[], fallback: string, name: string) => {
      const raw = col(row, name);
      const key = resolveKey(list, raw);
      if (raw && !key) warnings.push(`${label} "${raw}"`);
      return key || fallback;
    };
    const plant = pick('Plant', ctx.plants, ctx.defaultPlant, 'Plant');
    const capexType = pick('Capex Type', ctx.capexTypes, ctx.defaultCapexType ?? 'BUDGETED', 'Capex Type');
    const metricsRaw = col(row, 'Enable Financial Metrics (Yes/No)').toLowerCase();
    const carryRaw = col(row, 'Carry Forward (Yes/No)').toLowerCase();
    return {
      title: col(row, 'Budget Title'),
      plant,
      capexType,
      refBudgetid: usesPoolReference(capexType) ? col(row, 'Reference Budget') : '',
      category: pick('Category', ctx.categories, ctx.defaultCategory ?? 'PM', 'Category'),
      classification: ctx.classifications ? pick('Classification', ctx.classifications, ctx.defaultClassification ?? '', 'Classification') : col(row, 'Classification'),
      department: ctx.departments ? pick('Department', ctx.departments, ctx.defaultDepartment ?? '', 'Department') : col(row, 'Department'),
      amount: numOrBlank(col(row, 'Amount')),
      currency: col(row, 'Currency') || 'INR',
      carryFwd: /^y/.test(carryRaw),
      justification: col(row, 'Justification'),
      expectedBenefit: col(row, 'Expected Benefit'),
      metricsEnabled: metricsRaw ? /^y/.test(metricsRaw) : true,
      cf: Array.from({ length: CASHFLOW_YEARS }, (_, i) => numOrBlank(col(row, `Cash Flow Year ${i + 1}`))),
      warnings,
    };
  };

  return { kind: 'budgets', budgets: data.map(build) };
}

/** A parsed budget as a draft (for the bulk/Add-row-import path). The Excel template has no Target
 * Date column, so this is always '' on import - the row's own form still blocks Submit on it until
 * the person fills it in manually (same validateDraft rule as any other row). */
export function draftFromParsed(p: ParsedBudget): BudgetDraft {
  return {
    title: p.title, plant: p.plant, capexType: p.capexType, refBudgetid: p.refBudgetid, category: p.category,
    classification: p.classification, department: p.department, targetDate: '',
    amount: p.amount, currency: p.currency || 'INR', carryFwd: p.carryFwd,
    justification: p.justification, expectedBenefit: p.expectedBenefit,
    metricsEnabled: p.metricsEnabled, cf: p.cf,
  };
}

/** Display text for a Classification/Department (or any ValueHelp-backed) key - falls back to the
 * raw key when the list hasn't loaded yet or the value isn't recognised, so a screen never shows
 * a blank where SAP actually has something saved. */
export function textOf(list: Option[], key: string): string {
  if (!key) return '';
  return list.find((o) => o.key === key)?.text || key;
}
