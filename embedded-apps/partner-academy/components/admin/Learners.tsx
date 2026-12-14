'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as I from '../icons';
import { Avatar, Banner, Button, Chip, Drawer, Empty, Field, Modal, PageHeader, Progress, Select, SearchBox, StatusChip, Tabs, useUi } from '../ui';
import { addLearner, deleteLearner, editLearner, errText, importLearners, setLearnerStatus, type ImportResult, type ImportRow, type LearnerInput } from '@/lib/api';
import { downloadTemplate, exportWorkbook, parseLearnerFile } from '@/lib/excel';
import { ago, fmtDate, isDone, pct, todayYmd } from '@/lib/format';
import type { Learner } from '@/lib/types';
import { downloadRowCerts, useData } from './data';
import { AssignModal } from './Assignments';

type Tab = 'all' | 'active' | 'pending' | 'inactive';
const STATUS_TONE = { active: 'green', inactive: 'slate', pending: 'amber', rejected: 'red' } as const;

export default function Learners({ arg, nonce }: { arg?: string; nonce?: number }) {
  const d = useData();
  const { toast, confirm } = useUi();
  const { boot, rows, maps } = d;
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState('');
  const [org, setOrg] = useState('');
  const [spoc, setSpoc] = useState('');
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [edit, setEdit] = useState<Learner | 'new' | null>(null);
  const [importing, setImporting] = useState(false);
  const [assignIds, setAssignIds] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (arg === 'pending') setTab('pending');
    else if (arg === 'new' && d.me.canEdit) setEdit('new');
    else if (arg === 'import' && d.me.canEdit) setImporting(true);
    else if (arg?.startsWith('learner:')) { const l = boot.learners.find((x) => x.id === arg.slice(8)); if (l) setEdit(l); }
  }, [arg, nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const stats = useMemo(() => {
    const m = new Map<string, { n: number; done: number; over: number }>();
    for (const r of rows) {
      const s = m.get(r.learnerId) || { n: 0, done: 0, over: 0 };
      s.n += 1; if (isDone(r.status)) s.done += 1; if (r.overdue) s.over += 1;
      m.set(r.learnerId, s);
    }
    return m;
  }, [rows]);

  const counts = { all: boot.learners.length, active: 0, pending: 0, inactive: 0 };
  for (const l of boot.learners) { if (l.status === 'active') counts.active += 1; else if (l.status === 'pending') counts.pending += 1; else counts.inactive += 1; }

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return boot.learners.filter((l) => (tab === 'all' || (tab === 'inactive' ? l.status === 'inactive' || l.status === 'rejected' : l.status === tab))
      && (!org || l.orgId === org) && (!spoc || l.spocId === spoc)
      && (!t || l.name.toLowerCase().includes(t) || l.email.includes(t) || (l.phone || '').includes(t) || maps.orgName(l.orgId).toLowerCase().includes(t)));
  }, [boot.learners, tab, q, org, spoc, maps]);
  const allSel = list.length > 0 && list.every((l) => sel.has(l.id));
  const toggleAll = () => setSel(allSel ? new Set() : new Set(list.map((l) => l.id)));
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const bulk = async (status: 'active' | 'inactive' | 'rejected', ids = [...sel]) => {
    const label = status === 'active' ? 'Activate' : status === 'inactive' ? 'Deactivate' : 'Reject';
    if (!(await confirm({ title: `${label} ${ids.length} learner${ids.length === 1 ? '' : 's'}?`, body: status === 'active' ? 'They can sign in and are enrolled in the annual mandatory courses. Approved registrations get a welcome email.' : status === 'inactive' ? 'They can no longer sign in and get no reminders. Their progress and certificates are kept.' : 'Their registration is refused. They cannot sign in.', ok: label, danger: status !== 'active' }))) return;
    setBusy(true);
    try { const r = await setLearnerStatus(ids, status); toast(`${r.updated} learner${r.updated === 1 ? '' : 's'} updated`); setSel(new Set()); await d.reload(); } catch (e) { toast(errText(e), 'error'); } finally { setBusy(false); }
  };

  const doExport = () => exportWorkbook(`Partner_Academy_Learners_${todayYmd()}.xlsx`, [{
    name: 'Learners', rows: list.map((l) => {
      const st = stats.get(l.id);
      const sp = maps.spoc.get(l.spocId || '');
      return { 'Email ID': l.email, 'Full Name': l.name, 'Organisation Name': maps.orgName(l.orgId), 'Type of Partner': maps.ptypeOfOrg(l.orgId), 'Mobile Number': l.phone, 'Emami Contact Name': sp?.name || '', 'Emami Contact Department': maps.deptOfSpoc(l.spocId), 'Emami Contact Email': sp?.email || '', 'Emami Contact Phone': sp?.phone || '', Status: l.status, 'Added On': l.joinDate, Source: l.source, 'Courses Assigned': st?.n || 0, 'Courses Completed': st?.done || 0, 'Last Sign-in': l.lastLogin ? l.lastLogin.slice(0, 10) : '', 'Sign-ins': l.logins };
    }),
  }]);

  return (
    <>
      <PageHeader title="Learners" sub="Partner staff who can sign in to the Academy with their official email ID."
        right={<>
          <Button onClick={() => void downloadTemplate(boot.master)}><I.FileSheet size={15} /> Template</Button>
          <Button onClick={() => void doExport()}><I.Download size={15} /> Export</Button>
          {d.me.canEdit && <Button onClick={() => setImporting(true)}><I.Upload size={15} /> Import</Button>}
          {d.me.canEdit && <Button variant="primary" onClick={() => setEdit('new')}><I.UserPlus size={15} /> Add learner</Button>}
        </>} />

      {counts.pending > 0 && tab !== 'pending' && (
        <div className="mb-4"><Banner tone="warn" action={<Button size="sm" variant="accent" onClick={() => setTab('pending')}>Review</Button>}><b>{counts.pending} self-registration{counts.pending === 1 ? '' : 's'}</b> waiting for approval.</Banner></div>
      )}

      <div className="glass rounded-2xl">
        <div className="flex flex-wrap items-center gap-2 border-b border-sap-line/70 p-3">
          <Tabs value={tab} onChange={(t) => { setTab(t); setSel(new Set()); }} tabs={[{ id: 'all', label: 'All', count: counts.all }, { id: 'active', label: 'Active', count: counts.active }, { id: 'pending', label: 'Pending approval', count: counts.pending }, { id: 'inactive', label: 'Inactive', count: counts.inactive }]} />
          <div className="flex-1" />
          <SearchBox value={q} onChange={setQ} placeholder="Search name, email, mobile" className="w-full sm:w-64" />
          <Select value={org} onChange={setOrg} options={boot.master.org.map((o) => ({ value: o.id, label: o.name }))} placeholder="All organisations" className="w-full sm:w-48" />
          <Select value={spoc} onChange={setSpoc} options={boot.master.spoc.map((s) => ({ value: s.id, label: s.name }))} placeholder="All Emami contacts" className="w-full sm:w-44" />
        </div>

        {sel.size > 0 && d.me.canEdit && (
          <div className="flex flex-wrap items-center gap-2 border-b border-sap-line/70 bg-plum-soft/60 px-4 py-2 text-[12.5px] font-bold text-plum">
            {sel.size} selected
            <div className="flex-1" />
            <Button size="sm" variant="primary" onClick={() => setAssignIds([...sel])}><I.ClipboardList size={13} /> Assign course</Button>
            <Button size="sm" variant="success" busy={busy} onClick={() => void bulk('active')}><I.CheckCircle size={13} /> {tab === 'pending' ? 'Approve' : 'Activate'}</Button>
            {tab === 'pending' ? <Button size="sm" variant="danger" busy={busy} onClick={() => void bulk('rejected')}>Reject</Button> : <Button size="sm" variant="danger" busy={busy} onClick={() => void bulk('inactive')}>Deactivate</Button>}
            <Button size="sm" variant="ghost" onClick={() => setSel(new Set())}>Clear</Button>
          </div>
        )}

        {list.length === 0 ? (
          <Empty icon={<I.Users size={24} />} title={boot.learners.length ? 'No learner matches' : 'No learners yet'} sub={boot.learners.length ? 'Change the filters or the search.' : 'Add learners one by one, import them from the Excel template, or let partners request access from the sign-in page.'}
            action={!boot.learners.length && d.me.canEdit ? <Button variant="primary" onClick={() => setImporting(true)}><I.Upload size={15} /> Import from Excel</Button> : undefined} />
        ) : (
          <div className="scroll-thin max-h-[calc(100vh-330px)] overflow-auto">
            <table className="tbl">
              <thead><tr>
                {d.me.canEdit && <th className="w-8"><input type="checkbox" aria-label="Select all" checked={allSel} onChange={toggleAll} className="accent-white" /></th>}
                <th>Learner</th><th>Organisation</th><th>Emami contact</th><th>Mobile</th><th>Courses</th><th>Status</th><th>Last sign-in</th><th className="text-right">Actions</th>
              </tr></thead>
              <tbody>
                {list.map((l) => {
                  const st = stats.get(l.id);
                  return (
                    <tr key={l.id} className={sel.has(l.id) ? 'bg-plum-soft/50' : ''}>
                      {d.me.canEdit && <td><input type="checkbox" aria-label={`Select ${l.name}`} checked={sel.has(l.id)} onChange={() => toggle(l.id)} className="accent-[#4338CA]" /></td>}
                      <td>
                        <button type="button" onClick={() => setEdit(l)} className="flex items-center gap-2.5 text-left">
                          <Avatar name={l.name} size={32} />
                          <span className="min-w-0"><span className="block font-bold text-sap-ink hover:text-plum">{l.name}</span><span className="block text-[11.5px] text-sap-muted">{l.email}</span></span>
                        </button>
                      </td>
                      <td><span className="block font-semibold">{maps.orgName(l.orgId)}</span><span className="text-[11px] text-sap-muted">{maps.ptypeOfOrg(l.orgId)}</span></td>
                      <td><span className="block">{maps.spocName(l.spocId)}</span><span className="text-[11px] text-sap-muted">{maps.deptOfSpoc(l.spocId)}</span></td>
                      <td className="tabular-nums">{l.phone || '—'}</td>
                      <td>
                        {st ? <div className="w-28"><div className="mb-1 flex justify-between text-[11px] font-semibold"><span>{st.done}/{st.n}</span>{st.over > 0 && <span className="text-orange">{st.over} overdue</span>}</div><Progress value={pct(st.done, st.n)} thin tone={st.over ? 'orange' : 'green'} /></div> : <span className="text-sap-muted">None</span>}
                      </td>
                      <td><Chip tone={STATUS_TONE[l.status]}>{l.status === 'pending' ? 'Pending' : l.status}</Chip>{l.source === 'self' && <span className="ml-1 text-[10.5px] text-sap-muted">self</span>}</td>
                      <td className="text-[12px] text-sap-muted">{l.lastLogin ? ago(l.lastLogin) : 'Never'}</td>
                      <td>
                        <div className="flex justify-end gap-1">
                          {l.status === 'pending' && d.me.canEdit ? (
                            <>
                              <Button size="sm" variant="success" onClick={() => void bulk('active', [l.id])}>Approve</Button>
                              <Button size="sm" variant="danger" onClick={() => void bulk('rejected', [l.id])}>Reject</Button>
                            </>
                          ) : (
                            <>
                              {d.me.canEdit && <Button size="sm" variant="ghost" title="Assign a course" onClick={() => setAssignIds([l.id])}><I.ClipboardList size={14} /></Button>}
                              {d.me.canEdit && <Button size="sm" variant="ghost" title="See the portal as this learner" onClick={() => d.viewAs(l)}><I.Eye size={14} /></Button>}
                              <Button size="sm" variant="ghost" title="Details" onClick={() => setEdit(l)}><I.Pencil size={14} /></Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="border-t border-sap-line/70 px-4 py-2 text-[11.5px] text-sap-muted">{list.length} of {boot.learners.length} learners</div>
      </div>

      {edit && <LearnerDrawer learner={edit === 'new' ? null : edit} onClose={() => setEdit(null)} onAssign={(id) => setAssignIds([id])}
        onDelete={async (l) => {
          if (!(await confirm({ title: `Delete ${l.name}?`, body: 'This removes the learner with all their assignments, progress and certificates. To keep the history, deactivate instead.', ok: 'Delete permanently', danger: true }))) return;
          try { await deleteLearner(l.id); toast('Learner deleted'); setEdit(null); await d.reload(); } catch (e) { toast(errText(e), 'error'); }
        }} />}
      {importing && <ImportModal onClose={() => setImporting(false)} />}
      {assignIds && <AssignModal learnerIds={assignIds} onClose={() => setAssignIds(null)} onDone={() => { setAssignIds(null); setSel(new Set()); }} />}
    </>
  );
}

function LearnerDrawer({ learner, onClose, onAssign, onDelete }: { learner: Learner | null; onClose: () => void; onAssign: (id: string) => void; onDelete: (l: Learner) => void }) {
  const d = useData();
  const { toast } = useUi();
  const { boot, maps } = d;
  const [f, setF] = useState<LearnerInput>(() => learner
    ? { name: learner.name, email: learner.email, phone: learner.phone, orgId: learner.orgId || '', spocId: learner.spocId || '', status: learner.status === 'rejected' ? 'inactive' : learner.status, joinDate: learner.joinDate, note: learner.note }
    : { name: '', email: '', phone: '', orgId: '', spocId: '', status: 'active', note: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const org = maps.org.get(f.orgId);
  const sp = maps.spoc.get(f.spocId);
  const ro = !d.me.canEdit;
  const mine = learner ? d.rows.filter((r) => r.learnerId === learner.id) : [];
  const save = async () => {
    setErr(''); setBusy(true);
    try {
      if (learner) await editLearner(learner.id, f); else await addLearner(f);
      toast(learner ? 'Learner saved' : 'Learner added');
      await d.reload();
      onClose();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Drawer onClose={onClose} title={learner ? learner.name : 'Add learner'} sub={learner ? <span>{learner.email} · added {fmtDate(learner.joinDate)} · {learner.logins} sign-in{learner.logins === 1 ? '' : 's'}</span> : 'The learner signs in with this email ID and a one-time code.'}
      footer={<>
        {learner && d.me.canEdit && <Button variant="danger" className="mr-auto" onClick={() => onDelete(learner)}><I.Trash size={14} /> Delete</Button>}
        <Button onClick={onClose}>Cancel</Button>
        {!ro && <Button variant="primary" busy={busy} onClick={() => void save()}>{learner ? 'Save changes' : 'Add learner'}</Button>}
      </>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" required className="sm:col-span-2"><input className="field" value={f.name} disabled={ro} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Organisation" required hint={org ? `${maps.ptypeOfOrg(org.id) || 'Partner'} · domains ${org.domains.map((x) => '@' + x).join(', ')}` : undefined}>
          <Select value={f.orgId} disabled={ro} onChange={(v) => setF({ ...f, orgId: v })} options={boot.master.org.filter((o) => o.active || o.id === f.orgId).map((o) => ({ value: o.id, label: o.name }))} placeholder="Choose" />
        </Field>
        <Field label="Official email ID" required><input type="email" className="field" value={f.email} disabled={ro} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Mobile number" hint="Optional, 10 digits"><input className="field" inputMode="numeric" value={f.phone} disabled={ro} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Emami contact (SPOC)" hint={sp ? `${maps.deptOfSpoc(sp.id)}${sp.email ? ` · ${sp.email}` : ''}${sp.phone ? ` · ${sp.phone}` : ''}` : 'Copied on overdue reminders'}>
          <Select value={f.spocId} disabled={ro} onChange={(v) => setF({ ...f, spocId: v })} options={boot.master.spoc.filter((s) => s.active || s.id === f.spocId).map((s) => ({ value: s.id, label: s.name }))} placeholder="None" />
        </Field>
        <Field label="Account status">
          <Select value={f.status} disabled={ro} onChange={(v) => setF({ ...f, status: v })} options={[{ value: 'active', label: 'Active: can sign in' }, { value: 'inactive', label: 'Inactive: cannot sign in' }, ...(learner?.status === 'pending' ? [{ value: 'pending', label: 'Pending approval' }] : [])]} />
        </Field>
        <Field label="Added on" hint="New-joiner due dates in the annual cycle count from this date"><input type="date" className="field" value={f.joinDate || ''} disabled={ro} onChange={(e) => setF({ ...f, joinDate: e.target.value })} /></Field>
        <Field label="Note" className="sm:col-span-2"><input className="field" value={f.note || ''} disabled={ro} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Optional, for admins only" /></Field>
      </div>
      {err && <div className="mt-4"><Banner tone="error">{err}</Banner></div>}

      {learner && (
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="font-display text-[14px] font-extrabold">Courses</h4>
            {d.me.canEdit && learner.status === 'active' && <Button size="sm" onClick={() => onAssign(learner.id)}><I.Plus size={13} /> Assign course</Button>}
          </div>
          {mine.length ? (
            <ul className="space-y-2">
              {mine.map((r) => (
                <li key={r.courseId} className="rounded-xl border border-sap-line p-3">
                  <div className="flex items-center gap-2"><p className="min-w-0 flex-1 truncate text-[13px] font-bold">{maps.course.get(r.courseId)?.title}</p><StatusChip status={r.status} />{r.overdue && <Chip tone="red">Overdue</Chip>}</div>
                  <div className="mt-2 flex items-center gap-3"><Progress value={r.pct} thin tone={isDone(r.status) ? 'green' : 'plum'} /><span className="shrink-0 text-[11.5px] text-sap-muted">{r.done}/{r.total} · due {fmtDate(r.due)}</span></div>
                  {r.certId && (
                    <div className="mt-1.5 flex items-center gap-2 text-[11.5px] font-semibold text-emerald-700">
                      <span className="flex-1"><I.Award size={12} className="mr-1 inline" />Certificate {r.certId}</span>
                      <Button size="sm" variant="ghost" className="text-emerald-700" onClick={() => void downloadRowCerts(d, [r]).catch((e) => toast(errText(e), 'error'))}><I.Download size={13} /> Download</Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : <p className="rounded-xl bg-sap-head px-4 py-3 text-[12.5px] text-sap-muted">No course assigned.</p>}
        </div>
      )}
    </Drawer>
  );
}

function ImportModal({ onClose }: { onClose: () => void }) {
  const d = useData();
  const { toast } = useUi();
  const file = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [check, setCheck] = useState<ImportResult[] | null>(null);
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const pick = async (f: File) => {
    setErr(''); setBusy(true); setName(f.name);
    try {
      const parsed = await parseLearnerFile(f);
      if (!parsed.length) throw new Error('No learner rows found. Use the template: one learner per row in the Learners sheet.');
      setRows(parsed);
      setCheck((await importLearners(parsed, true)).results);
    } catch (e) { setErr(errText(e)); setRows(null); setCheck(null); } finally { setBusy(false); }
  };
  const run = async () => {
    if (!rows) return;
    setBusy(true);
    try {
      const r = await importLearners(rows, false);
      toast(`${r.added || 0} added, ${r.updated || 0} updated${r.results.some((x) => x.error) ? `, ${r.results.filter((x) => x.error).length} skipped` : ''}`);
      await d.reload();
      onClose();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  const n = (a: string) => check?.filter((r) => r.action === a).length || 0;
  return (
    <Modal title="Import learners from Excel" sub="Rows are checked first; nothing is saved until you confirm." onClose={onClose} width="max-w-3xl"
      footer={<>
        <Button className="mr-auto" onClick={() => void downloadTemplate(d.boot.master)}><I.FileSheet size={15} /> Download template</Button>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" busy={busy && !!check} disabled={!check || n('add') + n('update') === 0} onClick={() => void run()}>Import {n('add') + n('update')} learner{n('add') + n('update') === 1 ? '' : 's'}</Button>
      </>}>
      <input ref={file} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void pick(f); e.target.value = ''; }} />
      <button type="button" onClick={() => file.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) void pick(f); }}
        className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-plum/30 bg-plum-soft/40 px-6 py-8 text-center transition hover:border-plum hover:bg-plum-soft">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-plum shadow-sm"><I.FileSheet size={22} /></span>
        <span className="text-[14px] font-bold">{name || 'Choose or drop the filled template'}</span>
        <span className="text-[12px] text-sap-muted">Columns: Full Name · Organisation Name · Email ID · Mobile Number · Emami Contact Name</span>
      </button>
      {busy && !check && <p className="mt-4 text-center text-[13px] text-sap-muted">Reading and checking…</p>}
      {err && <div className="mt-4"><Banner tone="error">{err}</Banner></div>}
      {check && (
        <div className="mt-5">
          <div className="mb-3 flex flex-wrap gap-2">
            <Chip tone="green">{n('add')} new</Chip><Chip tone="sky">{n('update')} update</Chip><Chip tone="red">{n('error')} with errors (skipped)</Chip>
          </div>
          <div className="scroll-thin max-h-80 overflow-auto rounded-xl ring-1 ring-sap-line">
            <table className="tbl">
              <thead><tr><th>Row</th><th>Name</th><th>Email ID</th><th>Result</th></tr></thead>
              <tbody>
                {check.map((r) => (
                  <tr key={r.row} className={r.error ? 'bg-rose-50/60' : ''}>
                    <td className="tabular-nums text-sap-muted">{r.row}</td><td className="font-semibold">{r.name || '—'}</td><td>{r.email || '—'}</td>
                    <td>{r.error ? <span className="text-[12px] font-semibold text-rose-700">{r.error}</span> : <Chip tone={r.action === 'add' ? 'green' : 'sky'}>{r.action === 'add' ? 'New' : 'Update'}</Chip>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  );
}
