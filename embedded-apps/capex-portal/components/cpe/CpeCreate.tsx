'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { PageHeader, Card, Button, Field, Input, Select, TextArea, Kpi, Modal, ErrorBox, Spinner, useAction, useToast } from '@/components/ui';
import Combo from '@/components/budget/Combo';
import { useBudgetOptions } from '@/components/budget/useOptions';
import { create, fn, get, isOk, odataKey, type FnResult } from '@/lib/api';
import { useList } from '@/lib/useData';
import { useSession } from '@/lib/session';
import { documentsEnabled, listDocuments, type CapexDocument } from '@/lib/documents';
import type { Budget, CPE } from '@/lib/entities';
import { amountHint, fmtDays, inLakhs, isStatus, num, sanitizeAmountInput, todayIso } from '@/lib/format';
import { budgetAvailable, checkBudget, dropToAboveRaiser, resolveDOA, skipUnitTechnical, CPE_SPECS_MAX, CPE_TERMS_MAX, CPE_NONL1_MAX } from '@/lib/rules';
import { MetricTiles, Strip, useDoaRules } from './Bits';
import AttachmentMatrix from './AttachmentMatrix';
import VendorTable from './VendorTable';
import {
  buildCpePayload, cpeFieldsEditable, cpePlantEditable, draftFromCpe, draftMetrics, emptyDraft, fieldErrors, newVendor, nonL1Narrative, nonL1Selected, patchVendor, resizeAttachmentSlots,
  selectVendor, submitCpeParams, validateDraft, withRanks, type CpeDraft, type DraftVendor,
} from './logic';
import { uploadAll } from './uploads';

const createdId = (r: unknown): string => {
  const o = r as { Cpeid?: string; d?: { Cpeid?: string } } | null;
  return o?.Cpeid || o?.d?.Cpeid || '';
};

/** SubmitCPE answers { Success, Message }; throw SAP's own message when it says no. */
function assertOk(r: FnResult | undefined, fallback: string): FnResult {
  if (r && r.Success !== undefined && !isOk(r)) throw new Error(r.Message || fallback);
  return r ?? {};
}

export default function CpeCreate() {
  const router = useRouter();
  const toast = useToast();
  const preselect = useSearchParams().get('budget') ?? '';
  /** /cpe/create/?id=<Cpeid>: edit an existing DRAFT/BLOCKED CPE in place (EDSK9B0EQW, 2026-11-27)
   * instead of always creating a new one. */
  const editId = useSearchParams().get('id') ?? '';
  const session = useSession();
  const { fiscalYear, cfgNum, config, isOpenType } = session;
  const { busy, run } = useAction();

  const budgets = useList<Budget>('BudgetSet', { $filter: "Status eq 'APPROVED'" });
  const doa = useDoaRules();
  const { plants: userPlants, capexTypes, categories, classifications, departments } = useBudgetOptions();

  const [draft, setDraft] = useState<CpeDraft>(() => emptyDraft(preselect));
  const [budget, setBudget] = useState<Budget | null>(null);
  const [budgetErr, setBudgetErr] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [errorsOpen, setErrorsOpen] = useState<string[]>([]);
  /** CPE already created in SAP by a Submit whose SubmitCPE failed: a retry only re-submits it, never creates a duplicate.
   * Stays blank even when editing an existing draft (draft.cpeId carries that instead) - the FIRST Save Draft / Submit
   * of this visit must still actually run persist() so the edited fields really get sent, with Cpeid in the payload
   * updating the CPE in place rather than being skipped as "already created this session". */
  const [created, setCreated] = useState('');
  const [failed, setFailed] = useState<{ id: string; message: string; stage: 'upload' | 'submit' } | null>(null);
  const [loadingDraft, setLoadingDraft] = useState(!!editId);
  const [loadError, setLoadError] = useState('');
  const files = useRef<Record<string, File>>({});
  /** Slots already sent to SAP for the created CPE: a retry uploads only the failed / remaining files. */
  const uploaded = useRef<Set<string>>(new Set());

  // ---- load an existing DRAFT/BLOCKED CPE for editing ----
  useEffect(() => {
    if (!editId) { setLoadingDraft(false); return; }
    let live = true;
    (async () => {
      try {
        const cpe = await get<CPE>('CPESet' + odataKey(editId), { $expand: 'CPEToVendors,CPEToCashFlows' });
        if (!live) return;
        if (!cpe) { toast(`Record ${editId} could not be found.`, 'error'); router.replace('/cpe/'); return; }
        if (!isStatus(cpe.Status, 'DRAFT') && !isStatus(cpe.Status, 'BLOCKED')) {
          toast('Only a Draft or Blocked CPE can be edited.', 'error');
          router.replace(`/cpe/detail/?id=${encodeURIComponent(editId)}`);
          return;
        }
        const docs = await listDocuments('CPE', editId).catch(() => [] as CapexDocument[]);
        if (!live) return;
        setDraft(draftFromCpe(cpe, docs));
        try {
          const b = await get<Budget>('BudgetSet' + odataKey(cpe.Budgetid));
          if (live && b) setBudget(b);
        } catch { /* the Approved/Committed/Available strip just won't show; editing itself still works */ }
      } catch (e) {
        if (live) setLoadError(e instanceof Error ? e.message : 'Could not load the CPE.');
      } finally {
        if (live) setLoadingDraft(false);
      }
    })();
    return () => { live = false; };
  }, [editId, router, toast]);

  const rules = useMemo(() => ({
    threeQuoteLimit: cfgNum('THREE_QUOTE_LIMIT', 1000000), specsMinChars: cfgNum('SPECS_MIN_CHARS', 15), nonL1MinChars: cfgNum('NONL1_MIN_CHARS', 25),
  }), [cfgNum]);
  const maxMb = cfgNum('DOC_MAX_MB', 10);
  const extensions = config.DOC_EXTENSIONS || 'pdf,xls,xlsx,doc,docx,jpg,jpeg,png,msg,zip';

  const approved = useMemo(() => budgets.rows.filter((b) => isStatus(b.Status, 'APPROVED')).sort((a, b) => b.Budgetid.localeCompare(a.Budgetid)), [budgets.rows]);
  const budgetOptions = useMemo(() => approved.map((b) => ({ key: b.Budgetid, text: `${b.Title} (${inLakhs(b.AmtApproved)})` })), [approved]);

  /** Pull plant / type / category / classification / department from the budget so they are never
   * re-typed, and re-read the live budget for the block. Under a COMMONPOOL/ADDITIONAL/PROJECTS
   * budget these four are only a starting point - cpeFieldsEditable() lets the person change them
   * on the form afterwards (EDSK9B0F51, 2026-12-17 gap report §3); under BUDGETED they stay exactly
   * this, the screen renders them read-only. EDSK9B0F6I (2026-12-18 handoff §1), widened by
   * EDSK9B0F7G (2026-12-22 handoff §2): an "open" budget type (session.isOpenType, ConfigSet
   * OPEN_BUDGET_TYPES) is the one exception for Plant specifically - the CPE goes on the raiser's
   * OWN plant, not the budget's, so this defaults to the signed-in user's first plant instead of
   * the budget's Werks (cpePlantEditable() then lets the Plant field below offer a dropdown of
   * their other plants too). */
  function plantFor(b: Budget): { plant: string; plantName: string } {
    if (isOpenType(b.Capextype) && userPlants.length) return { plant: userPlants[0].key, plantName: userPlants[0].text };
    return { plant: b.Werks, plantName: b.PlantName };
  }
  async function applyBudget(id: string) {
    setBudgetErr('');
    const listed = approved.find((b) => b.Budgetid === id) ?? null;
    setBudget(listed);
    if (listed) { const p = plantFor(listed); setDraft((d) => ({ ...d, budgetId: id, plant: p.plant, plantName: p.plantName, capexType: listed.Capextype, category: listed.CategoryText || listed.Category, categoryCode: listed.Category, classification: listed.Classification || '', department: listed.Department || '' })); }
    else setDraft((d) => ({ ...d, budgetId: id }));
    if (!id) { setBudget(null); setDraft((d) => ({ ...d, plant: '', plantName: '', capexType: '', category: '', categoryCode: '', classification: '', department: '' })); return; }
    try {
      const live = await get<Budget>('BudgetSet' + odataKey(id));
      if (live) {
        setBudget(live);
        const p = plantFor(live);
        setDraft((d) => (d.budgetId === id ? { ...d, plant: p.plant, plantName: p.plantName, capexType: live.Capextype, category: live.CategoryText || live.Category, categoryCode: live.Category, classification: live.Classification || '', department: live.Department || '' } : d));
      }
    } catch (e) {
      if (!listed) setBudgetErr(e instanceof Error ? e.message : 'Could not read the budget.');
    }
  }
  // A budget handed over from Budget Detail (?budget=...) is applied once the approved list is in.
  // Never when editing (?id=...) - the loaded CPE's own budget/plant/category already came from draftFromCpe.
  const applied = useRef('');
  useEffect(() => {
    if (!editId && preselect && !budgets.loading && applied.current !== preselect) { applied.current = preselect; void applyBudget(preselect); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId, preselect, budgets.loading, budgets.rows]);

  // ---- derived: budget availability, metrics, DOA preview, non-L1
  const amount = num(draft.amount);
  const available = budget ? budgetAvailable({ approved: budget.AmtApproved, committed: budget.AmtCommitted, spent: budget.AmtSpent }) : 0;
  const check = checkBudget(available, amount);
  const budgetSufficient = !budget || check.sufficient;
  const metrics = useMemo(() => draftMetrics(draft), [draft]);
  // The full chain minus Unit Technical (that is the evaluation, not an approval level) - used to
  // tell "no DOA rule at all" apart from "a rule exists but the raiser holds its last step", below.
  const fullRoute = useMemo(
    () => (amount > 0 && draft.capexType ? skipUnitTechnical(resolveDOA(doa.rows, draft.capexType, amount, 'CPE').chain) : []),
    [doa.rows, draft.capexType, amount],
  );
  // EDSK9B0F6I (2026-12-18 handoff §4): the route preview must predict the same "starts above the
  // raiser" rule SAP now applies at submit, otherwise this would show approval steps that will
  // never actually exist. Only a preview - the real post-submit timeline is read back from SAP
  // already correct and must never have this re-applied to it (see dropToAboveRaiser's own comment).
  const route = useMemo(
    () => dropToAboveRaiser(fullRoute, session.userId, session.role, (s) => s.role, (s) => s.approver).map((s, i) => ({ ...s, level: i + 1 })),
    [fullRoute, session.userId, session.role],
  );
  // The raiser holds the chain's last step: SAP refuses the submit outright ("there is no approver
  // above that position in the DOA chain") - block Submit in the preview too rather than letting the
  // person reach that error only after documents are uploaded.
  const raiserAtTop = fullRoute.length > 0 && route.length === 0;
  const showNonL1 = nonL1Selected(draft.vendors);
  const narrative = useMemo(() => nonL1Narrative(draft.vendors, 'create'), [draft.vendors]);
  /** COMMONPOOL/ADDITIONAL/PROJECTS budgets let the CPE carry its own type/category/classification/
   * department; BUDGETED (and the legacy pre-redesign types) keep them read-only, copied from the
   * budget (EDSK9B0F51, 2026-12-17 gap report §3). Based on the budget's own type, not the CPE
   * draft's - once editable, the person may pick a different capexType than the budget's own. */
  const ownFieldsEditable = cpeFieldsEditable(budget?.Capextype || '');
  // EDSK9B0F6I (2026-12-18 handoff §1/§2), widened by EDSK9B0F7G §2: Plant becomes a required
  // dropdown under any open budget type now (ConfigSet OPEN_BUDGET_TYPES); the per-CPE ceiling
  // (CP_CPE_LIMIT) stays COMMONPOOL-specific - the new handoff doesn't touch that limit.
  const poolPlantEditable = cpePlantEditable(budget?.Capextype || '', isOpenType);
  const cpCpeLimit = budget?.Capextype === 'COMMONPOOL' ? cfgNum('CP_CPE_LIMIT', 0) : 0;
  const bad = showErrors ? fieldErrors(draft, rules, { plantEditable: poolPlantEditable, cpCpeLimit }) : {};
  const quotesShort = amount > rules.threeQuoteLimit && draft.vendors.length < 3;

  const set = <K extends keyof CpeDraft>(k: K, v: CpeDraft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const setVendors = (f: (v: DraftVendor[]) => DraftVendor[]) => setDraft((d) => ({ ...d, vendors: f(d.vendors) }));

  const addVendor = () => setVendors((vs) => withRanks([...vs, newVendor(vs)]));
  const patch = (id: string, p: Partial<DraftVendor>) => setVendors((vs) => ('quote' in p ? withRanks(patchVendor(vs, id, p)) : patchVendor(vs, id, p)));
  const removeVendor = (id: string) => setVendors((vs) => withRanks(vs.filter((v) => v.id !== id)));

  // ---- save / submit
  async function persist(): Promise<string> {
    const id = createdId(await create('CPESet', buildCpePayload(draft, fiscalYear, metrics)));
    if (!id) throw new Error('SAP did not return the new CPE number.');
    return id;
  }

  const saveDraft = () => run(async () => {
    if (!draft.title.trim()) throw new Error('Enter at least a CPE title before saving a draft.');
    if (!draft.budgetId) throw new Error('Select a budget before saving a draft.');
    let id = created;
    if (!id) { id = await persist(); setCreated(id); }
    try {
      await uploadAll(id, draft.attachments, files.current, uploaded.current);
    } catch (e) {
      // The CPE stays a DRAFT in SAP; show which file failed and SAP's message. Retry Upload sends only what is left.
      setFailed({ id, message: e instanceof Error ? e.message : 'Document upload failed.', stage: 'upload' });
      return;
    }
    toast(`Draft ${id} saved.`, 'success');
    router.push('/cpe/');
  });

  function trySubmit() {
    setShowErrors(true);
    const errs = validateDraft(draft, { ...rules, budgetSufficient, documentsEnabled: documentsEnabled(), plantEditable: poolPlantEditable, cpCpeLimit }); // mandatory documents: Submit only, never Save Draft
    if (raiserAtTop) errs.push('No approver above your position in the DOA chain.');
    if (errs.length) { setErrorsOpen(errs); return; }
    setConfirm(true);
  }

  const submit = () => {
    setConfirm(false);
    return run(async () => {
      let id = created;
      let stage: 'upload' | 'submit' = 'upload';
      try {
        if (!id) { id = await persist(); setCreated(id); }
        // Order (BUILD_GUIDE): create CPESet -> documents -> SubmitCPE. An upload failure stops before SubmitCPE.
        await uploadAll(id, draft.attachments, files.current, uploaded.current);
        stage = 'submit';
        const r = assertOk(await fn('SubmitCPE', submitCpeParams(id, draft.budgetId, amount)), 'SAP could not submit the CPE.');
        toast(`${r.Message || id + ' submitted.'} Budget availability has been re-checked and the commitment reserved.`, 'success');
        router.push('/cpe/');
      } catch (e) {
        if (!id) throw e; // nothing was created: stay on the form with everything typed
        // The CPE exists as a DRAFT in SAP: keep it, show SAP's message, and let the person open it to submit again.
        setFailed({ id, message: e instanceof Error ? e.message : 'SAP could not route the CPE.', stage });
      }
    });
  };

  const noBudget = !draft.budgetId;
  const title = editId ? 'Edit CPE' : 'Create CPE';
  const back = { href: editId ? `/cpe/detail/?id=${encodeURIComponent(editId)}` : '/cpe/', label: editId ? 'CPE' : 'All CPEs' };

  if (loadingDraft) return <><PageHeader title={title} back={back} /><Spinner /></>;
  if (loadError) return <><PageHeader title={title} back={back} /><ErrorBox message={loadError} /></>;

  return (
    <>
      <PageHeader title={title} back={back} />
      {budgets.error && <ErrorBox message={budgets.error} onRetry={budgets.reload} />}

      <div className="space-y-4">
        {/* 1. budget + live availability */}
        <Card title="Select Approved Budget">
          {budgets.loading && !budgets.rows.length ? <Spinner /> : (
            <Combo options={budgetOptions} value={draft.budgetId} onChange={(k) => void applyBudget(k)} placeholder="Select an approved budget" />
          )}
          {budgetErr && <ErrorBox message={budgetErr} />}
          {!budgets.loading && !budgets.error && approved.length === 0 && <p className="mt-2 text-[12px] text-sap-muted">There is no approved budget you can raise a CPE against.</p>}
          {budget && (
            <div className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Kpi label="Approved" value={inLakhs(budget.AmtApproved)} />
              <Link href="/po/" target="_blank" className="block"><Kpi label="Committed" value={inLakhs(budget.AmtCommitted)} foot="Open POs" onClick={() => undefined} /></Link>
              <Link href="/grn/" target="_blank" className="block"><Kpi label="Spent" value={inLakhs(budget.AmtSpent)} foot="Posted GRNs" onClick={() => undefined} /></Link>
              <Kpi label="Available" value={inLakhs(available)} tone={available > 0 ? 'success' : 'error'} />
            </div>
          )}
          {budget && amount > 0 && (
            <Strip className="mt-3" tone={check.sufficient ? 'success' : 'error'}>
              {check.sufficient
                ? `Budget available. Request of ${inLakhs(amount)} is within available ${inLakhs(check.available)}.`
                : `BLOCKED — request of ${inLakhs(amount)} exceeds available ${inLakhs(check.available)}. Shortfall ${inLakhs(check.shortfall)}.`}
            </Strip>
          )}
          {!noBudget && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-[12px] font-semibold">
                <input type="checkbox" checked={draft.singleCpe}
                  onChange={(e) => setDraft((d) => ({ ...d, singleCpe: e.target.checked, attachments: resizeAttachmentSlots(d.attachments, e.target.checked) }))} />
                Single Vendor
              </label>
              {draft.singleCpe && (
                <Input className={`w-full sm:w-80 ${bad.single ? 'border-red-400' : ''}`} placeholder="Justification for single vendor (mandatory)" aria-label="Single vendor justification"
                  value={draft.singleVendorJustification} onChange={(e) => set('singleVendorJustification', e.target.value)} />
              )}
            </div>
          )}
        </Card>

        {!noBudget && (
          <>
            {/* 2. details */}
            <Card title="CPE Details" hint={poolPlantEditable ? 'Capex type and category are auto-filled from the budget; plant is your own' : 'Plant, capex type and category are auto-filled from the budget'}>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="CPE title *" error={bad.title ? 'CPE title is required.' : undefined}>
                  <Input className={bad.title ? 'border-red-400' : ''} placeholder="e.g. Automatic Packaging Machine — Line 3" value={draft.title} onChange={(e) => set('title', e.target.value)} />
                </Field>
                <Field label="CPE amount (₹) *" error={bad.amount ? 'Enter an amount greater than zero.' : bad.cpCpeLimit ? `Exceeds the common pool CPE limit of ${inLakhs(cpCpeLimit)}.` : undefined}
                  hint={cpCpeLimit > 0 ? `Limit per CPE under this common pool: ${inLakhs(cpCpeLimit)}` : (amountHint(draft.amount) || <>&nbsp;</>)}>
                  <Input className={bad.amount || bad.cpCpeLimit ? 'border-red-400' : ''} type="text" inputMode="decimal" placeholder="0" value={draft.amount} onChange={(e) => set('amount', sanitizeAmountInput(e.target.value))} />
                </Field>
                {poolPlantEditable ? (
                  <Field label="Plant *" error={bad.plant ? 'Select a plant.' : undefined}>
                    <Select value={draft.plant} onChange={(e) => { const p = userPlants.find((o) => o.key === e.target.value); set('plant', e.target.value); set('plantName', p?.text || e.target.value); }}>
                      {!userPlants.some((o) => o.key === draft.plant) && <option value={draft.plant}>{draft.plantName || draft.plant}</option>}
                      {userPlants.map((o) => <option key={o.key} value={o.key}>{o.text}</option>)}
                    </Select>
                  </Field>
                ) : (
                  <Field label="Plant"><Input readOnly className="bg-[#F6F7FD]" value={draft.plantName} /></Field>
                )}
                {ownFieldsEditable ? (
                  <Field label="Capex type">
                    <Select value={draft.capexType} onChange={(e) => set('capexType', e.target.value)}>
                      {!capexTypes.some((o) => o.key === draft.capexType) && <option value={draft.capexType}>{draft.capexType}</option>}
                      {capexTypes.map((o) => <option key={o.key} value={o.key}>{o.text}</option>)}
                    </Select>
                  </Field>
                ) : (
                  <Field label="Capex type"><Input readOnly className="bg-[#F6F7FD]" value={draft.capexType} /></Field>
                )}
                {ownFieldsEditable ? (
                  <Field label="Category">
                    <Select value={draft.categoryCode} onChange={(e) => { const o = categories.find((c) => c.key === e.target.value); set('categoryCode', e.target.value); set('category', o?.text || e.target.value); }}>
                      {!categories.some((o) => o.key === draft.categoryCode) && <option value={draft.categoryCode}>{draft.category || draft.categoryCode}</option>}
                      {categories.map((o) => <option key={o.key} value={o.key}>{o.text}</option>)}
                    </Select>
                  </Field>
                ) : (
                  <Field label="Category"><Input readOnly className="bg-[#F6F7FD]" value={draft.category} /></Field>
                )}
                {ownFieldsEditable && (
                  <Field label="Classification">
                    <Select value={draft.classification} onChange={(e) => set('classification', e.target.value)} disabled={classifications.length === 0}>
                      <option value="">{classifications.length ? 'Select…' : 'Not configured'}</option>
                      {classifications.map((o) => <option key={o.key} value={o.key}>{o.text}</option>)}
                    </Select>
                  </Field>
                )}
                {ownFieldsEditable && (
                  <Field label="Department">
                    <Select value={draft.department} onChange={(e) => set('department', e.target.value)} disabled={departments.length === 0}>
                      <option value="">{departments.length ? 'Select…' : 'Not configured'}</option>
                      {departments.map((o) => <option key={o.key} value={o.key}>{o.text}</option>)}
                    </Select>
                  </Field>
                )}
                <Field label="Delivery (weeks)"><Input className="w-32" type="number" inputMode="numeric" min="0" placeholder="0" value={draft.deliveryWeeks} onChange={(e) => set('deliveryWeeks', e.target.value)} /></Field>
                <Field label="Target completion date *" error={bad.targetDate ? (draft.targetDate ? 'Cannot be in the past.' : 'Target completion date is required.') : undefined}>
                  <Input className={bad.targetDate ? 'border-red-400' : ''} type="date" min={todayIso()} value={draft.targetDate} onChange={(e) => set('targetDate', e.target.value)} />
                </Field>
              </div>
              <Field className="mt-3" label="Technical specifications *" error={bad.specs ? `Technical specifications are required (at least ${rules.specsMinChars} characters).` : undefined} hint={`${draft.specs.length}/${CPE_SPECS_MAX}`}>
                <TextArea className={bad.specs ? 'border-red-400' : ''} rows={3} maxLength={CPE_SPECS_MAX} placeholder="Capacity, make, model, certification, utilities, interfaces." value={draft.specs} onChange={(e) => set('specs', e.target.value)} />
              </Field>
              <Field className="mt-3" label="Terms & conditions" hint={`${draft.terms.length}/${CPE_TERMS_MAX}`}>
                <TextArea rows={3} maxLength={CPE_TERMS_MAX} placeholder="Payment milestones, warranty, delivery, penalty clauses." value={draft.terms} onChange={(e) => set('terms', e.target.value)} />
              </Field>
            </Card>

            {/* 3. vendors */}
            <Card title="Vendor Comparison" actions={<div className="flex items-center gap-3">
              {/* EDSK9B0F51 (2026-12-17 handoff §1.7): hidden entirely when VENDOR_CREATE_URL isn't
                  configured in SM30 (ConfigSet), rather than showing a dead/empty link. */}
              {config.VENDOR_CREATE_URL && (
                <a href={config.VENDOR_CREATE_URL} target="_blank" rel="noopener noreferrer" className="text-[12.5px] font-semibold text-plum hover:underline">
                  Vendor not in the list? Create vendor ↗
                </a>
              )}
              <Button onClick={addVendor}>+ Add vendor quote</Button>
            </div>}>
              {quotesShort && <Strip tone="warning" className="mb-3">Capex above ₹10 L requires L1, L2 and L3 quotes.</Strip>}
              <VendorTable vendors={draft.vendors} onPatch={patch} onSelect={(id) => setVendors((vs) => selectVendor(vs, id))} onRemove={removeVendor} />
              {showNonL1 && (
                <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3">
                  <div className="text-[12px] font-extrabold text-amber-900">Selected vendor is not L1. A written justification is mandatory.</div>
                  <Field className="mt-2" label="Non-L1 selection justification *" error={bad.nonL1 ? `A non-L1 selection requires a written justification of at least ${rules.nonL1MinChars} characters.` : undefined} hint={`${draft.nonL1Justification.length}/${CPE_NONL1_MAX}`}>
                    <TextArea className={bad.nonL1 ? 'border-red-400' : ''} rows={3} maxLength={CPE_NONL1_MAX}
                      placeholder="State the reason: quality, delivery, total cost of ownership, or strategic considerations."
                      value={draft.nonL1Justification} onChange={(e) => set('nonL1Justification', e.target.value)} />
                  </Field>
                  {narrative && <p className="mt-1.5 text-[11px] text-sap-muted">{narrative}</p>}
                </div>
              )}
            </Card>
          </>
        )}

        {/* attachments */}
        <Card title="Document Attachments">
          <AttachmentMatrix
            att={draft.attachments} single={draft.singleCpe} maxMb={maxMb} extensions={extensions}
            onChange={(f) => setDraft((d) => ({ ...d, attachments: f(d.attachments) }))}
            getFile={(id) => files.current[id]}
            onFile={(id, f) => { uploaded.current.delete(id); if (f) files.current[id] = f; else delete files.current[id]; }}
          />
        </Card>

        {!noBudget && (
          <>
            {/* 4. financial evaluation */}
            <Card title="Financial Evaluation"
              actions={<label className="flex items-center gap-2 text-[12px] font-semibold"><input type="checkbox" checked={draft.metricsEnabled} onChange={(e) => set('metricsEnabled', e.target.checked)} />Enable financial metrics</label>}>
              {!draft.metricsEnabled ? <Strip>Financial computation is switched off for this request.</Strip> : (
                <>
                  <div className="mb-3 text-[12px]"><span className="font-bold text-sap-muted">Discount / hurdle rate </span><span className="font-extrabold">{draft.hurdleRate}%</span></div>
                  <div className="mb-1 text-[11px] font-extrabold uppercase tracking-wide text-sap-muted">Projected net cash inflows (₹)</div>
                  <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    {draft.cf.map((v, i) => (
                      <Field key={i} label={`Year ${i + 1}`}>
                        <Input type="number" inputMode="decimal" placeholder="0" value={v}
                          onChange={(e) => setDraft((d) => ({ ...d, cf: d.cf.map((x, j) => (j === i ? e.target.value : x)) as CpeDraft['cf'] }))} />
                      </Field>
                    ))}
                  </div>
                  <MetricTiles {...metrics} />
                </>
              )}
            </Card>

            {/* 5. DOA preview */}
            {amount > 0 && (
              <Card title="Approval Route (auto-resolved from DOA)">
                {doa.loading && !doa.rows.length ? <Spinner /> : doa.error ? <ErrorBox message={doa.error} onRetry={doa.reload} /> : raiserAtTop ? (
                  <p className="text-[12px] font-semibold text-red-600">No approver above your position in the DOA chain. Submit is not possible from this role.</p>
                ) : route.length === 0 ? (
                  <p className="text-[12px] text-sap-muted">No active DOA rule covers this capex type and amount.</p>
                ) : (
                  <ol className="space-y-2">
                    {route.map((s) => (
                      <li key={s.level} className="flex flex-wrap items-center gap-3 text-[12px]">
                        <span className="chip border-blue-200 bg-blue-50 text-blue-800">{s.level}</span>
                        <div className="min-w-0 flex-1"><div className="font-bold">{s.role}</div><div className="text-[11px] text-sap-muted">{s.approverName || s.approver}</div></div>
                        <span className="text-[11px] text-sap-muted">{fmtDays(s.slaDays)} SLA</span>
                      </li>
                    ))}
                  </ol>
                )}
              </Card>
            )}
          </>
        )}
      </div>

      <div className="sticky bottom-0 z-10 -mx-1 mt-4 flex flex-wrap justify-end gap-2 border-t border-sap-line bg-white/90 px-1 py-3 backdrop-blur">
        <Button onClick={saveDraft} disabled={busy}>{created ? 'Retry Upload' : 'Save Draft'}</Button>
        <Button variant="primary" onClick={trySubmit} disabled={busy || (!!budget && !check.sufficient)}>{created ? 'Retry Submit' : 'Submit'}</Button>
        <Link href={back.href} className="btn btn-secondary">Cancel</Link>
      </div>

      <Modal open={errorsOpen.length > 0} title="Cannot submit" onClose={() => setErrorsOpen([])} footer={<Button variant="primary" onClick={() => setErrorsOpen([])}>OK</Button>}>
        <ul className="list-disc space-y-1.5 pl-5 text-[12.5px]">{errorsOpen.map((e) => <li key={e}>{e}</li>)}</ul>
      </Modal>

      <Modal open={confirm} title="Submit CPE" onClose={() => setConfirm(false)}
        footer={<><Button onClick={() => setConfirm(false)}>No</Button><Button variant="primary" onClick={submit}>Yes, submit</Button></>}>
        <p className="text-[13px]">Submit {inLakhs(amount)} CPE for evaluation and approval?</p>
        <p className="mt-2 text-[12.5px] text-sap-muted">
          It will go to Unit Technical for evaluation first, then to {route.length ? route[0].role : 'the next approver'}.
        </p>
      </Modal>

      <Modal open={!!failed} title="Submission Incomplete" onClose={() => setFailed(null)}
        footer={<><Button onClick={() => setFailed(null)}>Stay here</Button>{failed && <Link href={`/cpe/detail/?id=${encodeURIComponent(failed.id)}`} className="btn btn-primary">Open draft {failed.id}</Link>}</>}>
        <p className="text-[13px]">{failed?.stage === 'upload'
          ? `CPE ${failed?.id} was saved as a draft, but a document could not be uploaded. It has not been submitted.`
          : `CPE ${failed?.id} was created but could not be routed for evaluation.`}</p>
        <p className="mt-2 rounded-md bg-red-50 px-3 py-2 text-[12.5px] text-red-800">{failed?.message}</p>
        <p className="mt-2 text-[12.5px] text-sap-muted">It is kept as a draft. {failed?.stage === 'upload' ? 'Use Retry Upload or Retry Submit here: only the files not yet sent are uploaded, and no second CPE is created.' : 'Open it and submit again, or use Retry Submit here.'}</p>
      </Modal>
    </>
  );
}
