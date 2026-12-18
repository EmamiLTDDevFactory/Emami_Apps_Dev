'use client';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PageHeader, Card, Button, Field, Input, Select, TextArea, Chip, Modal, Spinner, ErrorBox, useAction, useToast } from '@/components/ui';
import { ApiError, create, fn, get, isOk, list, odataKey } from '@/lib/api';
import { useSession } from '@/lib/session';
import { useList } from '@/lib/useData';
import type { Budget, BudgetCashFlow, DoaRule } from '@/lib/entities';
import { amountHint, num, fmtInr, fmtInrFull, inLakhs, fyDigits, currentFiscalYear, isStatus, sanitizeAmountInput, toIsoDate } from '@/lib/format';
import { metricsForDisplay, metricWarnings } from '@/lib/finance';
import { dropToAboveRaiser, resolveDOA } from '@/lib/rules';
import { listDocuments, uploadDocument, validateFile, DOC_MAX_MB, DOC_EXTENSIONS, type CapexDocument } from '@/lib/documents';
import DocActions from '@/components/documents/DocActions';
import Combo from './Combo';
import { useBudgetOptions } from './useOptions';
import {
  HURDLE_RATE, DEFAULT_JUSTIF_MIN_CHARS, BUDGET_TITLE_MAX, JUSTIFICATION_MAX,
  buildBudgetPayload, buildTemplateSheets, draftFromParsed, effectiveAmount, emptyCashFlows, usesPoolReference,
  newDraft, parseBudgetSheet, todayIso, validateDraft, type BudgetDraft, type MetricValues, type Option,
} from './logic';

const msg = (e: unknown, fallback: string) => (e instanceof ApiError || e instanceof Error ? e.message : fallback);
const TEMPLATE_INVALID = "This file doesn't look like the Budget template - please download a fresh copy and fill that in instead.";
const TEMPLATE_EMPTY = 'The uploaded file has no data rows - fill in at least one budget row below the header.';

type RowStatus = 'new' | 'pending' | 'ok' | 'failed';

interface BudgetRow {
  key: string;
  draft: BudgetDraft;
  attachmentFiles: File[];
  attachmentsUploaded: boolean;
  status: RowStatus;
  budgetId?: string;
  error?: string;
  /** rule 1 of the EDSK9B0F51 handoff: the server can flip Capextype to COMMONPOOL below a
   * configured limit, on create and again on submit - re-read from each response and flagged here
   * rather than trusted from what was sent. */
  capextypeChanged?: boolean;
  finalCapextype?: string;
}

let rowSeq = 0;
const newRowKey = () => `row-${++rowSeq}-${Math.random().toString(36).slice(2, 8)}`;
const newRow = (draft: BudgetDraft): BudgetRow => ({ key: newRowKey(), draft, attachmentFiles: [], attachmentsUploaded: false, status: 'new' });

export default function BudgetCreate() {
  return <Suspense fallback={<Spinner />}><Inner /></Suspense>;
}

/** Approved COMMONPOOL budgets, for the Reference Budget dropdown (EDSK9B0F51 section 2). The
 * $filter on Capextype/Status "was not tested yet" per the handoff - try it server-side first,
 * fall back to an unfiltered read + client-side filter if SAP rejects or ignores it. */
function usePoolOptions() {
  const [pools, setPools] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const r = await list<Budget>('BudgetSet', { $filter: "Capextype eq 'COMMONPOOL' and Status eq 'APPROVED'" });
        const rows = r.rows.filter((b) => b.Capextype === 'COMMONPOOL' && isStatus(b.Status, 'APPROVED'));
        if (live) { setPools(rows); setError(''); }
      } catch {
        try {
          const r = await list<Budget>('BudgetSet');
          if (live) { setPools(r.rows.filter((b) => b.Capextype === 'COMMONPOOL' && isStatus(b.Status, 'APPROVED'))); setError(''); }
        } catch (e) { if (live) setError(msg(e, 'Could not load common pool budgets.')); }
      } finally { if (live) setLoading(false); }
    })();
    return () => { live = false; };
  }, []);
  const options = useMemo<Option[]>(() => pools.map((b) => ({ key: b.Budgetid, text: `${b.Budgetid} - ${b.Title} - ${inLakhs(b.AmtAvailable)} available` })), [pools]);
  return { pools, options, loading, error };
}

function Inner() {
  const editId = useSearchParams().get('id') ?? '';
  const router = useRouter();
  const toast = useToast();
  const { busy, run } = useAction();
  const { fiscalYear, cfgNum, userId, role } = useSession();
  const { plants, capexTypes, categories, classifications, departments, loading: optsLoading, error: optsError } = useBudgetOptions();
  const { options: poolOptions, loading: poolsLoading, error: poolsError } = usePoolOptions();
  const rules = useList<DoaRule>('DoaRuleSet', { $expand: 'DoaRuleToChain' });
  const justifMin = cfgNum('JUSTIF_MIN_CHARS', DEFAULT_JUSTIF_MIN_CHARS);
  const fyDigitsNow = fyDigits(fiscalYear) || currentFiscalYear();

  const [rows, setRows] = useState<BudgetRow[]>(() => [newRow(newDraft(''))]);
  const [rowErrors, setRowErrors] = useState<Record<string, string[]>>({});
  const [loadingDraft, setLoadingDraft] = useState(!!editId);
  const [loadError, setLoadError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const setRow = (key: string, patch: Partial<BudgetRow> | ((r: BudgetRow) => Partial<BudgetRow>)) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...(typeof patch === 'function' ? patch(r) : patch) } : r)));
  const setDraft = (key: string, k: keyof BudgetDraft, v: BudgetDraft[keyof BudgetDraft]) =>
    setRow(key, (r) => ({ draft: { ...r.draft, [k]: v } }));

  // ---- load an existing DRAFT for editing (BudgetEdit route) - locks the grid to this one row ----
  useEffect(() => {
    if (!editId) { setLoadingDraft(false); return; }
    let live = true;
    (async () => {
      try {
        const key = `BudgetSet${odataKey(editId)}`;
        const b = await get<Budget>(key);
        if (!live) return;
        if (!b) { toast(`Record ${editId} could not be found.`, 'error'); router.replace('/budget/'); return; }
        if (!isStatus(b.Status, 'DRAFT')) { toast('Only a DRAFT budget can be edited.', 'error'); router.replace(`/budget/detail/?id=${encodeURIComponent(editId)}`); return; }
        const fl = await list<BudgetCashFlow>(`${key}/BudgetToCashFlows`);
        if (!live) return;
        const cf = emptyCashFlows();
        fl.rows.forEach((r) => { const i = (parseInt(r.Yearnr, 10) || 0) - 1; if (i >= 0 && i < cf.length) cf[i] = num(r.Amount) ? String(num(r.Amount)) : ''; });
        const draft: BudgetDraft = {
          budgetId: b.Budgetid, fiscalYear: b.Fiscalyear, title: b.Title, plant: b.Werks, capexType: b.Capextype,
          refBudgetid: b.RefBudgetid || '', category: b.Category,
          classification: b.Classification || '', department: b.Department || '',
          amount: String(num(b.Investment) || num(b.AmtApproved) || ''), currency: b.Waers || 'INR', carryFwd: b.CarryFwd === 'X',
          justification: b.Justification, expectedBenefit: b.ExpectedBenefit || '', metricsEnabled: b.MetricsOn === 'X', cf,
          targetDate: toIsoDate(b.TargetDate),
        };
        const row = newRow(draft);
        row.budgetId = b.Budgetid;
        setRows([row]);
        const docs = await listDocuments('BUD', editId).catch(() => [] as CapexDocument[]);
        if (live) setEditDocs(docs);
      } catch (e) { if (live) setLoadError(msg(e, 'Could not load the draft.')); }
      finally { if (live) setLoadingDraft(false); }
    })();
    return () => { live = false; };
  }, [editId, router, toast]);

  // ---- defaults for a NEW budget's first row once the lists are known ----
  useEffect(() => {
    if (editId) return;
    setRows((rs) => rs.map((r, i) => {
      if (i > 0) return r;
      let n = r.draft;
      let changed = false;
      if (!n.plant && plants.length) { n = { ...n, plant: plants[0].key }; changed = true; }
      if (capexTypes.length && !capexTypes.some((o) => o.key === n.capexType)) { n = { ...n, capexType: capexTypes[0].key }; changed = true; }
      if (categories.length && !categories.some((o) => o.key === n.category)) { n = { ...n, category: categories[0].key }; changed = true; }
      return changed ? { ...r, draft: n } : r;
    }));
  }, [editId, plants, capexTypes, categories]);

  const payload = useCallback((d: BudgetDraft) => {
    const m = d.metricsEnabled ? metricsForDisplay(effectiveAmount(d), d.cf, HURDLE_RATE) : { irr: null, npv: null, payback: null };
    return buildBudgetPayload(d, m, fyDigitsNow);
  }, [fyDigitsNow]);

  // ---- rows ----
  const addRow = () => setRows((rs) => [...rs, newRow(newDraft(plants[0]?.key ?? '', { capexType: capexTypes[0]?.key, category: categories[0]?.key }))]);
  const removeRow = (key: string) => setRows((rs) => (rs.length <= 1 ? rs : rs.filter((r) => r.key !== key)));

  // ---- Attachments for an existing draft being edited (DocXferSet, same pattern as before) ----
  const [editDocs, setEditDocs] = useState<CapexDocument[]>([]);
  const [editDocsError, setEditDocsError] = useState('');
  const [upload, setUpload] = useState<null | { title: string; note: string; file: File | null }>(null);
  const reloadEditDocs = useCallback(async () => {
    if (!editId) return;
    try { setEditDocs(await listDocuments('BUD', editId)); setEditDocsError(''); }
    catch (e) { setEditDocsError(msg(e, 'Could not load the attachments.')); }
  }, [editId]);
  async function doUpload() {
    if (!upload?.file || !editId) return;
    const bad = validateFile(upload.file, { extensions: DOC_EXTENSIONS, maxMb: DOC_MAX_MB });
    if (bad) { toast(bad, 'error'); return; }
    const done = await run(async () => {
      await uploadDocument({ doctype: 'BUD', docid: editId, category: 'GEN', file: upload.file!, title: upload.title.trim() || undefined, note: upload.note.trim() });
      return true;
    }, 'Document uploaded.');
    if (done) { setUpload(null); await reloadEditDocs(); }
  }

  // ---- submit: sequential, one row at a time (never parallel - number range and pool lock) ----
  async function submitOneRow(key: string): Promise<boolean> {
    setRow(key, { status: 'pending', error: undefined });
    const row = rows.find((r) => r.key === key);
    if (!row) return false;
    let budgetId = row.budgetId || '';
    try {
      // A row that already has a Budgetid (created earlier, a later step failed) is re-saved with
      // that same Budgetid rather than POSTed again as a brand-new budget.
      const body = budgetId ? { ...payload(row.draft), Budgetid: budgetId } : payload(row.draft);
      const r = await create<{ Budgetid?: string; Capextype?: string }>('BudgetSet', body);
      budgetId = r.Budgetid || budgetId;
      const capextypeChanged = !!r.Capextype && r.Capextype !== row.draft.capexType;
      setRow(key, { budgetId, capextypeChanged, finalCapextype: r.Capextype || row.draft.capexType });

      if (!row.attachmentsUploaded) {
        for (const f of row.attachmentFiles) await uploadDocument({ doctype: 'BUD', docid: budgetId, category: 'GEN', file: f });
        setRow(key, { attachmentsUploaded: true });
      }

      const s = await fn('SubmitDocument', { DocType: 'BUD', DocId: budgetId });
      if (!isOk(s)) throw new Error(s.Message || 'SAP did not accept the submission.');

      // Re-read Capextype after submit too - the auto-common-pool rule runs again here.
      const after = await get<Budget>(`BudgetSet${odataKey(budgetId)}`).catch(() => null);
      setRow(key, (x) => ({
        status: 'ok', budgetId, error: undefined,
        capextypeChanged: after ? after.Capextype !== row.draft.capexType : x.capextypeChanged,
        finalCapextype: after?.Capextype || x.finalCapextype,
      }));
      return true;
    } catch (e) {
      setRow(key, { status: 'failed', budgetId: budgetId || undefined, error: msg(e, 'Could not process this budget.') });
      return false;
    }
  }

  function askSubmitAll() {
    const errs: Record<string, string[]> = {};
    rows.forEach((r) => {
      if (r.status === 'ok') return;
      const e = validateDraft(r.draft, justifMin, { classifications, departments });
      if (e.length) errs[r.key] = e;
    });
    setRowErrors(errs);
    if (Object.keys(errs).length) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    setConfirm(true);
  }

  async function submitAll() {
    setConfirm(false);
    const toSubmit = rows.filter((r) => r.status !== 'ok').map((r) => r.key);
    let anyOk = false;
    await run(async () => {
      // Sequential on purpose (number range + pool lock) - never Promise.all.
      for (const key of toSubmit) {
        const ok = await submitOneRow(key);
        if (ok) anyOk = true;
      }
      return true;
    });
    if (editId && anyOk) { router.push(`/budget/detail/?id=${encodeURIComponent(editId)}`); return; }
    if (anyOk) toast('Submitted. See the status of each budget below - any still marked Failed can be fixed and submitted again.', 'success');
  }

  // ---- Excel: download template / upload -> appends rows to the grid, same submit loop as Add Row ----
  async function downloadTemplate() {
    try {
      const XLSX = await import('xlsx');
      const s = buildTemplateSheets({ plants, capexTypes, categories, classifications, departments });
      const wb = XLSX.utils.book_new();
      const t = XLSX.utils.aoa_to_sheet(s.template);
      t['!cols'] = s.template[0].map(() => ({ wch: 22 }));
      XLSX.utils.book_append_sheet(wb, t, 'Budget Template');
      const ins = XLSX.utils.aoa_to_sheet(s.instructions);
      ins['!cols'] = [{ wch: 70 }];
      XLSX.utils.book_append_sheet(wb, ins, 'Instructions');
      XLSX.writeFile(wb, 'Budget_Upload_Template.xlsx');
    } catch { toast('Could not create the template.', 'error'); }
  }

  async function onFile(file: File | undefined) {
    if (fileRef.current) fileRef.current.value = '';
    if (!file) return;
    let aoa: unknown[][];
    try {
      const XLSX = await import('xlsx');
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const name = wb.SheetNames.includes('Budget Template') ? 'Budget Template' : wb.SheetNames[0];
      const sheet = name ? wb.Sheets[name] : undefined;
      if (!sheet) { toast(TEMPLATE_INVALID, 'error'); return; }
      aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '', blankrows: false });
    } catch { toast(TEMPLATE_INVALID, 'error'); return; }

    const parsed = parseBudgetSheet(aoa, { plants, capexTypes, categories, classifications, departments, defaultPlant: plants[0]?.key || '', defaultCapexType: capexTypes[0]?.key, defaultCategory: categories[0]?.key });
    if (parsed.kind === 'error') { toast(parsed.reason === 'empty' ? TEMPLATE_EMPTY : TEMPLATE_INVALID, 'error'); return; }
    const newRows = parsed.budgets.map((p) => newRow(draftFromParsed(p)));
    setRows((rs) => {
      // Replace a single still-empty first row (the screen's default starting state) instead of
      // leaving a stray blank row in front of the imported ones.
      const isBlankStarter = rs.length === 1 && !rs[0].draft.title.trim() && rs[0].status === 'new';
      return isBlankStarter ? newRows : [...rs, ...newRows];
    });
    const warned = parsed.budgets.filter((p) => p.warnings.length).length;
    toast(`Added ${newRows.length} budget${newRows.length === 1 ? '' : 's'} from ${file.name}${warned ? ` (${warned} with a value that wasn't recognised and was defaulted - check each row)` : ''}. Review below, then Submit.`, warned ? 'info' : 'success');
  }

  const back = () => router.push(editId ? `/budget/detail/?id=${encodeURIComponent(editId)}` : '/budget/');
  const title = editId ? 'Edit Capex Budget' : 'Create Capex Budgets';
  const totalAmount = rows.reduce((n, r) => n + effectiveAmount(r.draft), 0);
  const anyFailed = rows.some((r) => r.status === 'failed');
  const allOk = rows.length > 0 && rows.every((r) => r.status === 'ok');

  if (loadingDraft) return <><PageHeader title={title} back={{ href: '/budget/', label: 'Budgets' }} /><Spinner /></>;
  if (loadError) return <><PageHeader title={title} back={{ href: '/budget/', label: 'Budgets' }} /><ErrorBox message={loadError} /></>;

  return (
    <>
      <PageHeader title={title} back={{ href: editId ? `/budget/detail/?id=${encodeURIComponent(editId)}` : '/budget/', label: editId ? 'Budget' : 'Budgets' }} />
      {optsError && <div className="mb-3"><ErrorBox message={optsError} /></div>}
      {poolsError && <div className="mb-3"><ErrorBox message={poolsError} /></div>}

      {!editId && (
        <Card title="Fill from Excel" hint="Download the template, fill it in Excel (one row per budget - no more line items), then upload it. Every row in the file is added as its own budget row below, ready to review and Submit.">
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => { void downloadTemplate(); }} disabled={optsLoading}>Download Template</Button>
            <Button variant="secondary" disabled={busy || optsLoading} onClick={() => fileRef.current?.click()}>Upload Filled Template</Button>
            <input ref={fileRef} type="file" accept=".xlsx" className="hidden" aria-label="Upload filled template" onChange={(e) => { void onFile(e.target.files?.[0]); }} />
            {busy && <span className="text-[12px] text-sap-muted">Working…</span>}
          </div>
        </Card>
      )}

      <div className="mt-4 space-y-4">
        {rows.map((row, i) => (
          <BudgetRowCard
            key={row.key} index={i} row={row} removable={!editId && rows.length > 1}
            plants={plants} capexTypes={capexTypes} categories={categories} classifications={classifications} departments={departments}
            poolOptions={poolOptions} poolsLoading={poolsLoading}
            rulesRows={rules.rows} errors={rowErrors[row.key] || []}
            userId={userId} role={role}
            onChange={(k, v) => setDraft(row.key, k, v)}
            onRemove={() => removeRow(row.key)}
            onAttachmentsChange={(files) => setRow(row.key, { attachmentFiles: files })}
            onRetry={() => { void submitOneRow(row.key); }}
            busy={busy}
          />
        ))}
      </div>

      {editId && (
        <Card className="mt-4" title="Attachments" hint="Documents are not a Budget field - uploaded under DocXferSet (category GEN), which accumulates files rather than replacing them."
          actions={<Button onClick={() => setUpload({ title: '', note: '', file: null })}>Upload document</Button>}>
          {editDocsError && <ErrorBox message={editDocsError} onRetry={reloadEditDocs} />}
          {!editDocsError && editDocs.length === 0 && <p className="text-[12px] text-sap-muted">No documents attached.</p>}
          {editDocs.length > 0 && (
            <ul className="divide-y divide-sap-line text-[12px]">
              {editDocs.map((d) => (
                <li key={`${d.Doctype}${d.Docseq}`} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                  <span className="min-w-0"><b>{d.DocTitle || d.Filename}</b><span className="text-sap-muted">{d.SizeText ? ` · ${d.SizeText}` : ''}</span></span>
                  <DocActions doc={d} onRemoved={() => { void reloadEditDocs(); }} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {!editId && (
        <div className="mt-4">
          <Button onClick={addRow}>+ Add Row</Button>
        </div>
      )}

      <div className="sticky bottom-0 -mx-1 mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-sap-line bg-white/85 px-1 py-3 backdrop-blur">
        <span className="mr-auto text-[12px] font-bold">{rows.length} budget{rows.length === 1 ? '' : 's'} &middot; {fmtInrFull(totalAmount)}</span>
        <Button disabled={busy}>{/* placeholder keeps the flex row stable while nothing else sits here for edit mode */}</Button>
        <Button variant="primary" disabled={busy || allOk} onClick={askSubmitAll}>{anyFailed ? 'Retry Failed & Submit' : 'Submit'}</Button>
        <Button disabled={busy} onClick={back}>{allOk ? 'Done' : 'Cancel'}</Button>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Submit Budgets"
        footer={<><Button onClick={() => setConfirm(false)}>Cancel</Button><Button variant="primary" disabled={busy} onClick={() => { void submitAll(); }}>Submit</Button></>}>
        <p className="text-[13px]">Submit {rows.filter((r) => r.status !== 'ok').length} budget{rows.filter((r) => r.status !== 'ok').length === 1 ? '' : 's'} totalling {fmtInrFull(totalAmount)} for approval?</p>
        <p className="mt-2 text-[12px] text-sap-muted">Each budget is processed one at a time and routed to its own approval chain. If one fails, the others already saved are kept - fix the failed one and submit again.</p>
      </Modal>

      <Modal open={!!upload} title="Upload document" onClose={() => setUpload(null)}
        footer={<><Button onClick={() => setUpload(null)}>Cancel</Button><Button variant="primary" disabled={busy || !upload?.file} onClick={() => { void doUpload(); }}>Upload</Button></>}>
        {upload && (
          <div className="space-y-3">
            <Field label="Title"><Input maxLength={120} value={upload.title} onChange={(e) => setUpload({ ...upload, title: e.target.value })} /></Field>
            <Field label="Note"><TextArea rows={2} maxLength={255} value={upload.note} onChange={(e) => setUpload({ ...upload, note: e.target.value })} /></Field>
            <Field label="File *"><input type="file" aria-label="File" className="text-[11px]" onChange={(e) => setUpload({ ...upload, file: e.target.files?.[0] ?? null })} /></Field>
          </div>
        )}
      </Modal>
    </>
  );
}

interface RowCardProps {
  index: number;
  row: BudgetRow;
  removable: boolean;
  plants: Option[]; capexTypes: Option[]; categories: Option[]; classifications: Option[]; departments: Option[];
  poolOptions: Option[]; poolsLoading: boolean;
  rulesRows: DoaRule[];
  errors: string[];
  userId: string; role: string;
  onChange: (k: keyof BudgetDraft, v: BudgetDraft[keyof BudgetDraft]) => void;
  onRemove: () => void;
  onAttachmentsChange: (files: File[]) => void;
  onRetry: () => void;
  busy: boolean;
}

function BudgetRowCard({ index, row, removable, plants, capexTypes, categories, classifications, departments, poolOptions, poolsLoading, rulesRows, errors, userId, role, onChange, onRemove, onAttachmentsChange, onRetry, busy }: RowCardProps) {
  const { draft } = row;
  const amount = effectiveAmount(draft);
  const metrics = useMemo<MetricValues>(
    () => (draft.metricsEnabled ? metricsForDisplay(amount, draft.cf, HURDLE_RATE) : { irr: null, npv: null, payback: null }),
    [draft.metricsEnabled, draft.cf, amount]);
  const warn = metricWarnings(metrics, HURDLE_RATE);
  const fullDoa = useMemo(() => resolveDOA(rulesRows, draft.capexType, amount, 'BUD').chain, [rulesRows, draft.capexType, amount]);
  // EDSK9B0F6I (2026-12-18 handoff §4): same "starts above the raiser" rule as CPE's route preview
  // (see dropToAboveRaiser's own comment for why this must stay preview-only). Budget has no Unit
  // Technical step to skip first, unlike CPE.
  const doa = useMemo(
    () => dropToAboveRaiser(fullDoa, userId, role, (s) => s.role, (s) => s.approver).map((s, i) => ({ ...s, level: i + 1 })),
    [fullDoa, userId, role],
  );
  const raiserAtTop = fullDoa.length > 0 && doa.length === 0;
  const projects = usesPoolReference(draft.capexType);
  const showErr = errors.length > 0;
  const justLen = draft.justification.trim().length;
  const fmtM = (v: number | null, f: (n: number) => string) => (v === null || isNaN(v) ? '—' : f(v));
  const statusChip = row.status === 'ok' ? <Chip tone="success">Submitted{row.budgetId ? ` · ${row.budgetId}` : ''}</Chip>
    : row.status === 'failed' ? <Chip tone="error">Failed{row.budgetId ? ` · ${row.budgetId} (saved as draft)` : ''}</Chip>
    : row.status === 'pending' ? <Chip tone="info">Working…</Chip> : null;

  return (
    <Card
      title={<span className="inline-flex flex-wrap items-center gap-2">Budget {index + 1}{row.draft.title && <span className="font-normal text-sap-muted">· {row.draft.title}</span>}{statusChip}</span>}
      actions={<>
        {row.status === 'failed' && <Button disabled={busy} onClick={onRetry}>Retry</Button>}
        {removable && row.status !== 'ok' && <Button variant="danger" disabled={busy} onClick={onRemove} aria-label={`Remove budget ${index + 1}`}>{'✕'}</Button>}
      </>}>
      {row.error && (
        <div role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-800">{row.error}</div>
      )}
      {row.capextypeChanged && (
        <div role="status" className="mb-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-[12px] text-blue-800">
          Moved to Common Pool (amount below the configured limit). Saved as <b>{row.finalCapextype}</b> instead of {draft.capexType}.
        </div>
      )}
      {showErr && (
        <div role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[12px] text-red-800">
          <div className="mb-1 font-bold">Cannot submit this budget</div>
          <ul className="list-disc pl-4">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}

      <fieldset disabled={row.status === 'ok'} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Budget Title *" error={showErr && !draft.title.trim() ? 'Required' : undefined} hint={`${draft.title.length}/${BUDGET_TITLE_MAX}`}>
            <Input value={draft.title} onChange={(e) => onChange('title', e.target.value)} placeholder="e.g. Manufacturing Capacity Expansion" maxLength={BUDGET_TITLE_MAX} />
          </Field>
          <Field label="Plant / Unit *" error={showErr && !draft.plant ? 'Required' : undefined}>
            <Combo options={plants} value={draft.plant} onChange={(k) => onChange('plant', k)} placeholder="Search by plant code or name" invalid={showErr && !draft.plant} />
          </Field>
          <Field label="Capex Type *">
            <Select value={draft.capexType} onChange={(e) => { const v = e.target.value; onChange('capexType', v); if (!usesPoolReference(v)) onChange('refBudgetid', ''); }}>
              {!capexTypes.some((o) => o.key === draft.capexType) && <option value={draft.capexType}>{draft.capexType}</option>}
              {capexTypes.map((o) => <option key={o.key} value={o.key}>{o.text}</option>)}
            </Select>
          </Field>
          {projects && (
            <Field label="Reference Budget (Common Pool) *" error={showErr && !draft.refBudgetid.trim() ? 'Required for a Projects budget' : undefined}
              hint={poolsLoading ? 'Loading approved common pool budgets…' : undefined}>
              <Combo options={poolOptions} value={draft.refBudgetid} onChange={(k) => onChange('refBudgetid', k)} placeholder="Search by Budget ID or title" invalid={showErr && !draft.refBudgetid.trim()} allLabel="None" />
            </Field>
          )}
          <Field label="Category *">
            <Select value={draft.category} onChange={(e) => onChange('category', e.target.value)}>
              {!categories.some((o) => o.key === draft.category) && <option value={draft.category}>{draft.category}</option>}
              {categories.map((o) => <option key={o.key} value={o.key}>{o.text}</option>)}
            </Select>
          </Field>
          <Field label="Budget Amount (₹) *" error={showErr && !(amount > 0) ? 'Enter an amount greater than zero' : undefined} hint={amountHint(draft.amount) || <>&nbsp;</>}>
            <Input type="text" inputMode="decimal" placeholder="0" value={draft.amount} onChange={(e) => onChange('amount', sanitizeAmountInput(e.target.value))} />
          </Field>
          <Field label="Currency"><div className="field flex items-center bg-gray-50 font-semibold">{draft.currency || 'INR'}</div></Field>
          <Field label="Funding Source"><div className="field flex items-center bg-gray-50 font-semibold">New Budget Allocation</div></Field>
          <Field label={classifications.length ? 'Classification *' : 'Classification'}
            error={showErr && classifications.length > 0 && !draft.classification ? 'Required' : undefined}>
            <Select value={draft.classification} onChange={(e) => onChange('classification', e.target.value)} disabled={classifications.length === 0}>
              <option value="">{classifications.length ? 'Select…' : 'Not configured'}</option>
              {classifications.map((o) => <option key={o.key} value={o.key}>{o.text}</option>)}
            </Select>
          </Field>
          <Field label={departments.length ? 'Department *' : 'Department'}
            error={showErr && departments.length > 0 && !draft.department ? 'Required' : undefined}>
            <Select value={draft.department} onChange={(e) => onChange('department', e.target.value)} disabled={departments.length === 0}>
              <option value="">{departments.length ? 'Select…' : 'Not configured'}</option>
              {departments.map((o) => <option key={o.key} value={o.key}>{o.text}</option>)}
            </Select>
          </Field>
          <Field label="Target Completion Date *"
            error={showErr && !draft.targetDate ? 'Required' : showErr && draft.targetDate < todayIso() ? 'Cannot be in the past' : undefined}>
            <Input type="date" min={todayIso()} value={draft.targetDate} onChange={(e) => onChange('targetDate', e.target.value)} />
          </Field>
        </div>

        <label className="flex items-center gap-2 text-[12px] font-bold">
          <input type="checkbox" role="switch" checked={draft.carryFwd} onChange={(e) => onChange('carryFwd', e.target.checked)} />
          Carry forward the unused amount to next fiscal year once approved
        </label>

        <div className="space-y-4">
          <Field label="Business Justification *" error={showErr && justLen < DEFAULT_JUSTIF_MIN_CHARS ? `At least ${DEFAULT_JUSTIF_MIN_CHARS} characters (${justLen} so far)` : undefined}
            hint={`${draft.justification.length}/${JUSTIFICATION_MAX}`}>
            <TextArea rows={3} maxLength={JUSTIFICATION_MAX} value={draft.justification} onChange={(e) => onChange('justification', e.target.value)}
              placeholder="Why is this investment needed? Reference capacity, compliance, obsolescence or cost data." />
          </Field>
          <Field label="Expected Benefit" hint={`${draft.expectedBenefit.length}/600`}>
            <TextArea rows={2} maxLength={600} value={draft.expectedBenefit} onChange={(e) => onChange('expectedBenefit', e.target.value)}
              placeholder="Quantify the benefit: throughput gain, cost saving per annum, rejection reduction." />
          </Field>
          <Field label="Attachments" hint="Uploaded once this budget is saved.">
            <input
              type="file" multiple aria-label="Attachments" className="text-[12px]"
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                const bad = files.map((f) => validateFile(f, { extensions: DOC_EXTENSIONS, maxMb: DOC_MAX_MB })).find(Boolean);
                if (bad) { e.target.value = ''; onAttachmentsChange([]); return; }
                onAttachmentsChange(files);
              }}
            />
            {row.attachmentFiles.length > 0 && <p className="mt-1 text-[11px] text-sap-muted">{row.attachmentFiles.map((f) => f.name).join(', ')}</p>}
          </Field>
        </div>

        <div className="rounded-xl border border-sap-line p-3">
          <label className="mb-2 flex items-center gap-2 text-[12px] font-bold">
            <input type="checkbox" role="switch" checked={draft.metricsEnabled} onChange={(e) => onChange('metricsEnabled', e.target.checked)} />Enable financial metrics
          </label>
          {!draft.metricsEnabled ? (
            <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-[12px] text-blue-800">Financial computation is switched off for this request.</p>
          ) : (
            <>
              <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-sap-muted">Projected Net Cash Inflows</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {draft.cf.map((v, i) => (
                  <Field key={i} label={`Year ${i + 1}`}>
                    <Input type="number" inputMode="decimal" step="any" placeholder="0" value={v} onChange={(e) => onChange('cf', draft.cf.map((x, j) => (j === i ? e.target.value : x)))} />
                  </Field>
                ))}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <MetricBox label="IRR" value={fmtM(metrics.irr, (n) => `${n.toFixed(1)}%`)} foot={`hurdle ${HURDLE_RATE.toFixed(1)}%`} />
                <MetricBox label="NPV" value={fmtM(metrics.npv, (n) => fmtInr(n))} foot="at hurdle rate" />
                <MetricBox label="Payback" value={fmtM(metrics.payback, (n) => `${n.toFixed(1)} yrs`)} foot="discounted" />
              </div>
              {(warn.irrBelowHurdle || warn.npvNegative) && (
                <div role="status" className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
                  {warn.irrBelowHurdle && <>IRR of {metrics.irr?.toFixed(1)}% is below the hurdle rate of {HURDLE_RATE.toFixed(1)}%. </>}
                  {warn.npvNegative && <>NPV is negative.</>}
                </div>
              )}
            </>
          )}
        </div>

        <div className="rounded-xl border border-sap-line p-3">
          <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wide text-sap-muted">Approval Route (auto-resolved from DOA)</h3>
          {!(amount > 0) ? <p className="text-[12px] text-sap-muted">Enter a capex type and amount to see who this will be routed to.</p>
            : raiserAtTop ? <p className="text-[12px] font-semibold text-red-600">No approver above your position in the DOA chain. Submit is not possible from this role.</p>
            : doa.length === 0 ? <p className="text-[12px] text-sap-muted">No DOA rule matches this capex type and amount.</p>
            : (
              <ol className="space-y-2">
                {doa.map((s) => (
                  <li key={s.level} className="flex items-center gap-3 text-[12px]">
                    <Chip tone="info">{`L${s.level}`}</Chip>
                    <div className="min-w-0 flex-1"><div className="font-bold">{s.role}</div><div className="text-[11px] text-sap-muted">{s.approverName || s.approver}</div></div>
                    <span className="text-[11px] text-sap-muted">{s.slaDays} days SLA</span>
                  </li>
                ))}
              </ol>
            )}
        </div>
      </fieldset>
    </Card>
  );
}

function MetricBox({ label, value, foot }: { label: string; value: string; foot: string }) {
  return <div className="glass rounded-xl px-4 py-3"><div className="text-[11px] font-bold uppercase text-sap-muted">{label}</div><div className="font-display text-xl font-extrabold">{value}</div><div className="text-[11px] text-sap-muted">{foot}</div></div>;
}
