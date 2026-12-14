'use client';
import { useMemo, useState } from 'react';
import * as I from '../icons';
import { AreaLine, Funnel, HBar, Heatmap, Sparkline } from '../charts';
import { Avatar, Banner, Button, Card, Chip, Empty, PageHeader, Progress, Skeleton, Tabs, useLoad } from '../ui';
import { analytics } from '@/lib/api';
import { ago, pct } from '@/lib/format';
import type { Analytics as A } from '@/lib/types';
import { Stars } from './kit';
import { useData } from './data';

export default function Analytics() {
  const d = useData();
  const res = useLoad(analytics, [d.rows]);
  const a = res.data;

  return (
    <>
      <PageHeader title="Analytics" sub="Engagement, learning outcomes and content quality across the Academy."
        right={<Button onClick={() => res.reload()} busy={res.loading && !!a}><I.Refresh size={15} /> Refresh</Button>} />
      {res.error && !a ? <Banner tone="error" action={<Button size="sm" onClick={() => res.reload()}>Retry</Button>}>{res.error}</Banner>
        : !a ? <Loading /> : <Body a={a} />}
    </>
  );
}

function Loading() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      <div className="grid gap-5 xl:grid-cols-2"><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
      <Skeleton className="h-80" />
    </div>
  );
}

function Body({ a }: { a: A }) {
  const d = useData();
  const { maps } = d;
  const last30 = a.daily.slice(-30);
  const active30 = last30.reduce((s, x) => s + x.active, 0);
  const comp30 = last30.reduce((s, x) => s + x.completions, 0);
  const prev = a.daily.slice(-60, -30);
  const compPrev = prev.reduce((s, x) => s + x.completions, 0);
  const trend = compPrev ? Math.round(((comp30 - compPrev) / compPrev) * 100) : null;
  const events = a.heatmap.flat().reduce((s, v) => s + v, 0);
  const peak = useMemo(() => {
    let best = { d: 0, h: 0, v: -1 };
    a.heatmap.forEach((row, di) => row.forEach((v, h) => { if (v > best.v) best = { d: di, h, v }; }));
    return best.v > 0 ? `${['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'][best.d]} ${String(best.h).padStart(2, '0')}:00` : '—';
  }, [a.heatmap]);
  const quizAttempts = a.quizzes.reduce((s, q) => s + q.attempts, 0);
  const passRates = a.quizzes.filter((q) => q.passRate !== null);
  const avgPass = passRates.length ? Math.round(passRates.reduce((s, q) => s + (q.passRate || 0), 0) / passRates.length) : null;
  const ratingN = a.ratings.reduce((s, r) => s + r.n, 0);
  const ratingAvg = ratingN ? a.ratings.reduce((s, r) => s + r.avg * r.n, 0) / ratingN : null;
  const f = a.funnel;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Active learner-days · 30d" value={active30} icon={<I.Activity size={16} />} tone="from-indigo-500 to-violet-500" spark={last30.map((x) => x.active)} color="#6366F1" />
        <Stat label="Completions · 30d" value={comp30} icon={<I.CheckCircle size={16} />} tone="from-emerald-500 to-teal-500" spark={last30.map((x) => x.completions)} color="#10B981"
          sub={trend === null ? 'No earlier data' : <span className={trend >= 0 ? 'font-bold text-emerald-600' : 'font-bold text-rose-600'}>{trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}% vs previous 30 days</span>} />
        <Stat label="Completion rate" value={`${pct(f.completed, f.assigned)}%`} icon={<I.Target size={16} />} tone="from-sky-400 to-blue-500" sub={`${f.completed} of ${f.assigned} assignments`} />
        <Stat label="Quiz pass rate" value={avgPass === null ? '—' : `${avgPass}%`} icon={<I.Help size={16} />} tone="from-violet-500 to-fuchsia-500" sub={`${quizAttempts} attempt${quizAttempts === 1 ? '' : 's'} on ${a.quizzes.length} quiz${a.quizzes.length === 1 ? '' : 'zes'}`} />
        <Stat label="Learner rating" value={ratingAvg === null ? '—' : ratingAvg.toFixed(1)} icon={<I.Star size={16} />} tone="from-amber-400 to-orange-500"
          sub={ratingAvg === null ? 'No ratings yet' : <span className="flex items-center gap-1.5"><Stars value={ratingAvg} size={12} /> {ratingN} rating{ratingN === 1 ? '' : 's'}</span>} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card title="Learning activity" sub="Active learners and completed modules per day, last 30 days">
          {last30.some((x) => x.active || x.completions)
            ? <AreaLine labels={last30.map((x) => new Date(`${x.day}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }))}
                series={[{ label: 'Active learners', values: last30.map((x) => x.active), color: '#6366F1' }, { label: 'Completions', values: last30.map((x) => x.completions), color: '#10B981' }]} />
            : <Empty icon={<I.Activity size={24} />} title="No activity in the last 30 days" />}
        </Card>
        <Card title="Completion funnel" sub="From assignment to completion">
          {f.assigned ? (
            <Funnel stages={[
              { label: 'Assigned', value: f.assigned, color: '#6366F1' },
              { label: 'Started', value: f.started, color: '#8B5CF6' },
              { label: 'Halfway', value: f.halfway, color: '#0EA5E9' },
              { label: 'Completed', value: f.completed, color: '#10B981' },
            ]} />
          ) : <Empty icon={<I.Target size={24} />} title="Nothing assigned yet" />}
          {f.assigned > 0 && f.started < f.assigned && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-[12.5px] text-amber-900"><I.Lightbulb size={14} className="mt-0.5 shrink-0" />
              <span><b>{f.assigned - f.started}</b> assignment{f.assigned - f.started === 1 ? ' has' : 's have'} not been opened yet. A reminder usually moves the most learners.</span></p>
          )}
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card title="When partners learn" sub={`Learning events by weekday and hour (IST), last 90 days · peak: ${peak}`} right={<Chip tone="indigo">{events} events</Chip>}>
          {events ? <Heatmap data={a.heatmap} /> : <Empty icon={<I.Clock size={24} />} title="No learning events yet" />}
        </Card>
        <Card title="Time to complete" sub="Days from assignment to course completion">
          {a.timeToComplete.some((b) => b.n)
            ? <HBar rows={a.timeToComplete.map((b) => ({ label: b.bucket, value: b.n }))} color="#0EA5E9" />
            : <Empty icon={<I.Timer size={24} />} title="No completed courses yet" />}
        </Card>
      </div>

      <QuizAnalysis a={a} />

      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Course ratings" sub="What learners say after finishing" pad={false}>
          {a.ratings.length ? (
            <ul className="divide-y divide-sap-line/70">
              {a.ratings.map((r) => (
                <li key={r.courseId} className="p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-0 flex-1"><p className="truncate text-[13.5px] font-bold">{maps.course.get(r.courseId)?.title || 'Course'}</p><p className="text-[11.5px] text-sap-muted">{r.n} rating{r.n === 1 ? '' : 's'}</p></div>
                    <span className="font-display text-[22px] font-extrabold tabular-nums">{r.avg.toFixed(1)}</span>
                    <Stars value={r.avg} size={15} />
                  </div>
                  <div className="mt-3 grid gap-1">
                    {[5, 4, 3, 2, 1].map((s) => {
                      const n = r.dist?.[s - 1] || 0;
                      return <div key={s} className="flex items-center gap-2 text-[11px]"><span className="w-6 font-bold text-sap-muted">{s}★</span><Progress value={pct(n, r.n)} thin tone="orange" /><span className="w-6 text-right tabular-nums text-sap-muted">{n}</span></div>;
                    })}
                  </div>
                  {r.recent.filter((x) => x.comment).slice(0, 2).map((x, i) => (
                    <blockquote key={i} className="mt-3 rounded-xl bg-sap-head px-3 py-2 text-[12.5px] text-sap-ink">
                      <p className="italic">“{x.comment}”</p>
                      <p className="mt-1 flex items-center gap-2 text-[11px] text-sap-muted"><Stars value={x.stars} size={10} /> {x.name} · {ago(x.at)}</p>
                    </blockquote>
                  ))}
                </li>
              ))}
            </ul>
          ) : <Empty icon={<I.Star size={24} />} title="No ratings yet" sub="Learners are asked to rate a course when they finish it." />}
        </Card>
        <div className="space-y-5">
          <Card title="Top learners" sub="By experience points (XP)" pad={false}>
            {a.topLearners.length ? (
              <ol className="divide-y divide-sap-line/70">
                {a.topLearners.slice(0, 8).map((l, i) => (
                  <li key={l.learnerId} className="flex items-center gap-3 px-4 py-2.5">
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[12px] font-extrabold ${i === 0 ? 'bg-amber-400 text-amber-950' : i === 1 ? 'bg-slate-300 text-slate-800' : i === 2 ? 'bg-orange-300 text-orange-950' : 'bg-sap-head text-sap-muted'}`}>{i < 3 ? <I.Crown size={13} /> : i + 1}</span>
                    <Avatar name={l.name} size={30} />
                    <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-bold">{l.name}</p><p className="truncate text-[11px] text-sap-muted">{maps.orgName(l.orgId)} · {l.courses} course{l.courses === 1 ? '' : 's'} done</p></div>
                    <span className="flex items-center gap-1 text-[13px] font-extrabold tabular-nums text-plum"><I.Zap size={13} /> {l.xp.toLocaleString('en-IN')}</span>
                  </li>
                ))}
              </ol>
            ) : <Empty icon={<I.Trophy size={24} />} title="No XP earned yet" />}
          </Card>
          <Card title="XP by organisation" sub="Total experience points earned by each partner's staff">
            {a.xpByOrg.length
              ? <HBar rows={[...a.xpByOrg].sort((x, y) => y.xp - x.xp).slice(0, 8).map((o) => ({ label: maps.orgName(o.orgId), value: o.xp, sub: `${o.learners} learner${o.learners === 1 ? '' : 's'} · ${o.learners ? Math.round(o.xp / o.learners) : 0} XP each` }))} color="#8B5CF6" />
              : <Empty icon={<I.Building size={24} />} title="No data yet" />}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, icon, tone, sub, spark, color }: { label: string; value: React.ReactNode; icon: React.ReactNode; tone: string; sub?: React.ReactNode; spark?: number[]; color?: string }) {
  return (
    <div className="glass relative overflow-hidden rounded-2xl p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-sap-muted">{label}</p>
        <span className={`grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br ${tone} text-white shadow-sm`}>{icon}</span>
      </div>
      <div className="mt-1 flex items-end justify-between gap-2">
        <p className="font-display text-[28px] font-extrabold leading-none tabular-nums">{value}</p>
        {spark && spark.some(Boolean) && <Sparkline values={spark} color={color} />}
      </div>
      {sub && <div className="mt-1.5 text-[11.5px] text-sap-muted">{sub}</div>}
    </div>
  );
}

function QuizAnalysis({ a }: { a: A }) {
  const [sel, setSel] = useState(a.quizzes[0]?.moduleId || '');
  const q = a.quizzes.find((x) => x.moduleId === sel) || a.quizzes[0];
  if (!a.quizzes.length) {
    return <Card title="Quiz item analysis" sub="Which questions learners find hard"><Empty icon={<I.Help size={24} />} title="No quiz attempts yet" sub="Build a quiz in Courses & Modules; once learners attempt it, every question is analysed here." /></Card>;
  }
  const hard = q.questions.filter((x) => x.correctPct !== null && x.correctPct < 50);
  return (
    <Card title="Quiz item analysis" sub="Per-question correct rate. Questions under 50% are flagged: review the wording or the lesson that teaches it."
      right={a.quizzes.length > 1 ? <Tabs value={q.moduleId} onChange={setSel} tabs={a.quizzes.slice(0, 5).map((x) => ({ id: x.moduleId, label: x.title.length > 26 ? `${x.title.slice(0, 24)}…` : x.title }))} /> : undefined}>
      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <div className="rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-700 p-4 text-white shadow-lift">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-white/70">Quiz</p>
            <p className="font-display text-[16px] font-extrabold leading-snug">{q.title}</p>
            <div className="mt-4 grid grid-cols-2 gap-2 text-center">
              {[['Attempts', q.attempts], ['Learners', q.learners], ['Avg score', q.avgScore === null ? '—' : `${Math.round(q.avgScore)}%`], ['Pass rate', q.passRate === null ? '—' : `${Math.round(q.passRate)}%`]].map(([k, v]) => (
                <div key={String(k)} className="rounded-xl bg-white/12 px-2 py-2 ring-1 ring-white/15"><p className="font-display text-[18px] font-extrabold tabular-nums">{v}</p><p className="text-[10px] font-bold uppercase tracking-wide text-white/70">{k}</p></div>
              ))}
            </div>
          </div>
          {hard.length > 0
            ? <p className="flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2 text-[12.5px] text-rose-800"><I.Flame size={14} className="mt-0.5 shrink-0" /><span><b>{hard.length} hard question{hard.length === 1 ? '' : 's'}</b> answered correctly by fewer than half of the learners.</span></p>
            : <p className="flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-[12.5px] text-emerald-800"><I.CheckCircle size={14} className="mt-0.5 shrink-0" /><span>No question is below 50% correct.</span></p>}
        </div>
        <HBar max={100} unit="%" rows={q.questions.map((x, i) => ({
          label: `Q${i + 1}. ${x.text}`,
          value: Math.round(x.correctPct ?? 0),
          sub: `${x.attempts} answer${x.attempts === 1 ? '' : 's'}`,
          color: x.correctPct === null ? '#CBD5E1' : x.correctPct < 50 ? 'linear-gradient(90deg,#F43F5E,#FB7185)' : x.correctPct < 75 ? 'linear-gradient(90deg,#F59E0B,#FBBF24)' : 'linear-gradient(90deg,#10B981,#34D399)',
          flag: x.correctPct !== null && x.correctPct < 50 ? <span className="rounded-full bg-rose-100 px-1.5 text-[9.5px] font-extrabold uppercase text-rose-700">Hard</span> : undefined,
        }))} />
      </div>
    </Card>
  );
}
