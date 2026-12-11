'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, FileUp, Headset, History, ListChecks, RotateCcw, ShoppingBag, Upload } from 'lucide-react';
import { migrationBatches, migrationImport, migrationTemplate, migrationUndo } from '@/lib/api';
import { fmtDateTime, fmtNum } from '@/lib/format';
import type { MigrationBatch, MigrationKind, MigrationResult, MigrationTemplate } from '@/lib/types';
import { Button, Card, Field, Modal, Notice, Pill, Spinner, Table, cx, inputBase } from '../ui';

/*
   Admin > Ticket migration: move OPEN tickets from another tool into Samadhan with an Excel template.
     1. Download the template (always current: the allowed values come from Samadhan when you click).
     2. Set the go-live cut-off and the old-number prefix, upload the filled file (or the old tool's own export:
        Freshdesk / ITSM tool column names are recognised) - every row is checked first, nothing is saved.
     3. Import. Each ticket keeps its old number (searchable), logged date and status, is created quietly (no mails),
        and a file "old number -> Samadhan reference" is offered for the communication to users.
   Resolved / closed rows and rows logged after the cut-off are counted, not moved. Each import is a batch: listed
   under "Previous imports" with how many tickets are still live, and can be undone (tickets go to the Trash).
   Two templates: ITSM support vendor tickets (Allied Digital's tool today) and Secondary Sales tickets (Freshdesk today).
*/
const errText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.');
const KINDS: { kind: MigrationKind; title: string; sub: string; icon: typeof Headset; prefix: string; tool: string }[] = [
  { kind: 'itsm', title: 'ITSM tickets (support vendor tool)', sub: 'Laptop, desktop, servers, network, cloud, M365, software applications, SAP - the open tickets in the ITSM support vendor\'s current tool (Allied Digital).', icon: Headset, prefix: 'AD-', tool: 'the ITSM vendor tool' },
  { kind: 'sales', title: 'Secondary Sales tickets', sub: 'Open tickets of distributors, MRs and the sales apps (mSFA, DMS, B2B ...) - Freshdesk today.', icon: ShoppingBag, prefix: 'FD-', tool: 'Freshdesk' },
];
const KIND_TITLE: Record<string, string> = { itsm: 'ITSM', sales: 'Secondary Sales' };

// A cell starting with = + - @ would run as a formula in Excel (CSV / formula injection): stored as text instead.
const cell = (v: string) => (/^[=+\-@]/.test(v) ? `'${v}` : v);
// The backend accepts request bodies up to 6 MB; keep a margin.
const MAX_BODY = 5_500_000;

async function downloadTemplate(t: MigrationTemplate) {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  const head = t.columns.map((c) => `${c.header}${c.required ? ' *' : ''}`);
  // 1. The sheet to fill: header only (the example is on its own sheet, so it is never imported by mistake).
  const ws = XLSX.utils.aoa_to_sheet([head]);
  ws['!cols'] = t.columns.map((c) => ({ wch: Math.max(14, Math.min(40, c.header.length + 4)) }));
  ws['!freeze'] = { xSplit: 0, ySplit: 1 };
  XLSX.utils.book_append_sheet(wb, ws, t.sheet.slice(0, 31));
  // 2. Instructions: one line per column.
  const listName: Record<string, string> = { applications: 'Application code', types: 'Ticket type', categories: 'Category', priorities: 'Priority', statuses: 'Status', groups: 'Assigned group', agents: 'Assigned agent', vendors: 'Support vendor', hosting: 'Hosting', environments: 'Environment', impacts: 'Impact', urgencies: 'Urgency', sources: 'Source', region: 'Region' };
  const howTo = [
    [t.title],
    [t.intro],
    ['How: fill the first sheet, one row per ticket. Columns marked * are required. Keep the header row as it is.'],
    ['Resolved / closed tickets and tickets logged after the go-live cut-off are left out by Samadhan, so a full export of the old tool can be uploaded as it is (its usual column names - e.g. Ticket ID, Created time, Full name, Group, Agent - are recognised).'],
    ['Values with no match in Samadhan (an old group, agent or category) do not stop the ticket: it is moved and the old value is kept in its history note (shown as a warning).'],
    ['Then: Samadhan > Admin > Ticket migration > Upload. Every row is checked first; nothing is saved until you press Import. Uploading the same file again skips tickets already moved.'],
    ...(t.currentVendor ? [[`Support vendor: empty = ${t.currentVendor} (the current ITSM support vendor).`]] : []),
    [],
    ['Column', 'Required', 'What to enter', 'Allowed values'],
    ...t.columns.map((c) => [c.header, c.required ? 'Yes' : '', c.hint, c.list ? `sheet "Lists", column "${listName[c.list] ?? c.list}"` : '']),
  ];
  const wi = XLSX.utils.aoa_to_sheet(howTo);
  wi['!cols'] = [{ wch: 28 }, { wch: 9 }, { wch: 90 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, wi, 'Instructions');
  // 3. Example row.
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([head, t.columns.map((c) => c.example)]), 'Example');
  // 4. Allowed values, one column per list (live from Samadhan).
  const lists = Object.entries(t.values).filter(([k, v]) => v.length && (t.columns.some((c) => c.list === k) || k === 'subCategories'));
  const titles = lists.map(([k]) => (k === 'subCategories' ? 'Category > Sub-category' : listName[k] ?? k));
  const depth = Math.max(0, ...lists.map(([, v]) => v.length));
  const aoa = [titles, ...Array.from({ length: depth }, (_, i) => lists.map(([, v]) => cell(v[i] ?? '')))];
  const wl = XLSX.utils.aoa_to_sheet(aoa);
  wl['!cols'] = titles.map(() => ({ wch: 34 }));
  XLSX.utils.book_append_sheet(wb, wl, 'Lists');
  XLSX.writeFile(wb, t.file);
}

/** Reads the filled sheet (the template's sheet, else the first) as text rows; Excel dates become ISO times. */
async function readRows(f: File, sheetName: string): Promise<string[][]> {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true });
  const name = wb.SheetNames.find((n) => n.toLowerCase() === sheetName.slice(0, 31).toLowerCase()) ?? wb.SheetNames[0];
  const raw = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], { header: 1, raw: true, defval: '' });
  return raw.map((r) => r.map((c) => (c instanceof Date ? c.toISOString() : String(c ?? '').trim())));
}

async function downloadRows(file: string, head: string[], rows: (string | number)[][]) {
  const XLSX = await import('xlsx');
  const safe = (v: string | number) => (typeof v === 'string' && /^[=+\-@]/.test(v) ? `'${v}` : v);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([head, ...rows.map((r) => r.map(safe))]), 'Result');
  XLSX.writeFile(wb, file);
}

export function MigrationTab() {
  const [batches, setBatches] = useState<MigrationBatch[] | null>(null);
  const [batchError, setBatchError] = useState('');
  const loadBatches = useCallback(async () => {
    try { setBatches(await migrationBatches()); setBatchError(''); } catch (e) { setBatchError(errText(e)); setBatches([]); }
  }, []);
  useEffect(() => { void loadBatches(); }, [loadBatches]);
  return (
    <div className="space-y-4" data-testid="admin-migration">
      <p className="text-sm text-muted">Going live on Samadhan? Bring the <b>open</b> tickets across from the old tools: download the template (or use the old tool&apos;s own export), upload it, import. Nothing is saved until you press Import, and nobody is emailed.</p>
      <CutoverPlan />
      {KINDS.map((k) => <MigrationCard key={k.kind} {...k} onImported={loadBatches} />)}
      <Batches batches={batches} error={batchError} reload={loadBatches} />
    </div>
  );
}

/** The go-live sequence (industry practice for a help-desk cut-over: freeze, final export, rehearsal, import, reconcile). */
function CutoverPlan() {
  const steps = [
    ['Agree the go-live date and time', 'e.g. a Monday 09:00. This is the cut-off: tickets logged before it are moved, tickets after it are raised in Samadhan.'],
    ['Rehearse a few days before', 'Export the open tickets from Freshdesk and the ITSM vendor tool, upload with the cut-off set, read the warnings, Import, check a few tickets - then Undo the rehearsal under "Previous imports".'],
    ['Fix the masters', 'Add missing groups, agents, categories and applications the warnings point at (Admin), so the final import lands in the right queues.'],
    ['At the cut-off: freeze the old tools', 'Stop new tickets there (auto-reply / banner pointing to Samadhan); agents finish updates.'],
    ['Final export and import', 'Export all tickets (open ones are enough - resolved / closed rows are left out anyway), Upload & check, Import.'],
    ['Reconcile', 'Compare "moved" per desk and status with the old tool\'s open count; download "Old number → Samadhan reference".'],
    ['Communicate', 'Mail users / distributors the new references and the portal link. Keep the old tools read-only for look-ups.'],
  ];
  return (
    <Card title={<span className="inline-flex items-center gap-1.5"><ListChecks size={15} className="text-accent" /> Go-live cut-over plan</span>} sub="The order of work for moving the open tickets on go-live day.">
      <details className="text-[13px]" data-testid="migration-plan">
        <summary className="cursor-pointer font-medium text-accent">Show the 7 steps</summary>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5">
          {steps.map(([t, d]) => <li key={t}><b>{t}.</b> <span className="text-muted">{d}</span></li>)}
        </ol>
      </details>
    </Card>
  );
}

function Counts({ title, data }: { title: string; data?: Record<string, number> }) {
  const e = Object.entries(data ?? {}).sort((a, b) => b[1] - a[1]);
  if (!e.length) return null;
  return (
    <div className="min-w-0 flex-1 basis-48">
      <div className="text-2xs font-semibold uppercase tracking-wide text-muted">{title}</div>
      <ul className="mt-1 space-y-0.5">{e.map(([k, n]) => <li key={k} className="flex justify-between gap-2"><span className="truncate">{k}</span><span className="num font-semibold">{fmtNum(n)}</span></li>)}</ul>
    </div>
  );
}

function MigrationCard({ kind, title, sub, icon: Icon, prefix: defPrefix, tool, onImported }: (typeof KINDS)[number] & { onImported: () => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [tpl, setTpl] = useState<MigrationTemplate | null>(null);
  const [rows, setRows] = useState<string[][] | null>(null);
  const [fileName, setFileName] = useState('');
  const [check, setCheck] = useState<MigrationResult | null>(null);
  const [done, setDone] = useState<MigrationResult | null>(null);
  const [slaFrom, setSlaFrom] = useState<'import' | 'logged'>('import');
  const [cutoff, setCutoff] = useState('');
  const [prefix, setPrefix] = useState(defPrefix);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const opts = { cutoff, prefix: prefix.trim().toUpperCase() };
  const template = async () => {
    setBusy('template');
    setError('');
    try { const t = tpl ?? await migrationTemplate(kind); setTpl(t); await downloadTemplate(t); } catch (e) { setError(errText(e)); } finally { setBusy(''); }
  };
  const checkRows = async (r: string[][]) => setCheck(await migrationImport(kind, r, true, slaFrom, opts));
  const upload = async (f: File) => {
    setBusy('check');
    setError('');
    setCheck(null);
    setDone(null);
    try {
      const t = tpl ?? await migrationTemplate(kind);
      setTpl(t);
      const r = await readRows(f, t.sheet);
      if (JSON.stringify(r).length > MAX_BODY) throw new Error(`The file is too large to upload at once (${r.length - 1} rows). Split it into two or more files and upload them one after the other.`);
      setRows(r);
      setFileName(f.name);
      await checkRows(r);
    } catch (e) { setError(errText(e)); } finally { setBusy(''); if (file.current) file.current.value = ''; }
  };
  // Cut-off / prefix changed after a check: the check is stale - check the same file again.
  const recheck = async () => {
    if (!rows) return;
    setBusy('check');
    setError('');
    try { await checkRows(rows); } catch (e) { setError(errText(e)); } finally { setBusy(''); }
  };
  const stale = !!check && ((check.cutoff ? 1 : 0) !== (cutoff ? 1 : 0) || (check.prefix ?? '') !== opts.prefix);
  const run = async () => {
    if (!rows || !check) return;
    setConfirm(false);
    setBusy('import');
    setError('');
    try { const r = await migrationImport(kind, rows, false, slaFrom, opts); setDone(r); setCheck(null); onImported(); } catch (e) { setError(errText(e)); } finally { setBusy(''); }
  };
  const errorReport = () => check && downloadRows(`${kind}-migration-errors.xlsx`, ['Row in your file', 'Legacy ticket no', 'What to fix'], check.errors.map((e) => [e.line, e.legacyRef ?? '', e.error]));
  const warningReport = () => check && downloadRows(`${kind}-migration-warnings.xlsx`, ['Row in your file', 'Legacy ticket no', 'Moved, but'], (check.warnings ?? []).map((w) => [w.line, w.legacyRef ?? '', w.warning]));
  const mapping = () => done && downloadRows(`${kind}-migration-old-to-new.xlsx`, ['Row in your file', 'Old ticket no', 'Samadhan ticket', 'Samadhan reference'], done.created.map((c) => [c.line, c.legacyRef, c.id, c.ref]));
  const Step = ({ n, children }: { n: number; children: React.ReactNode }) => (
    <div className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent/15 text-2xs font-bold text-accent">{n}</span><div className="min-w-0 flex-1 space-y-2">{children}</div></div>
  );
  const warnings = check?.warnings ?? [];
  const warnCount = check?.warningCount ?? warnings.length;
  return (
    <Card title={<span className="inline-flex items-center gap-1.5"><Icon size={15} className="text-accent" /> {title}</span>} sub={sub}>
      <div className="space-y-4 text-[13px]" data-testid={`migration-${kind}`}>
        {error && <Notice onClose={() => setError('')}>{error}</Notice>}
        <Step n={1}>
          <div className="font-semibold">Download the template</div>
          <p className="text-2xs text-muted">Excel with the sheet to fill, an Instructions sheet, an Example and the allowed values (Lists) - taken from Samadhan right now. An export from {tool} can also be uploaded as it is: its usual column names are recognised.</p>
          <Button onClick={template} disabled={!!busy}>{busy === 'template' ? <Spinner /> : <Download size={14} />} Download template</Button>
        </Step>
        <Step n={2}>
          <div className="font-semibold">Set the cut-off, upload the file - it is checked, not saved</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Go-live cut-off (IST)" hint="Tickets logged after it are left out. Empty = no cut-off.">
              <input type="datetime-local" className={cx('h-9 w-full', inputBase)} value={cutoff} onChange={(e) => setCutoff(e.target.value)} data-testid={`migration-${kind}-cutoff`} />
            </Field>
            <Field label="Old number prefix" hint={`Added in front of the old number (1045 → ${opts.prefix || ''}1045), so numbers of two tools never clash.`}>
              <input className={cx('h-9 w-full uppercase', inputBase)} value={prefix} maxLength={10} onChange={(e) => setPrefix(e.target.value)} data-testid={`migration-${kind}-prefix`} />
            </Field>
          </div>
          <input ref={file} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => file.current?.click()} disabled={!!busy}>{busy === 'check' ? <Spinner /> : <Upload size={14} />} Upload &amp; check</Button>
            {fileName && <span className="inline-flex items-center gap-1 text-2xs text-muted"><FileSpreadsheet size={13} /> {fileName}</span>}
          </div>
          {check && stale && (
            <Notice tone="warn">The cut-off or prefix changed after the check. <button type="button" className="font-semibold underline" onClick={recheck}>Check the file again</button></Notice>
          )}
          {check && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2" data-testid={`migration-${kind}-summary`}>
                <Pill tone="good">{fmtNum(check.ok)} ready to move</Pill>
                {check.skipped > 0 && <Pill>{fmtNum(check.skipped)} already moved</Pill>}
                {(check.skippedClosed ?? 0) > 0 && <Pill>{fmtNum(check.skippedClosed ?? 0)} resolved / closed - left out</Pill>}
                {(check.skippedAfterCutoff ?? 0) > 0 && <Pill>{fmtNum(check.skippedAfterCutoff ?? 0)} after the cut-off - left out</Pill>}
                {warnCount > 0 && <Pill tone="warn">{fmtNum(warnCount)} with warnings</Pill>}
                {check.errors.length > 0 && <Pill tone="bad">{fmtNum(check.errors.length)} to fix</Pill>}
              </div>
              {check.ok > 0 && (
                <div className="flex flex-wrap gap-4 rounded-lg border border-line bg-sunken/50 p-3 text-2xs" data-testid={`migration-${kind}-reconcile`}>
                  <Counts title="Will land in (desk)" data={check.byDesk} />
                  <Counts title="With status" data={check.byStatus} />
                </div>
              )}
              {check.errors.length > 0 && (
                <>
                  <Table head={['Row', 'Old no.', 'What to fix']} className="max-h-64 overflow-y-auto rounded-lg border border-line">
                    {check.errors.slice(0, 200).map((e, i) => (
                      <tr key={i} className="border-b border-line last:border-0"><td className="num px-3 py-1.5">{e.line}</td><td className="px-3 py-1.5">{e.legacyRef ?? '—'}</td><td className="px-3 py-1.5 text-bad">{e.error}</td></tr>
                    ))}
                  </Table>
                  <Button size="sm" onClick={errorReport}><Download size={13} /> Download the list to fix</Button>
                </>
              )}
              {warnings.length > 0 && (
                <details>
                  <summary className="cursor-pointer text-2xs font-medium"><AlertTriangle size={12} className="mr-1 inline text-warn" />Warnings: these tickets are moved, but an old value had no match in Samadhan (kept in the ticket&apos;s history note)</summary>
                  <Table head={['Row', 'Old no.', 'Moved, but']} className="mt-2 max-h-64 overflow-y-auto rounded-lg border border-line">
                    {warnings.slice(0, 200).map((w, i) => (
                      <tr key={i} className="border-b border-line last:border-0"><td className="num px-3 py-1.5">{w.line}</td><td className="px-3 py-1.5">{w.legacyRef ?? '—'}</td><td className="px-3 py-1.5">{w.warning}</td></tr>
                    ))}
                  </Table>
                  <Button size="sm" className="mt-2" onClick={warningReport}><Download size={13} /> Download the warnings</Button>
                </details>
              )}
            </div>
          )}
        </Step>
        <Step n={3}>
          <div className="font-semibold">Import</div>
          <Field label="SLA clock">
            <select className={cx('h-9 w-full max-w-md', inputBase)} value={slaFrom} onChange={(e) => setSlaFrom(e.target.value as 'import' | 'logged')}>
              <option value="import">Starts at the import (recommended - a fair start for the new team)</option>
              <option value="logged">From the original logged date (old tickets may show as overdue)</option>
            </select>
          </Field>
          <Button variant="primary" onClick={() => setConfirm(true)} disabled={!!busy || !check || check.ok === 0 || stale} data-testid={`migration-${kind}-import`}>{busy === 'import' ? <Spinner /> : <FileUp size={14} />} Import {check?.ok ? `${fmtNum(check.ok)} ticket(s)` : ''}</Button>
          {done && (
            <div className="space-y-2">
              <Notice tone="good"><CheckCircle2 size={14} className="mr-1 inline" />{done.created.length} ticket(s) created{done.skipped ? `, ${done.skipped} already there` : ''}{done.errors.length ? `, ${done.errors.length} not created` : ''}. They carry the tag &quot;migrated&quot; and their old number. Listed under &quot;Previous imports&quot; below (can be undone).</Notice>
              {done.created.length > 0 && <Button size="sm" onClick={mapping}><Download size={13} /> Old number → Samadhan reference (Excel)</Button>}
            </div>
          )}
        </Step>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Import now?">
        <div className="space-y-3 text-sm">
          <p>Create <b>{fmtNum(check?.ok ?? 0)}</b> {KIND_TITLE[kind]} ticket(s) in Samadhan{cutoff ? <> (cut-off {fmtDateTime(new Date(cutoff).toISOString())})</> : null}. Nobody is emailed.</p>
          {(check?.errors.length ?? 0) > 0 && <p className="text-muted">{check?.errors.length} row(s) with errors are left out - fix them and upload again later (tickets already moved are skipped).</p>}
          <p className="text-muted">A wrong import can be undone under &quot;Previous imports&quot; (its tickets go to the Trash).</p>
          <div className="flex justify-end gap-2">
            <Button onClick={() => setConfirm(false)}>Cancel</Button>
            <Button variant="primary" onClick={run} data-testid={`migration-${kind}-confirm`}><FileUp size={14} /> Import</Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
}

/** Every import is a batch: reconcile (created vs still live) and undo a rehearsal or a wrong file. */
function Batches({ batches, error, reload }: { batches: MigrationBatch[] | null; error: string; reload: () => Promise<void> }) {
  const [undo, setUndo] = useState<MigrationBatch | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const doUndo = async () => {
    if (!undo) return;
    setBusy(true);
    setErr('');
    try { const r = await migrationUndo(undo.batch); setMsg(`${r.trashed} ticket(s) moved to the Trash.`); setUndo(null); await reload(); } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Card title={<span className="inline-flex items-center gap-1.5"><History size={15} className="text-accent" /> Previous imports</span>} sub="The last 20 imports. Undo moves the tickets of that import to the Trash (restorable from there).">
      <div className="space-y-2 text-[13px]" data-testid="migration-batches">
        {(error || err) && <Notice onClose={() => setErr('')}>{err || error}</Notice>}
        {msg && <Notice tone="good" onClose={() => setMsg('')}>{msg}</Notice>}
        {batches === null ? <Spinner /> : batches.length === 0 ? <p className="text-muted">No imports yet.</p> : (
          <Table head={['When', 'Template', 'By', 'Created', 'Still live', '']} className="rounded-lg border border-line">
            {batches.map((b) => (
              <tr key={b.batch} className="border-b border-line last:border-0">
                <td className="whitespace-nowrap px-3 py-1.5">{fmtDateTime(b.at)}</td>
                <td className="px-3 py-1.5">{KIND_TITLE[b.template ?? ''] ?? b.template ?? '—'}</td>
                <td className="px-3 py-1.5">{b.by ?? '—'}</td>
                <td className="num px-3 py-1.5">{fmtNum(b.created)}</td>
                <td className="num px-3 py-1.5">{fmtNum(b.live)}</td>
                <td className="px-3 py-1.5 text-right">{b.live > 0 && <Button size="sm" onClick={() => setUndo(b)} data-testid={`batch-undo-${b.batch}`}><RotateCcw size={13} /> Undo</Button>}</td>
              </tr>
            ))}
          </Table>
        )}
      </div>
      <Modal open={!!undo} onClose={() => setUndo(null)} title="Undo this import?">
        <div className="space-y-3 text-sm">
          <p>The <b>{fmtNum(undo?.live ?? 0)}</b> ticket(s) of the {KIND_TITLE[undo?.template ?? ''] ?? ''} import of {undo ? fmtDateTime(undo.at) : ''} that are still live go to the Trash. Work done on them since the import goes with them (restorable from the Trash).</p>
          <p className="text-muted">Their old numbers are free again, so the file can be imported once more.</p>
          <div className="flex justify-end gap-2">
            <Button onClick={() => setUndo(null)}>Cancel</Button>
            <Button variant="danger" onClick={doUndo} disabled={busy} data-testid="batch-undo-confirm">{busy ? <Spinner /> : <RotateCcw size={14} />} Undo import</Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
}
