'use client';
import { useEffect, useMemo, useState } from 'react';
import * as I from '../icons';
import { Avatar, Banner, Button, Chip, Drawer, Empty, Field, Modal, ModuleChip, PageHeader, Progress, SearchBox, Select, StatusChip, Tabs, useLoad, useUi } from '../ui';
import { assignCourse, assignmentDetail, changeDue, errText, removeAssignments, resetProgress, sendReminders } from '@/lib/api';
import { exportWorkbook } from '@/lib/excel';
import { addDaysYmd, ago, fmtDate, fmtDateTime, fmtDuration, isDone, todayYmd } from '@/lib/format';
import type { AssignmentRow, ModuleStatus } from '@/lib/types';
import { downloadRowCerts, exportRow, useData } from './data';

type Tab = 'all' | 'not_started' | 'progress' | 'done' | 'overdue';
const key = (r: { learnerId: string; courseId: string }) => `${r.learnerId}__${r.courseId}`;

export default function Assignments({ arg, nonce }: { arg?: string; nonce?: number }) {
  const d = useData();
  const { toast, confirm } = useUi();
  const { rows, maps, boot } = d;
  const [tab, setTab] = useState<Tab>('all');
  const [course, setCourse] = useState('');
  const [org, setOrg] = useState('');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [assigning, setAssigning] = useState(false);
  const [dueFor, setDueFor] = useState<AssignmentRow[] | null>(null);
  const [detail, setDetail] = useState<AssignmentRow | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (arg === 'overdue' || arg === 'progress') setTab(arg);
    else if (arg === 'assign') { if (d.me.canEdit) setAssigning(true); }
    else if (arg && maps.course.has(arg)) setCourse(arg);
  }, [arg, nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const inTab = (r: AssignmentRow, t: Tab) => t === 'all' || (t === 'done' ? isDone(r.status) : t === 'overdue' ? r.overdue : t === 'progress' ? !isDone(r.status) && r.status !== 'not_started' : r.status === 'not_started');
  const base = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter((r) => (!course || r.courseId === course) && (!org || r.orgId === org) && (!t || r.name.toLowerCase().includes(t) || r.email.includes(t)));
  }, [rows, course, org, q]);
  const list = useMemo(() => base.filter((r) => inTab(r, tab)).sort((a, b) => Number(b.overdue) - Number(a.overdue) || String(a.due || '9999').localeCompare(String(b.due || '9999')) || a.name.localeCompare(b.name)), [base, tab]);
  const count = (t: Tab) => base.filter((r) => inTab(r, t)).length;
  const chosen = list.filter((r) => sel.has(key(r)));
  const allSel = list.length > 0 && list.every((r) => sel.has(key(r)));
  const overdue = rows.filter((r) => r.overdue && r.learnerStatus === 'active');

  const remind = async (items: AssignmentRow[]) => {
    const live = items.filter((r) => !isDone(r.status) && r.learnerStatus === 'active');
    if (!live.length) { toast('Nothing to remind: completed courses and inactive learners are skipped.', 'info'); return; }
    if (!(await confirm({ title: `Send ${live.length} reminder${live.length === 1 ? '' : 's'}?`, body: 'Overdue reminders copy the Emami contact when that setting is on.', ok: 'Send' }))) return;
    setBusy(true);
    try {
      const r = await sendReminders(live.map((x) => ({ learnerId: x.learnerId, courseId: x.courseId })));
      toast(`${r.sent} sent${r.skipped ? `, ${r.skipped} logged (email not connected)` : ''}${r.failed ? `, ${r.failed} failed` : ''}`, r.failed ? 'error' : 'ok');
      await d.reload();
    } catch (e) { toast(errText(e), 'error'); } finally { setBusy(false); }
  };
  const [certBusy, setCertBusy] = useState(false);
  const certs = async (items: AssignmentRow[]) => {
    const withCert = items.filter((r) => r.certId);
    if (!withCert.length) { toast('None of these has a certificate yet.', 'info'); return; }
    if (withCert.length > 300) { toast('Choose 300 certificates or fewer at a time.', 'error'); return; }
    setCertBusy(true);
    try {
      const one = withCert.length === 1 ? null : maps.course.get(course)?.title;
      const n = await downloadRowCerts(d, withCert, `Partner_Academy_Certificates${one ? `_${one}` : ''}_${todayYmd()}`);
      if (n > 1) toast(`${n} certificates downloaded in one PDF`);
    } catch (e) { toast(errText(e), 'error'); } finally { setCertBusy(false); }
  };
  const listCerts = list.filter((r) => r.certId).length;
  const remove = async (items: AssignmentRow[]) => {
    if (!(await confirm({ title: `Remove ${items.length} assignment${items.length === 1 ? '' : 's'}?`, body: 'The course disappears from the learner\'s list. Module progress and certificates are kept, so re-assigning later picks up where they were.', ok: 'Remove', danger: true }))) return;
    try { const r = await removeAssignments(items.map((x) => ({ learnerId: x.learnerId, courseId: x.courseId }))); toast(`${r.removed} removed`); setSel(new Set()); await d.reload(); } catch (e) { toast(errText(e), 'error'); }
  };

  return (
    <>
      <PageHeader title="Assignments" sub="Who must complete which course, by when. A due date never locks a course: overdue courses stay open."
        right={<>
          {listCerts > 0 && <Button busy={certBusy} onClick={() => void certs(list)} title="Every certificate in the list below, as one PDF"><I.Award size={15} /> Certificates ({listCerts})</Button>}
          <Button onClick={() => void exportWorkbook(`Partner_Academy_Assignments_${todayYmd()}.xlsx`, [{ name: 'Assignments', rows: list.map((r) => exportRow(r, d)) }])}><I.Download size={15} /> Export</Button>
          {d.me.canEdit && overdue.length > 0 && <Button variant="accent" busy={busy} onClick={() => void remind(overdue)}><I.Bell size={15} /> Remind all overdue ({overdue.length})</Button>}
          {d.me.canEdit && <Button variant="primary" onClick={() => setAssigning(true)}><I.Plus size={15} /> Assign course</Button>}
        </>} />

      <div className="glass rounded-2xl">
        <div className="flex flex-wrap items-center gap-2 border-b border-sap-line/70 p-3">
          <Tabs value={tab} onChange={(t) => { setTab(t); setSel(new Set()); }} tabs={[
            { id: 'all', label: 'All', count: count('all') }, { id: 'not_started', label: 'Not started', count: count('not_started') }, { id: 'progress', label: 'In progress', count: count('progress') },
            { id: 'done', label: 'Completed', count: count('done') }, { id: 'overdue', label: 'Overdue', count: count('overdue') },
          ]} />
          <div className="flex-1" />
          <SearchBox value={q} onChange={setQ} placeholder="Search learner" className="w-full sm:w-56" />
          <Select value={course} onChange={setCourse} options={boot.courses.map((c) => ({ value: c.id, label: c.title }))} placeholder="All courses" className="w-full sm:w-52" />
          <Select value={org} onChange={setOrg} options={boot.master.org.map((o) => ({ value: o.id, label: o.name }))} placeholder="All organisations" className="w-full sm:w-48" />
        </div>
        {chosen.length > 0 && d.me.canEdit && (
          <div className="flex flex-wrap items-center gap-2 border-b border-sap-line/70 bg-plum-soft/60 px-4 py-2 text-[12.5px] font-bold text-plum">
            {chosen.length} selected
            <div className="flex-1" />
            <Button size="sm" variant="accent" busy={busy} onClick={() => void remind(chosen)}><I.Bell size={13} /> Send reminder</Button>
            {chosen.some((r) => r.certId) && <Button size="sm" variant="success" busy={certBusy} onClick={() => void certs(chosen)}><I.Award size={13} /> Certificates ({chosen.filter((r) => r.certId).length})</Button>}
            <Button size="sm" onClick={() => setDueFor(chosen)}><I.Calendar size={13} /> Change due date</Button>
            <Button size="sm" variant="danger" onClick={() => void remove(chosen)}>Remove</Button>
            <Button size="sm" variant="ghost" onClick={() => setSel(new Set())}>Clear</Button>
          </div>
        )}
        {list.length === 0 ? (
          <Empty icon={<I.ClipboardList size={24} />} title={rows.length ? 'No assignment matches' : 'Nothing assigned yet'} sub={rows.length ? 'Change the filters.' : 'Assign a course to learners with a due date. They get an email and see it on My Learning.'}
            action={!rows.length && d.me.canEdit ? <Button variant="primary" onClick={() => setAssigning(true)}>Assign a course</Button> : undefined} />
        ) : (
          <div className="scroll-thin max-h-[calc(100vh-330px)] overflow-auto">
            <table className="tbl">
              <thead><tr>
                {d.me.canEdit && <th className="w-8"><input type="checkbox" aria-label="Select all" checked={allSel} onChange={() => setSel(allSel ? new Set() : new Set(list.map(key)))} className="accent-white" /></th>}
                <th>Learner</th><th>Course</th><th>Due</th><th>Progress</th><th>Score</th><th>Status</th><th>Reminders</th><th>Last activity</th><th className="text-right">Actions</th>
              </tr></thead>
              <tbody>
                {list.map((r) => (
                  <tr key={key(r)} className={sel.has(key(r)) ? 'bg-plum-soft/50' : ''}>
                    {d.me.canEdit && <td><input type="checkbox" aria-label="Select" checked={sel.has(key(r))} onChange={() => setSel((s) => { const n = new Set(s); if (n.has(key(r))) n.delete(key(r)); else n.add(key(r)); return n; })} className="accent-[#4338CA]" /></td>}
                    <td><div className="flex items-center gap-2.5"><Avatar name={r.name} size={30} /><div className="min-w-0"><p className="truncate font-bold">{r.name}</p><p className="truncate text-[11px] text-sap-muted">{maps.orgName(r.orgId)}{r.learnerStatus !== 'active' ? ` · ${r.learnerStatus}` : ''}</p></div></div></td>
                    <td><p className="max-w-[220px] truncate font-semibold">{maps.course.get(r.courseId)?.title}</p>{r.cycle && <p className="text-[10.5px] font-bold text-plum">{r.cycle}</p>}</td>
                    <td className="whitespace-nowrap"><p>{fmtDate(r.due)}</p>{r.overdue ? <p className="text-[11px] font-bold text-rose-600">{-(r.daysLeft || 0)} days late</p> : r.daysLeft !== null && !isDone(r.status) ? <p className={`text-[11px] ${r.daysLeft <= 3 ? 'font-bold text-amber-600' : 'text-sap-muted'}`}>{r.daysLeft} days left</p> : null}</td>
                    <td><div className="w-28"><div className="mb-1 text-[11px] font-semibold">{r.done}/{r.total} modules</div><Progress value={r.pct} thin tone={isDone(r.status) ? 'green' : r.overdue ? 'orange' : 'plum'} /></div></td>
                    <td className="tabular-nums">{r.score !== null ? `${Math.round(Number(r.score))}%` : '—'}</td>
                    <td>{r.overdue ? <Chip tone="red">Overdue</Chip> : <StatusChip status={r.status} />}</td>
                    <td className="text-[11.5px] text-sap-muted">{r.rem?.count ? <span title={`Last: ${r.rem.lastKind || ''}`}><I.Bell size={11} className="mr-1 inline" />{r.rem.count}× · {fmtDate(r.rem.last)}</span> : '—'}</td>
                    <td className="text-[11.5px] text-sap-muted">{r.lastAccess ? ago(r.lastAccess) : 'Not opened'}</td>
                    <td><div className="flex justify-end gap-1">
                      {d.me.canEdit && !isDone(r.status) && <Button size="sm" variant="ghost" title="Send reminder" onClick={() => void remind([r])}><I.Bell size={14} /></Button>}
                      {r.certId && <Button size="sm" variant="ghost" title="Download certificate" aria-label={`Download certificate of ${r.name}`} className="text-emerald-700" onClick={() => void certs([r])}><I.Award size={14} /></Button>}
                      <Button size="sm" variant="ghost" title="Details" onClick={() => setDetail(r)}><I.ChevronRight size={15} /></Button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="border-t border-sap-line/70 px-4 py-2 text-[11.5px] text-sap-muted">{list.length} of {rows.length} assignments</div>
      </div>

      {assigning && <AssignModal onClose={() => setAssigning(false)} onDone={() => setAssigning(false)} />}
      {dueFor && <DueModal items={dueFor} onClose={() => setDueFor(null)} onDone={() => { setDueFor(null); setSel(new Set()); }} />}
      {detail && <DetailDrawer row={detail} onClose={() => setDetail(null)} onChangeDue={() => setDueFor([detail])} onRemind={() => void remind([detail])} />}
    </>
  );
}

/** Assign a course: to chosen learners (learnerIds) or pick them here. */
export function AssignModal({ learnerIds, courseId, onClose, onDone }: { learnerIds?: string[]; courseId?: string; onClose: () => void; onDone: () => void }) {
  const d = useData();
  const { toast } = useUi();
  const { boot, maps } = d;
  const [cid, setCid] = useState(courseId || '');
  const [due, setDue] = useState(addDaysYmd(todayYmd(), boot.config.defaultDueDays || 30));
  const [noDue, setNoDue] = useState(false);
  const [who, setWho] = useState<'all' | 'pick'>(learnerIds ? 'pick' : 'pick');
  const [picked, setPicked] = useState<Set<string>>(new Set(learnerIds || []));
  const [org, setOrg] = useState('');
  const [q, setQ] = useState('');
  const [updateDue, setUpdateDue] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const active = boot.learners.filter((l) => l.status === 'active');
  const already = new Set(d.rows.filter((r) => r.courseId === cid).map((r) => r.learnerId));
  const shown = active.filter((l) => (!org || l.orgId === org) && (!q || l.name.toLowerCase().includes(q.toLowerCase()) || l.email.includes(q.toLowerCase())));
  const count = who === 'all' ? active.length : picked.size;
  const save = async () => {
    setErr(''); setBusy(true);
    try {
      const r = await assignCourse({ courseId: cid, due: noDue ? null : due, allActive: who === 'all', learnerIds: who === 'pick' ? [...picked] : undefined, updateDue });
      toast(`${r.added} new assignment${r.added === 1 ? '' : 's'}${r.total - r.added ? ` · ${r.total - r.added} already had it${updateDue ? ' (due date updated)' : ''}` : ''}`);
      await d.reload();
      onDone();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title="Assign a course" sub="Learners get an email and see the course on My Learning." onClose={onClose} width="max-w-2xl"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" busy={busy} disabled={!cid || !count} onClick={() => void save()}>Assign to {count} learner{count === 1 ? '' : 's'}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Course" required className="sm:col-span-2">
          <Select value={cid} onChange={setCid} options={boot.courses.filter((c) => c.modules.length).map((c) => ({ value: c.id, label: `${c.title} (${c.modules.length} module${c.modules.length === 1 ? '' : 's'})` }))} placeholder="Choose a course" />
        </Field>
        <Field label="Due date" hint={noDue ? 'No due date: no reminders are sent' : `Default is ${boot.config.defaultDueDays} days from today`}>
          <input type="date" className="field" value={due} min={todayYmd()} disabled={noDue} onChange={(e) => setDue(e.target.value)} />
        </Field>
        <div className="flex flex-col justify-end gap-2 pb-1 text-[13px]">
          <label className="flex items-center gap-2"><input type="checkbox" checked={noDue} onChange={(e) => setNoDue(e.target.checked)} className="accent-[#4338CA]" /> No due date</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={updateDue} onChange={(e) => setUpdateDue(e.target.checked)} className="accent-[#4338CA]" /> Also update the due date where already assigned</label>
        </div>
      </div>
      {!learnerIds && (
        <div className="mt-5">
          <div className="grid gap-2 sm:grid-cols-2">
            {([['all', 'Every active learner', `${active.length} learners now; new learners are not added automatically (use the annual cycle for that)`], ['pick', 'Selected learners', 'Choose by organisation or by name']] as const).map(([id, t, s]) => (
              <button key={id} type="button" onClick={() => setWho(id)} className={`rounded-xl border-2 p-3 text-left transition ${who === id ? 'border-plum bg-plum-soft/60' : 'border-sap-line hover:border-plum/40'}`}>
                <p className="text-[13.5px] font-bold">{t}</p><p className="mt-0.5 text-[12px] text-sap-muted">{s}</p>
              </button>
            ))}
          </div>
        </div>
      )}
      {who === 'pick' && (
        <div className="mt-4 rounded-2xl ring-1 ring-sap-line">
          <div className="flex flex-wrap gap-2 border-b border-sap-line p-2.5">
            <SearchBox value={q} onChange={setQ} className="w-full sm:w-52" />
            <Select value={org} onChange={setOrg} options={boot.master.org.map((o) => ({ value: o.id, label: o.name }))} placeholder="All organisations" className="w-full sm:w-48" />
            <div className="flex-1" />
            <Button size="sm" onClick={() => setPicked(new Set([...picked, ...shown.map((l) => l.id)]))}>Select shown ({shown.length})</Button>
            {picked.size > 0 && <Button size="sm" variant="ghost" onClick={() => setPicked(new Set())}>Clear</Button>}
          </div>
          <ul className="scroll-thin max-h-64 divide-y divide-sap-line/60 overflow-y-auto">
            {shown.map((l) => (
              <li key={l.id}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-sap-head">
                  <input type="checkbox" checked={picked.has(l.id)} onChange={() => setPicked((s) => { const n = new Set(s); if (n.has(l.id)) n.delete(l.id); else n.add(l.id); return n; })} className="accent-[#4338CA]" />
                  <Avatar name={l.name} size={26} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold">{l.name}</span><span className="block truncate text-[11px] text-sap-muted">{maps.orgName(l.orgId)} · {l.email}</span></span>
                  {cid && already.has(l.id) && <Chip tone="indigo">assigned</Chip>}
                </label>
              </li>
            ))}
            {!shown.length && <li className="px-3 py-6 text-center text-[12.5px] text-sap-muted">No active learner matches.</li>}
          </ul>
        </div>
      )}
      {err && <div className="mt-4"><Banner tone="error">{err}</Banner></div>}
    </Modal>
  );
}

function DueModal({ items, onClose, onDone }: { items: AssignmentRow[]; onClose: () => void; onDone: () => void }) {
  const d = useData();
  const { toast } = useUi();
  const [due, setDue] = useState(items[0]?.due || addDaysYmd(todayYmd(), 14));
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={`Change due date (${items.length})`} sub="Changing the due date restarts the reminder cycle." onClose={onClose} width="max-w-md"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" busy={busy} onClick={async () => {
        setBusy(true);
        try { const r = await changeDue(items.map((x) => ({ learnerId: x.learnerId, courseId: x.courseId })), due || null); toast(`${r.updated} updated`); await d.reload(); onDone(); } catch (e) { toast(errText(e), 'error'); } finally { setBusy(false); }
      }}>Save</Button></>}>
      <Field label="New due date" hint="Leave empty for no due date"><input type="date" className="field" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
    </Modal>
  );
}

function DetailDrawer({ row, onClose, onChangeDue, onRemind }: { row: AssignmentRow; onClose: () => void; onChangeDue: () => void; onRemind: () => void }) {
  const d = useData();
  const { toast, confirm } = useUi();
  const c = d.maps.course.get(row.courseId);
  const det = useLoad(() => assignmentDetail(row.learnerId, row.courseId), [row.learnerId, row.courseId, d.rows]);
  const [open, setOpen] = useState<string | null>(null);
  const shared = (c?.modules || []).filter((m) => d.boot.courses.some((o) => o.id !== c?.id && o.modules.includes(m)));
  const reset = async () => {
    if (!(await confirm({ title: 'Reset progress?', danger: true, ok: 'Reset',
      body: <>All module progress of <b>{row.name}</b> in <b>{c?.title}</b> is cleared and the certificate is withdrawn. The learner starts again.{shared.length ? <><br /><br /><b>Note:</b> {shared.length} module{shared.length === 1 ? ' is' : 's are'} also used in another course; that course loses the progress too.</> : null}</> }))) return;
    try { await resetProgress(row.learnerId, row.courseId); toast('Progress reset'); await d.reload(); onClose(); } catch (e) { toast(errText(e), 'error'); }
  };
  const learner = d.maps.learner.get(row.learnerId);
  return (
    <Drawer onClose={onClose} width="max-w-3xl" title={c?.title || 'Assignment'} sub={<span className="flex flex-wrap items-center gap-2"><b className="text-sap-ink">{row.name}</b> · {d.maps.orgName(row.orgId)} · {row.email}</span>}
      footer={d.me.canEdit ? <>
        <Button variant="danger" className="mr-auto" onClick={() => void reset()}><I.Refresh size={14} /> Reset progress</Button>
        {learner && <Button onClick={() => d.viewAs(learner)}><I.Eye size={14} /> View as learner</Button>}
        <Button onClick={onChangeDue}><I.Calendar size={14} /> Change due date</Button>
        {!isDone(row.status) && <Button variant="accent" onClick={onRemind}><I.Bell size={14} /> Send reminder</Button>}
      </> : undefined}>
      <div className="grid gap-3 sm:grid-cols-4">
        {[['Status', row.overdue ? <Chip key="o" tone="red">Overdue</Chip> : <StatusChip key="s" status={row.status} />], ['Due', fmtDate(row.due)], ['Modules', `${row.done} of ${row.total}`], ['Score', row.score !== null ? `${Math.round(Number(row.score))}%` : '—'],
          ['Time spent', fmtDuration(row.totalSec)], ['Launches', row.launches], ['First opened', fmtDate(row.firstLaunch)], ['Completed', fmtDate(row.completedAt)]].map(([k, v]) => (
          <div key={String(k)} className="rounded-xl bg-sap-head px-3 py-2.5"><p className="text-[10.5px] font-bold uppercase tracking-wide text-sap-muted">{k}</p><div className="mt-0.5 text-[13.5px] font-bold">{v}</div></div>
        ))}
      </div>
      {row.certId && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-[12.5px] font-semibold text-emerald-800">
          <span className="flex-1"><I.Award size={14} className="mr-1.5 inline" />Certificate {row.certId} issued {fmtDateTime(row.certAt)}</span>
          <Button size="sm" variant="success" onClick={() => void downloadRowCerts(d, [row]).catch((e) => toast(errText(e), 'error'))}><I.Download size={13} /> Download</Button>
        </div>
      )}
      {row.rem?.count ? <p className="mt-3 text-[12px] text-sap-muted"><I.Bell size={12} className="mr-1 inline" />Reminded {row.rem.count}× · last {fmtDate(row.rem.last)} ({row.rem.lastKind})</p> : null}
      <h4 className="mb-2 mt-6 font-display text-[14px] font-extrabold">Modules</h4>
      {det.loading && !det.data ? <p className="text-[13px] text-sap-muted">Loading…</p> : det.error ? <Banner tone="error">{det.error}</Banner> : (
        <ul className="space-y-2">
          {det.data?.modules.map((m, i) => (
            <li key={m.id} className="rounded-xl border border-sap-line">
              <button type="button" onClick={() => setOpen(open === m.id ? null : m.id)} className="flex w-full items-center gap-3 p-3 text-left">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-sap-head text-[12px] font-extrabold">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold">{m.title}</p>
                  <p className="text-[11.5px] text-sap-muted">{m.type === 'video' ? 'Video' : 'SCORM'} · {fmtDuration(m.totalSec)} · {m.launches} launch{m.launches === 1 ? '' : 'es'}{m.lastAccess ? ` · last ${ago(m.lastAccess)}` : ''}{m.score !== null ? ` · score ${Math.round(Number(m.score))}%` : ''}</p>
                </div>
                <ModuleChip status={m.status as ModuleStatus} />
                {m.interactions.length > 0 && <span className="text-sap-muted">{open === m.id ? <I.ChevronUp size={16} /> : <I.ChevronDown size={16} />}</span>}
              </button>
              {open === m.id && m.interactions.length > 0 && (
                <div className="border-t border-sap-line p-3">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-sap-muted">Question responses ({m.interactions.length})</p>
                  <table className="tbl"><thead><tr><th>Question</th><th>Response</th><th>Result</th></tr></thead><tbody>
                    {m.interactions.map((x, j) => <tr key={j}><td className="max-w-[260px] truncate" title={x.description || x.id}>{x.description || x.id}</td><td className="max-w-[200px] truncate">{x.response || '—'}</td><td><Chip tone={x.result === 'correct' ? 'green' : x.result === 'incorrect' || x.result === 'wrong' ? 'red' : 'slate'}>{x.result || '—'}</Chip></td></tr>)}
                  </tbody></table>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}
