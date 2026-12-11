'use client';
import { useEffect, useMemo, useState } from 'react';
import * as I from '../icons';
import { Button, Card, Chip, Empty, Field, Kpi, PageHeader, Progress, Select, StatusChip, Tabs, useUi } from '../ui';
import { errText, moduleReport } from '@/lib/api';
import { exportWorkbook } from '@/lib/excel';
import { fmtDate, fmtDuration, isDone, pct, todayYmd } from '@/lib/format';
import type { AssignmentRow } from '@/lib/types';
import { exportRow, statusLabel, useData } from './data';

type Pivot = 'org' | 'course' | 'spoc' | 'ptype' | 'detail';
type Agg = { key: string; label: string; sub?: string; learners: Set<string>; total: number; done: number; prog: number; todo: number; over: number; scoreSum: number; scoreN: number; sec: number };

export default function Reports({ arg, nonce }: { arg?: string; nonce?: number }) {
  const d = useData();
  const { toast } = useUi();
  const { rows, boot, maps } = d;
  const [f, setF] = useState({ course: '', org: '', ptype: '', spoc: '', status: '', cycle: '', from: '', to: '', inactive: false });
  const [pivot, setPivot] = useState<Pivot>('org');
  const [busy, setBusy] = useState(false);

  const list = useMemo(() => rows.filter((r) => (f.inactive || r.learnerStatus === 'active')
    && (!f.course || r.courseId === f.course) && (!f.org || r.orgId === f.org) && (!f.spoc || r.spocId === f.spoc)
    && (!f.ptype || maps.org.get(r.orgId || '')?.ptypeId === f.ptype) && (!f.cycle || r.cycle === f.cycle)
    && (!f.status || (f.status === 'done' ? isDone(r.status) : f.status === 'overdue' ? r.overdue : f.status === 'progress' ? !isDone(r.status) && r.status !== 'not_started' : r.status === 'not_started'))
    && (!f.from || (r.assignedAt || '').slice(0, 10) >= f.from) && (!f.to || (r.assignedAt || '').slice(0, 10) <= f.to)), [rows, f, maps]);

  const sum = useMemo(() => {
    const done = list.filter((r) => isDone(r.status));
    const sc = done.filter((r) => r.score !== null);
    return {
      total: list.length, done: done.length, over: list.filter((r) => r.overdue).length, learners: new Set(list.map((r) => r.learnerId)).size,
      avg: sc.length ? Math.round(sc.reduce((a, r) => a + Number(r.score), 0) / sc.length) : null, sec: list.reduce((a, r) => a + (r.totalSec || 0), 0), certs: list.filter((r) => r.certId).length,
    };
  }, [list]);

  const agg = useMemo(() => {
    if (pivot === 'detail') return [];
    const m = new Map<string, Agg>();
    const keyOf = (r: AssignmentRow): [string, string, string?] => {
      if (pivot === 'org') return [r.orgId || '-', maps.orgName(r.orgId), maps.ptypeOfOrg(r.orgId)];
      if (pivot === 'course') { const c = maps.course.get(r.courseId); return [r.courseId, c?.title || '—', c?.category || '']; }
      if (pivot === 'spoc') return [r.spocId || '-', r.spocId ? maps.spocName(r.spocId) : 'No Emami contact', maps.deptOfSpoc(r.spocId)];
      const t = maps.org.get(r.orgId || '')?.ptypeId || '-';
      return [t, maps.ptypeOfOrg(r.orgId) || 'Not set'];
    };
    for (const r of list) {
      const [k, label, sub] = keyOf(r);
      const a = m.get(k) || { key: k, label, sub, learners: new Set(), total: 0, done: 0, prog: 0, todo: 0, over: 0, scoreSum: 0, scoreN: 0, sec: 0 };
      a.learners.add(r.learnerId); a.total += 1; a.sec += r.totalSec || 0;
      if (isDone(r.status)) { a.done += 1; if (r.score !== null) { a.scoreSum += Number(r.score); a.scoreN += 1; } } else if (r.overdue) a.over += 1; else if (r.status === 'not_started') a.todo += 1; else a.prog += 1;
      m.set(k, a);
    }
    return [...m.values()].sort((a, b) => b.total - a.total);
  }, [list, pivot, maps]);

  const aggRows = (by: Pivot) => {
    const label = { org: 'Organisation', course: 'Course', spoc: 'Emami Contact', ptype: 'Type of Partner', detail: '' }[by];
    const m = new Map<string, Agg>();
    for (const r of list) {
      const k = by === 'org' ? maps.orgName(r.orgId) : by === 'course' ? maps.course.get(r.courseId)?.title || '' : by === 'spoc' ? maps.spocName(r.spocId) : maps.ptypeOfOrg(r.orgId) || 'Not set';
      const a = m.get(k) || { key: k, label: k, learners: new Set(), total: 0, done: 0, prog: 0, todo: 0, over: 0, scoreSum: 0, scoreN: 0, sec: 0 };
      a.learners.add(r.learnerId); a.total += 1; a.sec += r.totalSec || 0;
      if (isDone(r.status)) { a.done += 1; if (r.score !== null) { a.scoreSum += Number(r.score); a.scoreN += 1; } } else if (r.overdue) a.over += 1; else if (r.status === 'not_started') a.todo += 1; else a.prog += 1;
      m.set(k, a);
    }
    return [...m.values()].sort((a, b) => b.total - a.total).map((a) => ({ [label]: a.label, Learners: a.learners.size, Assigned: a.total, Completed: a.done, 'In Progress': a.prog, 'Not Started': a.todo, Overdue: a.over, 'Completion %': pct(a.done, a.total), 'Average Score %': a.scoreN ? Math.round(a.scoreSum / a.scoreN) : '', 'Learning Hours': Math.round((a.sec / 3600) * 10) / 10 }));
  };

  const exportAll = async () => {
    setBusy(true);
    try {
      const mod = await moduleReport();
      const keys = new Set(list.map((r) => `${r.learnerId}__${r.courseId}`));
      const filters = [['Course', f.course ? maps.course.get(f.course)?.title : 'All'], ['Organisation', f.org ? maps.orgName(f.org) : 'All'], ['Type of partner', f.ptype ? boot.master.ptype.find((t) => t.id === f.ptype)?.name : 'All'], ['Emami contact', f.spoc ? maps.spocName(f.spoc) : 'All'], ['Status', f.status || 'All'], ['Assigned from', f.from || '—'], ['Assigned to', f.to || '—'], ['Inactive learners', f.inactive ? 'Included' : 'Excluded']];
      await exportWorkbook(`Partner_Academy_Report_${todayYmd()}.xlsx`, [
        { name: 'Summary', rows: [
          { Item: 'Report', Value: `${boot.config.portalName} training compliance` }, { Item: 'Generated on', Value: fmtDate(todayYmd()) }, { Item: 'Generated by', Value: d.me.email },
          ...filters.map(([k, v]) => ({ Item: `Filter: ${k}`, Value: String(v ?? '') })),
          { Item: 'Learners', Value: sum.learners }, { Item: 'Assignments', Value: sum.total }, { Item: 'Completed', Value: sum.done }, { Item: 'Completion %', Value: pct(sum.done, sum.total) },
          { Item: 'Overdue', Value: sum.over }, { Item: 'Certificates issued', Value: sum.certs }, { Item: 'Average score %', Value: sum.avg ?? '' }, { Item: 'Learning hours', Value: Math.round((sum.sec / 3600) * 10) / 10 },
        ], widths: [30, 60] },
        { name: 'Detail', rows: list.map((r) => exportRow(r, d)) },
        { name: 'By Organisation', rows: aggRows('org') },
        { name: 'By Course', rows: aggRows('course') },
        { name: 'By Emami Contact', rows: aggRows('spoc') },
        { name: 'Module detail', rows: mod.filter((m) => keys.has(`${m.learnerId}__${m.courseId}`)).map((m) => ({ 'Email ID': m.email, 'Full Name': m.name, 'Organisation Name': maps.orgName(m.orgId), Course: m.course, 'Module No.': m.no, Module: m.module, Type: m.type === 'video' ? 'Video' : 'SCORM', Status: m.status.replace('_', ' '), 'Score %': m.score ?? '', 'Time Spent (min)': Math.round(m.totalSec / 60), Launches: m.launches, 'First Launch': m.firstLaunch ? m.firstLaunch.slice(0, 10) : '', 'Last Accessed': m.lastAccess ? m.lastAccess.slice(0, 10) : '', 'Completed On': m.completedAt ? m.completedAt.slice(0, 10) : '' })) },
      ]);
      toast('Report downloaded');
    } catch (e) { toast(errText(e), 'error'); } finally { setBusy(false); }
  };

  useEffect(() => { if (arg === 'export') void exportAll(); }, [arg, nonce]); // eslint-disable-line react-hooks/exhaustive-deps
  const cycles = [...new Set(rows.map((r) => r.cycle).filter(Boolean))] as string[];
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  return (
    <>
      <PageHeader title="Reports" sub="Training compliance by organisation, course and Emami contact. Course status is calculated from module progress."
        right={<Button variant="primary" busy={busy} onClick={() => void exportAll()}><I.Download size={15} /> Export to Excel</Button>} />

      <div className="glass mb-4 rounded-2xl p-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
          <Field label="Course"><Select value={f.course} onChange={set('course')} options={boot.courses.map((c) => ({ value: c.id, label: c.title }))} placeholder="All" /></Field>
          <Field label="Organisation"><Select value={f.org} onChange={set('org')} options={boot.master.org.map((o) => ({ value: o.id, label: o.name }))} placeholder="All" /></Field>
          <Field label="Type of partner"><Select value={f.ptype} onChange={set('ptype')} options={boot.master.ptype.map((t) => ({ value: t.id, label: t.name }))} placeholder="All" /></Field>
          <Field label="Emami contact"><Select value={f.spoc} onChange={set('spoc')} options={boot.master.spoc.map((s) => ({ value: s.id, label: s.name }))} placeholder="All" /></Field>
          <Field label="Status"><Select value={f.status} onChange={set('status')} options={[{ value: 'done', label: 'Completed' }, { value: 'progress', label: 'In progress' }, { value: 'not_started', label: 'Not started' }, { value: 'overdue', label: 'Overdue' }]} placeholder="All" /></Field>
          <Field label="Cycle"><Select value={f.cycle} onChange={set('cycle')} options={cycles.map((c) => ({ value: c, label: c }))} placeholder="All" /></Field>
          <Field label="Assigned from"><input type="date" className="field" value={f.from} onChange={(e) => set('from')(e.target.value)} /></Field>
          <Field label="Assigned to"><input type="date" className="field" value={f.to} onChange={(e) => set('to')(e.target.value)} /></Field>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-[12.5px]">
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.inactive} onChange={(e) => setF({ ...f, inactive: e.target.checked })} className="accent-[#4338CA]" /> Include inactive learners</label>
          <button type="button" className="font-bold text-plum hover:underline" onClick={() => setF({ course: '', org: '', ptype: '', spoc: '', status: '', cycle: '', from: '', to: '', inactive: false })}>Reset filters</button>
        </div>
      </div>

      <div className="mb-4 grid gap-4 sm:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Learners" value={sum.learners} tone="plum" icon={<I.Users size={16} />} />
        <Kpi label="Assignments" value={sum.total} tone="slate" icon={<I.ClipboardList size={16} />} />
        <Kpi label="Completion" value={`${pct(sum.done, sum.total)}%`} tone="green" icon={<I.Target size={16} />} sub={`${sum.done} completed`} />
        <Kpi label="Overdue" value={sum.over} tone="red" icon={<I.Alert size={16} />} />
        <Kpi label="Average score" value={sum.avg !== null ? `${sum.avg}%` : '—'} tone="amber" icon={<I.Award size={16} />} sub={`${sum.certs} certificates`} />
        <Kpi label="Learning time" value={fmtDuration(sum.sec)} tone="sky" icon={<I.Clock size={16} />} />
      </div>

      <Card title={<Tabs value={pivot} onChange={setPivot} tabs={[{ id: 'org', label: 'By organisation' }, { id: 'course', label: 'By course' }, { id: 'spoc', label: 'By Emami contact' }, { id: 'ptype', label: 'By type of partner' }, { id: 'detail', label: 'Detail' }]} />} pad={false}>
        {!list.length ? <Empty icon={<I.Chart size={24} />} title="No data for these filters" /> : pivot === 'detail' ? (
          <div className="scroll-thin max-h-[560px] overflow-auto">
            <table className="tbl">
              <thead><tr><th>Learner</th><th>Organisation</th><th>Course</th><th>Due</th><th>Status</th><th>Modules</th><th>Score</th><th>Time</th><th>Completed</th><th>Certificate</th></tr></thead>
              <tbody>
                {list.slice(0, 1000).map((r) => (
                  <tr key={`${r.learnerId}${r.courseId}`}>
                    <td><p className="font-bold">{r.name}</p><p className="text-[11px] text-sap-muted">{r.email}</p></td>
                    <td>{maps.orgName(r.orgId)}</td><td className="max-w-[200px] truncate">{maps.course.get(r.courseId)?.title}</td><td>{fmtDate(r.due)}</td>
                    <td>{r.overdue ? <Chip tone="red">{statusLabel(r)}</Chip> : <StatusChip status={r.status} />}</td>
                    <td className="tabular-nums">{r.done}/{r.total}</td><td className="tabular-nums">{r.score !== null ? `${Math.round(Number(r.score))}%` : '—'}</td>
                    <td>{fmtDuration(r.totalSec)}</td><td>{fmtDate(r.completedAt)}</td><td className="font-mono text-[11px]">{r.certId || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {list.length > 1000 && <p className="px-4 py-2 text-[12px] text-sap-muted">Showing the first 1,000 of {list.length}. Export to Excel for all rows.</p>}
          </div>
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>{{ org: 'Organisation', course: 'Course', spoc: 'Emami contact', ptype: 'Type of partner', detail: '' }[pivot]}</th><th>Learners</th><th>Assigned</th><th>Completed</th><th>In progress</th><th>Not started</th><th>Overdue</th><th className="w-56">Completion</th><th>Avg score</th><th>Hours</th></tr></thead>
              <tbody>
                {agg.map((a) => (
                  <tr key={a.key}>
                    <td><p className="font-bold">{a.label}</p>{a.sub && <p className="text-[11px] text-sap-muted">{a.sub}</p>}</td>
                    <td className="tabular-nums">{a.learners.size}</td><td className="tabular-nums">{a.total}</td><td className="tabular-nums font-bold text-emerald-700">{a.done}</td>
                    <td className="tabular-nums">{a.prog}</td><td className="tabular-nums">{a.todo}</td><td className={`tabular-nums ${a.over ? 'font-bold text-rose-600' : ''}`}>{a.over}</td>
                    <td><div className="flex items-center gap-2"><Progress value={pct(a.done, a.total)} tone={pct(a.done, a.total) >= 80 ? 'green' : pct(a.done, a.total) >= 50 ? 'plum' : 'orange'} /><span className="w-10 text-right text-[12px] font-extrabold tabular-nums">{pct(a.done, a.total)}%</span></div></td>
                    <td className="tabular-nums">{a.scoreN ? `${Math.round(a.scoreSum / a.scoreN)}%` : '—'}</td>
                    <td className="tabular-nums">{Math.round((a.sec / 3600) * 10) / 10}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
