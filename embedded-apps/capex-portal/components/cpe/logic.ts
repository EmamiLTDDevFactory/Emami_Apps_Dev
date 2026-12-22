/**
 * Pure CPE screen logic (no React, no network). Ported from CPECreate / CPEDetail / Evaluation / CPEList controllers.
 * Money rules (ranking, three-quote rule, non-L1, budget check, DOA) live in lib/rules.ts and are only called from here.
 */
import { metricsForDisplay } from '@/lib/finance';
import { currentFiscalYear, fyDigits, inLakhs, isStatus, num, toIsoDate, todayIso } from '@/lib/format';
import { compareToL1, isNonL1Selection, rankVendors, validateCpe, CPE_TECH_REMARK_MAX, CPE_NONL1_MAX, type CpeValidationConfig } from '@/lib/rules';
import type { CPE, CpeCashFlow, Vendor } from '@/lib/entities';

// ---------------------------------------------------------------- draft shapes

/** One row of the vendor table. Numeric inputs are kept as the typed string (log #33/#46: never coerce while typing). */
export interface DraftVendor {
  /** unique for the life of the draft ("V1", "V2"...) and used as the React key (log #46) */
  id: string;
  rank: string;
  name: string;
  /** SAP vendor code, set only when picked from the VendSet suggestions; cleared as soon as the name is edited again */
  lifnr: string;
  quote: string;
  deliveryDays: string;
  quality: number;
  warrantyMonths: string;
  gstCompliant: boolean;
  selected: boolean;
}

export interface AttachSlot { id: string; label: string; title: string; note: string; fileName: string }
export interface Attachments {
  rfq: AttachSlot[];
  quotation: AttachSlot[];
  tcc: AttachSlot;
  negotiation: AttachSlot;
  justification: AttachSlot;
  general: AttachSlot[];
}

export interface CpeDraft {
  /** Set only when editing an existing DRAFT/BLOCKED CPE (/cpe/create/?id=...) - sent as Cpeid in
   * buildCpePayload so CPESet's deep create updates that CPE in place instead of making a new one
   * (EDSK9B0EQW, 2026-11-27). Blank means "create a brand new CPE". */
  cpeId?: string;
  budgetId: string;
  title: string;
  plant: string;
  plantName: string;
  capexType: string;
  category: string;
  categoryCode: string;
  /** EDSK9B0F51 (2026-12-17 gap report §3): under a COMMONPOOL/ADDITIONAL/PROJECTS budget these two
   * (plus capexType/categoryCode above) are the CPE's own, editable, value-help-backed fields -
   * prefilled from the budget on applyBudget, then free to change. Under a BUDGETED budget they stay
   * exactly what the budget copied in (the screen renders them read-only, same as capexType/category
   * already were) - see cpeFieldsEditable(). */
  classification: string;
  department: string;
  amount: string;
  specs: string;
  terms: string;
  deliveryWeeks: string;
  /** EDSK9B0F51 (2026-12-17 gap report): "yyyy-mm-dd" for <input type="date">, same rule as
   * Budget.targetDate - required and not in the past at Submit, Save Draft doesn't check it. */
  targetDate: string;
  metricsEnabled: boolean;
  /** fixed company policy figure, not editable (log #45) */
  hurdleRate: number;
  cf: [string, string, string, string, string];
  vendors: DraftVendor[];
  nonL1Justification: string;
  singleCpe: boolean;
  singleVendorJustification: string;
  attachments: Attachments;
}

export const HURDLE_RATE = 8;

const slot = (id: string, label: string): AttachSlot => ({ id, label, title: '', note: '', fileName: '' });

/** RFQ / Quotation get `slots` slots each (3, or 1 for Single Vendor); TCC / Negotiation / Justification are always one; General starts empty. */
export function buildEmptyAttachments(slots = 3): Attachments {
  const rfq: AttachSlot[] = [];
  const quotation: AttachSlot[] = [];
  for (let i = 1; i <= slots; i++) {
    rfq.push(slot('RFQ' + i, 'RFQ ' + i));
    quotation.push(slot('QUOTE' + i, 'Quotation ' + i));
  }
  return {
    rfq,
    quotation,
    tcc: slot('TCC', 'Techno Commercial Comparative'),
    negotiation: slot('NEGOTIATION', 'Negotiation History'),
    justification: slot('JUSTIFICATION', 'Justification Note'),
    general: [],
  };
}

/** onSingleCpeChange: shrink to 1 slot / grow to 3, keeping slot 1 (and any extra slots that still exist). Other slots untouched. */
export function resizeAttachmentSlots(att: Attachments, single: boolean): Attachments {
  const fresh = buildEmptyAttachments(single ? 1 : 3);
  const keep = (old: AttachSlot[], neu: AttachSlot[]) => neu.map((s, i) => (old[i] ? { ...old[i] } : s));
  return { ...att, rfq: keep(att.rfq, fresh.rfq), quotation: keep(att.quotation, fresh.quotation) };
}

export function emptyDraft(budgetId = ''): CpeDraft {
  return {
    budgetId, title: '', plant: '', plantName: '', capexType: '', category: '', categoryCode: '',
    classification: '', department: '',
    amount: '', specs: '', terms: '', deliveryWeeks: '', targetDate: '',
    metricsEnabled: true, hurdleRate: HURDLE_RATE, cf: ['', '', '', '', ''],
    vendors: [], nonL1Justification: '', singleCpe: false, singleVendorJustification: '',
    attachments: buildEmptyAttachments(),
  };
}

/** Next unique id for a draft list ("V3", "GEN2"): max existing number + 1, never length-based (log #46). */
export function nextId(prefix: string, items: Array<{ id: string }>): string {
  const max = items.reduce((m, it) => {
    const n = parseInt(String(it.id || '').replace(/\D/g, ''), 10);
    return Number.isNaN(n) ? m : Math.max(m, n);
  }, 0);
  return prefix + (max + 1);
}

// ---------------------------------------------------------------- vendors

export function newVendor(existing: DraftVendor[]): DraftVendor {
  return {
    id: nextId('V', existing), rank: '', name: '', lifnr: '', quote: '', deliveryDays: '',
    quality: 3, warrantyMonths: '12', gstCompliant: true, selected: false,
  };
}

/**
 * Re-rank L1..Ln by quote. Rows whose rank is unchanged keep their object identity (indexed update, log #46:
 * replacing every row would re-apply every input from state and erase in-progress typing in sibling cells).
 */
export function withRanks(vendors: DraftVendor[]): DraftVendor[] {
  const ranks = rankVendors(vendors.map((v) => ({ quote: num(v.quote) })));
  return vendors.map((v, i) => (v.rank === ranks[i] ? v : { ...v, rank: ranks[i] }));
}

/** Patch exactly one row by id (never replaces the other rows). */
export function patchVendor(vendors: DraftVendor[], id: string, patch: Partial<DraftVendor>): DraftVendor[] {
  return vendors.map((v) => (v.id === id ? { ...v, ...patch } : v));
}

/** Radio behaviour: exactly one selected row. Rows whose flag does not change keep identity. */
export function selectVendor<T extends { id: string; selected: boolean }>(vendors: T[], id: string): T[] {
  return vendors.map((v) => (v.selected === (v.id === id) ? v : { ...v, selected: v.id === id }));
}

const toQuote = (v: DraftVendor) => ({ quote: num(v.quote), totalCost: 0, deliveryDays: num(v.deliveryDays), selected: v.selected, name: v.name, id: v.id });

export function nonL1Selected(vendors: Array<{ quote: number | string; selected?: boolean }>): boolean {
  return isNonL1Selection(vendors.map((v) => ({ quote: num(v.quote), selected: v.selected })));
}

/** The one-line saving / premium narrative under the non-L1 justification box (CPECreate and Evaluation). */
export function nonL1Narrative(
  vendors: Array<{ quote: number | string; totalCost?: number | string; deliveryDays?: number | string; selected?: boolean; rank?: string }>,
  style: 'create' | 'evaluation',
): string {
  const ranks = rankVendors(vendors.map((v) => ({ quote: num(v.quote) })));
  const l1i = ranks.indexOf('L1');
  const sel = vendors.findIndex((v) => v.selected);
  if (l1i < 0 || sel < 0 || l1i === sel) return '';
  const norm = (v: (typeof vendors)[number]) => ({ quote: num(v.quote), totalCost: num(v.totalCost), deliveryDays: num(v.deliveryDays) });
  const cmp = compareToL1(norm(vendors[l1i]), norm(vendors[sel]));
  if (style === 'evaluation') {
    const parts = [cmp.saving >= 0 ? 'TCO saving vs L1: ' + inLakhs(cmp.saving) : 'TCO premium over L1: ' + inLakhs(cmp.premium)];
    if (cmp.daysFaster !== 0) parts.push(cmp.daysFaster > 0 ? cmp.daysFaster + ' days faster' : Math.abs(cmp.daysFaster) + ' days slower');
    return parts.join(' · ');
  }
  return cmp.isSaving
    ? 'Total cost of ownership is ' + inLakhs(cmp.saving) + ' lower than L1. Delivery ' + cmp.daysFaster + ' days faster.'
    : 'Selected vendor costs ' + inLakhs(cmp.premium) + ' more than L1. The justification must explain the value received for the premium.';
}

// ---------------------------------------------------------------- metrics

export interface MetricsView { irr: number | null; npv: number | null; payback: number | null }

export function draftMetrics(d: Pick<CpeDraft, 'amount' | 'cf' | 'hurdleRate' | 'metricsEnabled'>): MetricsView {
  if (!d.metricsEnabled) return { irr: null, npv: null, payback: null };
  return metricsForDisplay(num(d.amount), d.cf.map((c) => num(c)), d.hurdleRate);
}

export const fmtIrr = (v: number | null | undefined) => (v === null || v === undefined || Number.isNaN(v) ? '—' : v.toFixed(1) + '%');
export const fmtNpv = (v: number | null | undefined) => (v === null || v === undefined || Number.isNaN(v) ? '—' : inLakhs(v));
export const fmtPayback = (v: number | null | undefined) => (v === null || v === undefined || Number.isNaN(v) ? '—' : v.toFixed(1) + ' yrs');

// ---------------------------------------------------------------- attachments

/**
 * Slots that must be filled on Submit. Save Draft never checks. SubmitCPE's own check_attachments (EDSK9B0EQW)
 * requires RFQ/QUOTE only for vendors actually entered - not every reserved slot (3, or 1 for Single Vendor) -
 * plus TCC/Negotiation/Justification always. `vendorCount` defaults to every reserved slot (old behaviour) when
 * the caller doesn't know how many vendors are entered.
 */
export function missingDocuments(att: Attachments, vendorCount: number = att.rfq.length): string[] {
  const out: string[] = [];
  const n = Math.max(0, Math.min(vendorCount, att.rfq.length, att.quotation.length));
  att.rfq.slice(0, n).forEach((s) => { if (!s.fileName) out.push(s.label); });
  att.quotation.slice(0, n).forEach((s) => { if (!s.fileName) out.push(s.label); });
  ([att.tcc, att.negotiation, att.justification]).forEach((s) => { if (!s.fileName) out.push(s.label); });
  return out.length ? ['Required documents are missing: ' + out.join(', ')] : [];
}

/** Mandatory document categories for a CPE with `vendorCount` vendors actually entered (never more than the 3
 * reserved RFQ/Quotation slots): RFQ1..N and QUOTE1..N, plus TCC/NEGOTIATION/JUSTIFICATION always. Mirrors
 * SubmitCPE's own check_attachments rule (EDSK9B0EQW) - used by CpeDetail's pre-Submit check against the real
 * uploaded CapexDocument list, so the screen agrees with the backend before the person even clicks Submit. */
export function requiredDocumentCategories(vendorCount: number): string[] {
  const n = Math.max(0, Math.min(3, vendorCount));
  const cats: string[] = [];
  for (let i = 1; i <= n; i++) cats.push('RFQ' + i, 'QUOTE' + i);
  return [...cats, 'TCC', 'NEGOTIATION', 'JUSTIFICATION'];
}

/** Which mandatory categories (per requiredDocumentCategories) have no uploaded document yet. */
export function missingCategories(uploadedCategories: Iterable<string>, vendorCount: number): string[] {
  const have = new Set(uploadedCategories);
  return requiredDocumentCategories(vendorCount).filter((c) => !have.has(c));
}

/** EDSK9B0F51 (2026-12-17 gap report §3): does the CPE get its own Capextype/Category/
 * Classification/Department, editable and value-help-backed, instead of a read-only copy from the
 * budget? True for COMMONPOOL, ADDITIONAL and PROJECTS budgets. False for BUDGETED, and for the
 * legacy pre-redesign types (IT/MANUFACTURING/MOULDS) - the handoff doc never grants those the new
 * behaviour, so they keep the original copied/read-only treatment rather than guessing they should
 * change too. */
export function cpeFieldsEditable(budgetCapexType: string): boolean {
  return budgetCapexType === 'COMMONPOOL' || budgetCapexType === 'ADDITIONAL' || budgetCapexType === 'PROJECTS';
}

/** EDSK9B0F6I (2026-12-18 handoff §1), widened by EDSK9B0F7G (2026-12-22 handoff §2): under any
 * "open" budget type (ConfigSet OPEN_BUDGET_TYPES - COMMONPOOL/PROJECTS/ADDITIONAL on DEV, but
 * never assume that literal set) the CPE carries the raiser's own plant instead of the budget's -
 * Plant becomes a required dropdown of the signed-in user's own plants. Every other budget type
 * keeps Plant read-only from the budget, unchanged. `isOpenType` is the session's own helper
 * (lib/session.tsx) - passed in rather than imported, so this file stays pure/no-React like the
 * rest of cpe/logic.ts. */
export function cpePlantEditable(budgetCapexType: string, isOpenType: (t: string) => boolean): boolean {
  return isOpenType(budgetCapexType);
}

// ---------------------------------------------------------------- validation

export interface DraftRules extends CpeValidationConfig {
  budgetSufficient: boolean; documentsEnabled: boolean;
  /** true only when cpePlantEditable(budget.Capextype) - Plant becomes mandatory in that case. */
  plantEditable?: boolean;
  /** EDSK9B0F6I §2: ConfigSet CP_CPE_LIMIT, already resolved to 0 (no ceiling) by the caller when
   * the budget isn't COMMONPOOL or the config row is absent/0 - this function never re-checks
   * Capextype itself, it only compares amount against whatever limit it's given. */
  cpCpeLimit?: number;
}

/** CPECreate._validate: shared rules + the target date check (EDSK9B0F51, 2026-12-17 gap report -
 * mirrors Budget's own rule exactly) + the attachment check (skipped while document upload is
 * disabled). */
export function validateDraft(d: CpeDraft, r: DraftRules): string[] {
  const errs = validateCpe({
    budgetId: d.budgetId, title: d.title, amount: num(d.amount), specs: d.specs, terms: d.terms, budgetSufficient: r.budgetSufficient,
    vendors: d.vendors.map(toQuote), nonL1Justification: d.nonL1Justification, singleCpe: d.singleCpe,
    singleVendorJustification: d.singleVendorJustification,
  }, r);
  if (!d.targetDate) errs.push('Target completion date is required.');
  else if (d.targetDate < todayIso()) errs.push('Target completion date cannot be in the past.');
  if (r.plantEditable && !d.plant) errs.push('Select a plant.');
  if (r.cpCpeLimit && num(d.amount) > r.cpCpeLimit) {
    errs.push(`CPE amount exceeds the common pool CPE limit of ${inLakhs(r.cpCpeLimit)}.`);
  }
  return r.documentsEnabled ? errs.concat(missingDocuments(d.attachments, d.vendors.length)) : errs;
}

/** Field-level error flags (the Fiori valueState) so the screen can outline what is wrong after a failed Submit. */
export function fieldErrors(d: CpeDraft, cfg: CpeValidationConfig, extra?: { plantEditable?: boolean; cpCpeLimit?: number }): Record<string, boolean> {
  const specsMin = cfg.specsMinChars || 15;
  const nonL1Min = cfg.nonL1MinChars || 25;
  return {
    title: !d.title.trim(),
    amount: !(num(d.amount) > 0),
    specs: d.specs.trim().length < specsMin,
    nonL1: nonL1Selected(d.vendors) && d.nonL1Justification.trim().length < nonL1Min,
    single: d.singleCpe && !d.singleVendorJustification.trim(),
    targetDate: !d.targetDate || d.targetDate < todayIso(),
    plant: !!extra?.plantEditable && !d.plant,
    cpCpeLimit: !!extra?.cpCpeLimit && num(d.amount) > extra.cpCpeLimit,
  };
}

// ---------------------------------------------------------------- payload

const fixed = (v: number | null | undefined, n: number) => (v === null || v === undefined || Number.isNaN(v) ? Number(0).toFixed(n) : Number(v).toFixed(n));

/**
 * CPESet deep-insert body (log #10c / #16 / #34): Vendor and CpeCashFlow are creatable only nested.
 * Category is the CODE, Quality a raw JSON number (SAP throws CX_SXML_PARSE_ERROR if quoted), flags "X"/"".
 */
export function buildCpePayload(d: CpeDraft, fiscalYear: string, m: MetricsView): Record<string, unknown> {
  const vendorRows = d.vendors.map((v, i) => ({
    Vendorseq: String(i + 1).padStart(4, '0'),
    Vendorname: v.name || '',
    Lifnr: v.lifnr || '',
    QuoteAmt: num(v.quote).toFixed(3),
    Totalcost: Number(0).toFixed(3),
    Waers: 'INR',
    DeliveryDays: Math.trunc(num(v.deliveryDays)),
    Quality: Number(v.quality) || 0,
    WarrantyMon: String(Math.trunc(num(v.warrantyMonths))),
    GstCompliant: v.gstCompliant ? 'X' : '',
    Selected: v.selected ? 'X' : '',
    Ranking: (v.rank || '').replace(/^L/, ''),
  }));
  const selIdx = d.vendors.findIndex((v) => v.selected);
  const cashFlows = d.cf.map((v, i) => ({ Yearnr: String(i + 1).padStart(2, '0'), Amount: num(v).toFixed(3), Waers: 'INR' }));
  const payload: Record<string, unknown> = {
    Budgetid: d.budgetId,
    Fiscalyear: fyDigits(fiscalYear) || currentFiscalYear(),
    Title: d.title,
    Werks: d.plant,
    Capextype: d.capexType,
    Category: d.categoryCode,
    Waers: 'INR',
    Amount: num(d.amount).toFixed(3),
    Investment: num(d.amount).toFixed(3),
    HurdleRate: Number(d.hurdleRate || 0).toFixed(2),
    Irr: fixed(m.irr, 2),
    Npv: fixed(m.npv, 3),
    Payback: fixed(m.payback, 2),
    MetricsOn: d.metricsEnabled ? 'X' : '',
    Specs: d.specs || '',
    Terms: d.terms || '',
    DeliveryWeeks: Math.trunc(num(d.deliveryWeeks)),
    // Doc-specified literal format ('2027-03-31T00:00:00'), not "/Date(ms)/" - same as
    // Budget.TargetDate, confirmed live against DEV (2026-12-17 handoff).
    TargetDate: d.targetDate ? `${d.targetDate}T00:00:00` : '',
    Classification: d.classification || '',
    Department: d.department || '',
    SelVendor: selIdx > -1 ? vendorRows[selIdx].Vendorseq : '',
    Nonl1Justif: d.nonL1Justification || '',
    SingleVendJust: d.singleCpe ? d.singleVendorJustification || '' : '',
    IsQuota: '',
    PoolBudgetid: '',
    PoolAmount: Number(0).toFixed(3),
    CPEToVendors: { results: vendorRows },
    CPEToCashFlows: { results: cashFlows },
  };
  if (d.cpeId) payload.Cpeid = d.cpeId;
  return payload;
}

/** Parameters of SubmitCPE (names/types per docs/metadata.live.xml). Pool fields are always blank: the common pool was removed (log #44). */
export function submitCpeParams(cpeId: string, budgetId: string, amount: number | string, poolBudgetId = '', poolAmount: number | string = 0) {
  return { CpeId: cpeId, BudgetId: budgetId, Amount: num(amount), PoolBudgetId: poolBudgetId, PoolAmount: num(poolAmount) };
}

// ---------------------------------------------------------------- SAP rows -> view

export interface VendorView {
  /** SAP Vendorseq (what SaveEvaluation / SubmitEvaluation take as VendorSeq) */
  id: string;
  rank: string;
  name: string;
  lifnr: string;
  quote: number;
  totalCost: number;
  deliveryDays: number;
  quality: number;
  warrantyMonths: number;
  gstCompliant: boolean;
  selected: boolean;
}

/** Component.mapVendorEntity: Ranking may arrive "1" or "L1". */
export function mapVendor(v: Vendor): VendorView {
  const r = String(v.Ranking || '');
  return {
    id: v.Vendorseq,
    rank: r ? (r.charAt(0) === 'L' ? r : 'L' + r) : '',
    name: v.Vendorname,
    lifnr: v.Lifnr || '',
    quote: num(v.QuoteAmt),
    totalCost: num(v.Totalcost),
    deliveryDays: Number(v.DeliveryDays) || 0,
    quality: Number(v.Quality) || 0,
    warrantyMonths: num(v.WarrantyMon),
    gstCompliant: v.GstCompliant === 'X',
    selected: v.Selected === 'X',
  };
}

/** The expanded CPEToVendors may be an array or {results: []}. */
export function expandedRows<T>(x: unknown): T[] {
  if (Array.isArray(x)) return x as T[];
  const r = (x as { results?: T[] } | undefined)?.results;
  return Array.isArray(r) ? r : [];
}

/** Rows ordered by their SAP sequence so the table is stable. */
export function sortedVendors(cpe: CPE): VendorView[] {
  return expandedRows<Vendor>(cpe.CPEToVendors).map(mapVendor).sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * Rebuild a CpeDraft from an already-saved CPE for editing (/cpe/create/?id=..., EDSK9B0EQW 2026-11-27) - its
 * vendors, cash flows and already-uploaded documents all carry over, so Save Draft / Submit update it in place
 * (via Cpeid in buildCpePayload) instead of creating a duplicate. A document already on SAP shows with its
 * fileName already set, so the matrix and the mandatory-document check both agree with what is really there;
 * picking a new file for a fixed slot still replaces it locally exactly like a brand-new upload would.
 * `docs` only needs the fields read here - CapexDocument itself is defined in lib/documents.ts, not imported
 * here to avoid a dependency from pure logic back onto the documents module.
 */
export function draftFromCpe(cpe: CPE, docs: Array<{ Category: string; Filename: string; DocTitle?: string; Note?: string }>): CpeDraft {
  const vendors: DraftVendor[] = sortedVendors(cpe).map((v) => ({
    id: v.id, rank: v.rank, name: v.name, lifnr: v.lifnr, quote: v.quote ? String(v.quote) : '',
    deliveryDays: v.deliveryDays ? String(v.deliveryDays) : '', quality: v.quality,
    warrantyMonths: v.warrantyMonths ? String(v.warrantyMonths) : '', gstCompliant: v.gstCompliant, selected: v.selected,
  }));
  // There's no stored "was this a Single Vendor CPE" flag - SingleVendJust is only ever non-blank when it was
  // (see buildCpePayload), so its presence is the reliable signal.
  const singleCpe = !!cpe.SingleVendJust;
  const cfRows = expandedRows<CpeCashFlow>(cpe.CPEToCashFlows).slice().sort((a, b) => a.Yearnr.localeCompare(b.Yearnr));
  const cf: [string, string, string, string, string] = ['', '', '', '', ''];
  cfRows.forEach((r) => { const i = (parseInt(r.Yearnr, 10) || 0) - 1; if (i >= 0 && i < 5) cf[i] = num(r.Amount) ? String(num(r.Amount)) : ''; });

  const byCategory = new Map(docs.map((d) => [d.Category, d]));
  const attachments = buildEmptyAttachments(singleCpe ? 1 : 3);
  const fillSlot = (s: AttachSlot): AttachSlot => {
    const d = byCategory.get(s.id);
    return d ? { ...s, fileName: d.Filename, title: d.DocTitle || s.title, note: d.Note || s.note } : s;
  };
  attachments.rfq = attachments.rfq.map(fillSlot);
  attachments.quotation = attachments.quotation.map(fillSlot);
  attachments.tcc = fillSlot(attachments.tcc);
  attachments.negotiation = fillSlot(attachments.negotiation);
  attachments.justification = fillSlot(attachments.justification);
  const knownIds = new Set([...attachments.rfq, ...attachments.quotation, attachments.tcc, attachments.negotiation, attachments.justification].map((s) => s.id));
  attachments.general = docs
    .filter((d) => !knownIds.has(d.Category) && d.Category !== 'AMT_REV')
    .map((d, i) => ({ id: 'GEN' + (i + 1), label: 'Additional Document', title: d.DocTitle || '', note: d.Note || '', fileName: d.Filename }));

  return {
    cpeId: cpe.Cpeid, budgetId: cpe.Budgetid, title: cpe.Title, plant: cpe.Werks, plantName: cpe.PlantName,
    capexType: cpe.Capextype, category: cpe.CategoryText || cpe.Category, categoryCode: cpe.Category,
    classification: cpe.Classification || '', department: cpe.Department || '',
    amount: num(cpe.Investment || cpe.Amount) ? String(num(cpe.Investment || cpe.Amount)) : '',
    specs: cpe.Specs || '', terms: cpe.Terms || '', deliveryWeeks: cpe.DeliveryWeeks ? String(cpe.DeliveryWeeks) : '',
    targetDate: toIsoDate(cpe.TargetDate),
    metricsEnabled: cpe.MetricsOn === 'X', hurdleRate: num(cpe.HurdleRate) || HURDLE_RATE, cf,
    vendors, nonL1Justification: cpe.Nonl1Justif || '', singleCpe, singleVendorJustification: cpe.SingleVendJust || '',
    attachments,
  };
}

/** CPEDetail._calcSavingVsL1 (TCO falls back to quote). */
export function savingVsL1(vendors: VendorView[]): number {
  const sel = vendors.find((v) => v.selected);
  const l1 = vendors.find((v) => v.rank === 'L1');
  if (!sel || !l1 || sel.id === l1.id) return 0;
  return (l1.totalCost || l1.quote || 0) - (sel.totalCost || sel.quote || 0);
}

export function savingText(n: number): string {
  if (!n) return '';
  return n > 0 ? 'Net saving against L1: ' + inLakhs(n) : 'Premium over L1: ' + inLakhs(Math.abs(n));
}

export function slaBanner(days: number, level: string, formatDays: (n: number) => string): string {
  return days > 5
    ? 'SLA breached — pending ' + formatDays(days) + ' with ' + level + '. Auto-escalation has been triggered.'
    : 'Pending ' + formatDays(days) + ' with ' + level + '. SLA is 2-3 days per level.';
}

// ---------------------------------------------------------------- list helpers

export const STATUS_TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'DRAFT', label: 'Draft' },
  { id: 'UNDER_EVALUATION', label: 'Under Evaluation' },
  { id: 'IN_APPROVAL', label: 'In Approval' },
  { id: 'APPROVED', label: 'Approved' },
  { id: 'BLOCKED', label: 'Blocked' },
] as const;

/** Prefix-aware status match (SAP truncates Status to 12 chars, log #17). 'ALL' matches everything. */
export function matchesStatus(status: string, tab: string): boolean {
  return tab === 'ALL' || isStatus(status, tab);
}

export function statusCounts(rows: Array<{ Status: string }>): Record<string, number> {
  const out: Record<string, number> = {};
  STATUS_TABS.forEach((t) => { out[t.id] = rows.filter((r) => matchesStatus(r.Status, t.id)).length; });
  return out;
}

/** Fiscal year of a row vs the selected one, both reduced to digits (log #43). A blank selection keeps every row. */
export function inFiscalYear(rowFy: string, selectedFy: string): boolean {
  const s = fyDigits(selectedFy);
  return !s || fyDigits(rowFy) === s;
}

export const isUnderEvaluation = (status: string) => isStatus(status, 'UNDER_EVALUATION');

/** The Evaluate button (EDSK9B0F6I, 2026-12-18 handoff §3): SAP now scopes who can even SEE a
 * CPE that is UNDER_EVALUATION - an admin, the creator, any Unit Initiator, the Unit Technical step
 * holder, or anyone holding a step above Unit Technical in that CPE's DOA chain - and refuses
 * everyone else with "Only role Unit Technical can ...". So the client no longer needs to guess who
 * qualifies: if the CPE loaded at all (the read side enforces the same rule), the viewer is already
 * allowed. No isUnitTechnical/isAdmin params any more - the two previous callers that checked those
 * client-side before offering the button can drop them entirely. */
export function canEvaluate(status: string): boolean {
  return isUnderEvaluation(status);
}

/** DRAFT, BLOCKED or under evaluation can still take documents. */
export function canUploadDocs(status: string): boolean {
  return status === 'DRAFT' || status === 'BLOCKED' || isUnderEvaluation(status);
}

/** Evaluation._validate. */
export function validateEvaluation(
  e: { technicalRemark: string; vendors: Array<{ quote: number; selected: boolean; rank: string; totalCost?: number; deliveryDays?: number }>; amount: number; nonL1Justification: string },
  cfg: CpeValidationConfig & { threeQuoteLimit?: number },
): string[] {
  const specsMin = cfg.specsMinChars || 15;
  const nonL1Min = cfg.nonL1MinChars || 25;
  const limit = cfg.threeQuoteLimit || 1000000;
  const errs: string[] = [];
  if (e.technicalRemark.trim().length < specsMin) errs.push('Technical remarks are required (at least ' + specsMin + ' characters).');
  else if (e.technicalRemark.trim().length > CPE_TECH_REMARK_MAX) errs.push(`Technical remarks must be ${CPE_TECH_REMARK_MAX} characters or fewer (currently ${e.technicalRemark.trim().length}).`);
  if (!e.vendors.some((v) => v.selected)) errs.push('Select the recommended vendor.');
  if (e.amount > limit && e.vendors.length < 3) errs.push('Capex above ₹10 L requires three quotes (L1, L2 and L3).');
  if (nonL1Selected(e.vendors) && e.nonL1Justification.trim().length < nonL1Min) {
    errs.push('A non-L1 selection requires a written justification of at least ' + nonL1Min + ' characters.');
  } else if (e.nonL1Justification.trim().length > CPE_NONL1_MAX) {
    errs.push(`Non-L1 selection justification must be ${CPE_NONL1_MAX} characters or fewer (currently ${e.nonL1Justification.trim().length}).`);
  }
  return errs;
}
