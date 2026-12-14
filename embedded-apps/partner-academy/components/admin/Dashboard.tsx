'use client';
import { useMemo, useState } from 'react';
import * as I from '../icons';
import { Columns, Donut, Sparkline, StackBars } from '../charts';
import { Avatar, Button, Card, Empty, Kpi, PageHeader, Progress, Ring, useLoad, useUi } from '../ui';
import { activity, errText, seedDemo, sendReminders } from '@/lib/api';
import { ago, colorOf, fmtDate, isDone, pct } from '@/lib/format';
import { useData } from './data';

const C = { done: '#10B981', prog: '#6366F1', todo: '#CBD5E1', over: '#F97316' };

export default function Dashboard() {
  const d = useData();
  const { toast, confirm } = useUi();
  const act = useLoad(activity, [d.rows]);
  const [busy, setBusy] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const { boot, rows, maps, today } = d;

  const s = useMemo(() => {
    const live = rows.filter((r) => r.learnerStatus === 'active');
    const done = live.filter((r) => isDone(r.status));
    const over = live.filter((r) => r.overdue);
    const prog = live.filter((r) => !isDone(r.status) && !r.overdue && (r.status === 'in_progress' || r.status === 'failed'));
    const todo = live.filter((r) => !isDone(r.status) && !r.overdue && r.status === 'not_started');
    const byOrg = new Map<string, { done: number; prog: number; todo: number; over: number; learners: Set<string> }>();
    for (const r of live) {
      const k = r.orgId || '';
      if (!byOrg.has(k)) byOrg.set(k, { done: 0, prog: 0, todo: 0, over: 0, learners: new Set() });
      const o = byOrg.get(k)!;
      o.learners.add(r.learnerId);
      if (isDone(r.status)) o.done += 1; else if (r.overdue) o.over += 1; else if (r.status === 'not_started') o.todo += 1; else o.prog += 1;
    }
    const orgs = [...byOrg.entries()].map(([id, v]) => ({ id, name: maps.orgName(id || null), ...v, total: v.done + v.prog + v.todo + v.over }))
      .sort((a, b) => b.total - a.total).slice(0, 8);
    const byCourse = boot.courses.map((c) => {
      const cr = live.filter((r) => r.courseId === c.id);
      return { c, total: cr.length, done: cr.filter((r) => isDone(r.status)).length, over: cr.filter((r) => r.overdue).length, prog: cr.filter((r) => r.status === 'in_progress').length };
    }).filter((x) => x.total).sort((a, b) => b.total - a.total);
    // completions per week, last 12 weeks
    const weeks: { label: string; value: number; start: number }[] = [];
    const t = new Date(`${today}T00:00:00`);
    const monday = new Date(t); monday.setDate(t.getDate() - ((t.getDay() + 6) % 7));
    for (let i = 11; i >= 0; i -= 1) {
      const st = new Date(monday); st.setDate(monday.getDate() - i * 7);
      weeks.push({ label: st.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }), value: 0, start: st.getTime() });
    }
    for (const r of done) {
      if (!r.completedAt) continue;
      const at = new Date(r.completedAt).getTime();
      for (let i = weeks.length - 1; i >= 0; i -= 1) if (at >= weeks[i].start) { if (at < weeks[i].start + 7 * 86400000) weeks[i].value += 1; break; }
    }
    const learnersActive = boot.learners.filter((l) => l.status === 'active').length;
    const pending = boot.learners.filter((l) => l.status === 'pending').length;
    const certs = rows.filter((r) => r.certId).length;
    const avgScore = (() => { const sc = done.filter((r) => r.score !== null); return sc.length ? Math.round(sc.reduce((a, r) => a + Number(r.score), 0) / sc.length) : null; })();
    const learnersAllDone = (() => {
      const by = new Map<string, boolean>();
      for (const r of live) by.set(r.learnerId, (by.get(r.learnerId) ?? true) && isDone(r.status));
      return [...by.values()].filter(Boolean).length;
    })();
    const weakest = orgs.filter((o) => o.total >= 3).sort((a, b) => a.done / a.total - b.done / b.total)[0];
    return { live, done, over, prog, todo, orgs, byCourse, weeks, learnersActive, pending, certs, avgScore, learnersAllDone, weakest };
  }, [rows, boot, maps, today]);

  const annual = boot.config.annual;
  const annualRows = annual.on ? s.live.filter((r) => annual.courses.some((a) => a.courseId === r.courseId)) : [];
  const annualDone = annualRows.filter((r) => isDone(r.status)).length;
  const nextDeadline = annual.courses.map((a) => a.due).sort()[0];
  const daysToDeadline = nextDeadline ? Math.round((new Date(`${nextDeadline}T00:00:00`).getTime() - new Date(`${today}T00:00:00`).getTime()) / 86400000) : null;
  const rate = pct(s.done.length, s.live.length);

  const remindOverdue = async () => {
    if (!(await confirm({ title: `Send reminders to ${s.over.length} overdue assignment${s.over.length === 1 ? '' : 's'}?`, body: 'Each learner gets an email about their overdue course; their Emami contact is copied if that setting is on.', ok: 'Send reminders' }))) return;
    setBusy(true);
    try {
      const r = await sendReminders(s.over.map((x) => ({ learnerId: x.learnerId, courseId: x.courseId })));
      toast(`${r.sent} sent${r.skipped ? `, ${r.skipped} logged (email not connected)` : ''}${r.failed ? `, ${r.failed} failed` : ''}.`, r.failed ? 'error' : 'ok');
      await d.reload();
    } catch (e) { toast(errText(e), 'error'); } finally { setBusy(false); }
  };

  const loadDemo = async () => {
    if (!(await confirm({ title: 'Load demo data?', ok: 'Load demo data', body: 'Adds sample organisations, demo learners (.example addresses, never emailed), ready-made courses with lessons and quizzes, progress, ratings and announcements. Remove it any time from Settings.' }))) return;
    setSeeding(true);
    try { const r = await seedDemo(); toast(`Demo data loaded: ${r.learners} learners, ${r.courses} courses`); await d.reload(); } catch (e) { toast(errText(e), 'error'); } finally { setSeeding(false); }
  };

  if (!boot.courses.length && !boot.learners.length) {
    return (
      <>
        <PageHeader title="Welcome to the Academy" sub="Three steps and your partners can start learning." />
        {d.me.isSuper && d.me.demoAllowed && (
          <section className="relative mb-5 overflow-hidden rounded-3xl bg-gradient-to-r from-[#1E2470] via-[#2D2B78] to-[#4B2DB1] p-6 text-white shadow-lift">
            <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-orange-400/25 blur-3xl" />
            <div className="relative flex flex-wrap items-center gap-5">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25"><I.Wand size={26} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-orange-300">See it in action</p>
                <p className="font-display text-[20px] font-extrabold">Load a complete demo academy in one click</p>
                <p className="mt-1 max-w-2xl text-[13px] text-white/75">Sample partners, 40 learners, ready-made Cyber Security and compliance courses with lessons and quizzes, live progress, ratings and leaderboards. Ideal for a walkthrough; remove it any time from Settings.</p>
              </div>
              <Button variant="accent" size="lg" busy={seeding} onClick={() => void loadDemo()}><I.Sparkles size={16} /> Load demo data</Button>
            </div>
          </section>
        )}
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { n: 1, t: 'Set up master data', d: 'Organisations with their email domains, Emami contacts, departments and types of partner.', a: 'master', i: <I.Database size={20} /> },
            { n: 2, t: 'Upload a course', d: 'Upload SCORM 1.2 / 2004 packages or MP4 videos and build a course from them.', a: 'courses', i: <I.Upload size={20} /> },
            { n: 3, t: 'Add learners and assign', d: 'Import learners from Excel, then assign the course with a due date. Reminders go out automatically.', a: 'learners', i: <I.UserPlus size={20} /> },
          ].map((x) => (
            <button key={x.n} type="button" onClick={() => d.go(x.a)} className="glass card-hover rounded-2xl p-5 text-left">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-[#4F46E5] to-[#7C3AED] text-white shadow-glow">{x.i}</span>
              <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.16em] text-orange">Step {x.n}</p>
              <p className="mt-0.5 font-display text-[16px] font-extrabold">{x.t}</p>
              <p className="mt-1 text-[13px] text-sap-muted">{x.d}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-bold text-plum">Start <I.ArrowRight size={14} /></span>
            </button>
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1E2470] via-[#2D2B78] to-[#4B2DB1] px-6 py-5 text-white shadow-lift">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-indigo-400/25 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-40 rounded-full bg-orange-400/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-6">
          <Ring value={rate} size={92} stroke={9} color="#FDBA74" track="rgba(255,255,255,0.16)" sub="complete" />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold text-white/70">{new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening'} · {fmtDate(today)}</p>
            <h2 className="mt-0.5 font-display text-[24px] font-extrabold leading-tight">Partner training compliance</h2>
            <p className="mt-1 text-[13px] text-white/75">
              <b className="text-white">{s.done.length}</b> of {s.live.length} assignments complete across <b className="text-white">{new Set(s.live.map((r) => r.orgId)).size}</b> organisation{new Set(s.live.map((r) => r.orgId)).size === 1 ? '' : 's'}
              {s.over.length ? <> · <span className="font-bold text-orange-300">{s.over.length} overdue</span></> : ' · nothing overdue'}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 ring-1 ring-white/15">
              <span className="text-right text-[11px] leading-tight text-white/70">Completions<br />last 12 weeks</span>
              <Sparkline values={s.weeks.map((w) => w.value)} color="#FDBA74" width={110} height={32} />
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              {d.me.canEdit && <Button size="sm" className="!border-white/25 !bg-white/10 !text-white" onClick={() => d.go('assignments', 'assign')}><I.ClipboardList size={13} /> Assign</Button>}
              <Button size="sm" className="!border-white/25 !bg-white/10 !text-white" onClick={() => d.go('analytics')}><I.TrendingUp size={13} /> Analytics</Button>
              <Button size="sm" variant="accent" onClick={() => d.go('reports')}><I.Chart size={13} /> Reports</Button>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <Kpi label="Active learners" value={s.learnersActive} tone="plum" icon={<I.Users size={16} />} sub={s.pending ? <span className="font-bold text-orange">{s.pending} waiting for approval</span> : `${boot.learners.length} registered`} onClick={() => d.go('learners')} />
        <Kpi label="Completion rate" value={`${rate}%`} tone="green" icon={<I.Target size={16} />} sub={`${s.done.length} of ${s.live.length} assignments`} onClick={() => d.go('reports')} />
        <Kpi label="In progress" value={s.prog.length} tone="sky" icon={<I.PlayCircle size={16} />} sub={`${s.todo.length} not started`} onClick={() => d.go('assignments', 'progress')} />
        <Kpi label="Overdue" value={s.over.length} tone="red" icon={<I.Alert size={16} />} sub={s.over.length ? 'Course stays open' : 'All on track'} onClick={() => d.go('assignments', 'overdue')} />
        <Kpi label="Certificates" value={s.certs} tone="amber" icon={<I.Award size={16} />} sub={s.avgScore !== null ? `Average score ${s.avgScore}%` : `${s.learnersAllDone} learners fully done`} />
        <Kpi label="Courses" value={boot.courses.length} tone="slate" icon={<I.BookOpen size={16} />} sub={`${boot.modules.length} modules · ${boot.modules.filter((m) => m.type === 'scorm').length} SCORM · ${boot.modules.filter((m) => m.type === 'video').length} video`} onClick={() => d.go('courses')} />
      </div>

      {annual.on && annual.courses.length > 0 && (
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#1E2470] via-[#2D2B78] to-[#4B2DB1] p-5 text-white shadow-lift">
          <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-orange-400/20 blur-2xl" />
          <div className="relative flex flex-wrap items-center gap-6">
            <Ring value={pct(annualDone, annualRows.length)} size={96} stroke={10} color="#FDBA74" track="rgba(255,255,255,0.18)" sub="done" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-orange-300">Annual mandatory cycle</p>
              <p className="font-display text-[20px] font-extrabold">{annual.name}</p>
              <p className="mt-1 text-[13px] text-white/75">{annual.courses.map((a) => maps.course.get(a.courseId)?.title).filter(Boolean).join(' · ')}</p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[['Completed', annualDone], ['Pending', annualRows.length - annualDone], [daysToDeadline !== null && daysToDeadline >= 0 ? 'Days left' : 'Days past', daysToDeadline === null ? '—' : Math.abs(daysToDeadline)]].map(([k, v]) => (
                <div key={String(k)} className="rounded-xl bg-white/10 px-4 py-2.5 ring-1 ring-white/15"><p className="font-display text-[22px] font-extrabold tabular-nums">{v}</p><p className="text-[10.5px] font-bold uppercase tracking-wide text-white/70">{k}</p></div>
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_1.35fr]">
        <Card title="Assignment status" sub="Active learners, every assigned course">
          <Donut segs={[{ label: 'Completed', value: s.done.length, color: C.done }, { label: 'In progress', value: s.prog.length, color: C.prog }, { label: 'Not started', value: s.todo.length, color: C.todo }, { label: 'Overdue', value: s.over.length, color: C.over }]}
            center={<div><div className="font-display text-3xl font-extrabold tabular-nums">{rate}%</div><div className="text-[11px] font-bold uppercase tracking-wide text-sap-muted">complete</div></div>} />
        </Card>
        <Card title="Completion by organisation" sub="Top organisations by number of assignments">
          {s.orgs.length ? (
            <StackBars keys={[{ label: 'Completed', color: C.done }, { label: 'In progress', color: C.prog }, { label: 'Not started', color: C.todo }, { label: 'Overdue', color: C.over }]}
              rows={s.orgs.map((o) => ({ label: o.name, sub: `${o.learners.size} learner${o.learners.size === 1 ? '' : 's'}`, parts: [o.done, o.prog, o.todo, o.over] }))} />
          ) : <Empty title="No assignments yet" sub="Assign a course to see completion by organisation." />}
          {s.weakest && s.weakest.done / s.weakest.total < 0.6 && (
            <p className="mt-4 flex items-center gap-2 rounded-xl bg-orange-50 px-3 py-2 text-[12.5px] text-orange-900"><I.Flame size={14} /> <b>{s.weakest.name}</b> has the lowest completion ({pct(s.weakest.done, s.weakest.total)}%). Consider a reminder or a word with their Emami contact.</p>
          )}
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <Card title="Course progress" sub="Completion per course" pad={false}>
          {s.byCourse.length ? (
            <ul className="divide-y divide-sap-line/70">
              {s.byCourse.map(({ c, total, done, over, prog }) => {
                const col = colorOf(c.color);
                return (
                  <li key={c.id} className="flex flex-wrap items-center gap-4 px-4 py-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white" style={{ background: `linear-gradient(135deg, ${col.from}, ${col.to})` }}><I.BookOpen size={17} /></span>
                    <div className="min-w-[180px] flex-1">
                      <p className="truncate text-[13.5px] font-bold">{c.title}</p>
                      <p className="text-[11.5px] text-sap-muted">{total} assigned · {done} done · {prog} in progress{over ? <> · <span className="font-bold text-orange">{over} overdue</span></> : null}</p>
                    </div>
                    <div className="flex w-48 items-center gap-2"><Progress value={pct(done, total)} tone="green" /><span className="w-10 text-right text-[12.5px] font-extrabold tabular-nums">{pct(done, total)}%</span></div>
                  </li>
                );
              })}
            </ul>
          ) : <Empty title="No course assigned yet" action={<Button variant="primary" onClick={() => d.go('assignments')}>Assign a course</Button>} />}
        </Card>
        <Card title="Completions per week" sub="Courses completed, last 12 weeks">
          <Columns data={s.weeks.map((w) => ({ label: w.label, value: w.value }))} />
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Overdue" sub="Courses past their due date (still open to the learner)"
          right={s.over.length > 0 && d.me.canEdit ? <Button size="sm" variant="accent" busy={busy} onClick={() => void remindOverdue()}><I.Send size={13} /> Remind all ({s.over.length})</Button> : null} pad={false}>
          {s.over.length ? (
            <ul className="divide-y divide-sap-line/70">
              {[...s.over].sort((a, b) => (a.daysLeft || 0) - (b.daysLeft || 0)).slice(0, 8).map((r) => (
                <li key={`${r.learnerId}${r.courseId}`} className="flex items-center gap-3 px-4 py-2.5">
                  <Avatar name={r.name} size={32} />
                  <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-bold">{r.name}</p><p className="truncate text-[11.5px] text-sap-muted">{maps.orgName(r.orgId)} · {maps.course.get(r.courseId)?.title}</p></div>
                  <div className="text-right"><p className="text-[12px] font-extrabold text-rose-600">{-(r.daysLeft || 0)} days</p><p className="text-[10.5px] text-sap-muted">{r.done}/{r.total} modules</p></div>
                </li>
              ))}
              {s.over.length > 8 && <li className="px-4 py-2 text-center"><button type="button" className="text-[12.5px] font-bold text-plum hover:underline" onClick={() => d.go('assignments', 'overdue')}>See all {s.over.length}</button></li>}
            </ul>
          ) : <Empty icon={<I.CheckCircle size={24} />} title="Nothing overdue" sub="Every active learner is within the due date." />}
        </Card>
        <Card title="Recent activity" sub={act.data ? `${act.data.activeLearners7d} learners signed in during the last 7 days` : 'Latest learning activity'} pad={false}>
          {act.data?.items.length ? (
            <ul className="divide-y divide-sap-line/70">
              {act.data.items.slice(0, 9).map((a) => (
                <li key={`${a.learner_id}${a.module_id}`} className="flex items-center gap-3 px-4 py-2.5">
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${isDone(a.status) ? 'bg-emerald-50 text-emerald-600' : 'bg-plum-soft text-plum'}`}>{isDone(a.status) ? <I.CheckCircle size={16} /> : <I.PlayCircle size={16} />}</span>
                  <p className="min-w-0 flex-1 truncate text-[12.5px]"><b>{a.name}</b> <span className="text-sap-muted">{isDone(a.status) ? (a.status === 'passed' ? 'passed' : 'completed') : 'worked on'}</span> {a.module}{a.score !== null && isDone(a.status) ? <span className="text-sap-muted"> · {Math.round(Number(a.score))}%</span> : null}</p>
                  <span className="shrink-0 text-[11px] text-sap-muted">{ago(a.last_access)}</span>
                </li>
              ))}
            </ul>
          ) : <Empty icon={<I.History size={24} />} title="No activity yet" sub="Learner activity shows here as soon as someone opens a module." />}
        </Card>
      </div>
    </div>
  );
}
