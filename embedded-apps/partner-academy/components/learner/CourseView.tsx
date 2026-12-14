'use client';
import * as I from '../icons';
import { Button, ModuleChip, Progress, Ring, StatusChip } from '../ui';
import { fmtDate, fmtDuration, isDone } from '@/lib/format';
import type { MyCourse, MyModule } from '@/lib/types';
import { Cover, DueText, Stars, TYPE_META, TypeIcon, courseMinutes, nextModule } from './common';

/** Full course page: hero, what you'll learn, curriculum, progress, certificate and rating. */
export default function CourseView({ c, onBack, onStart, onCertificate, onRate }: {
  c: MyCourse; onBack: () => void; onStart: (m: MyModule) => void; onCertificate: () => void; onRate: () => void;
}) {
  const nx = nextModule(c);
  const done = isDone(c.status);
  const mins = courseMinutes(c);
  return (
    <div className="fade-up space-y-6">
      <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-[13px] font-bold text-sap-muted hover:text-plum"><I.ArrowLeft size={15} /> Back</button>

      <Cover c={c} className="min-h-[260px] shadow-lift" rounded="rounded-3xl">
        <div className="flex h-full min-h-[260px] flex-col justify-end bg-gradient-to-t from-black/70 via-black/30 to-transparent p-6 text-white sm:p-9">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider backdrop-blur">{c.category || 'Course'}</span>
            {c.cycle && <span className="flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-plum"><I.Shield size={12} /> Mandatory · {c.cycle}</span>}
            {c.level && <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold backdrop-blur">{c.level}</span>}
          </div>
          <h1 className="mt-3 max-w-3xl font-display text-[28px] font-extrabold leading-[1.1] tracking-tight sm:text-[40px]">{c.title}</h1>
          {c.description && <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-white/85">{c.description}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-semibold text-white/90">
            <span className="flex items-center gap-1.5"><I.Layers size={15} /> {c.total} modules</span>
            {mins > 0 && <span className="flex items-center gap-1.5"><I.Clock size={15} /> {mins} min</span>}
            {c.rating && c.rating.n > 0 && <span className="flex items-center gap-1.5"><Stars value={c.rating.avg} size={14} /> {c.rating.avg.toFixed(1)} ({c.rating.n})</span>}
            <DueText c={c} light />
          </div>
        </div>
      </Cover>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {c.objectives.length > 0 && (
            <section className="glass rounded-3xl p-6">
              <h2 className="font-display text-[17px] font-extrabold">What you&apos;ll learn</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {c.objectives.map((o, i) => <li key={i} className="flex gap-2.5 text-[14px] leading-snug"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700"><I.Check size={12} /></span>{o}</li>)}
              </ul>
            </section>
          )}

          <section className="glass rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[17px] font-extrabold">Course content</h2>
              <span className="text-[12.5px] font-semibold text-sap-muted">{c.done} of {c.total} complete{c.sequential && c.total > 1 ? ' · in order' : ''}</span>
            </div>
            <ol className="relative mt-5 space-y-3">
              <span className="absolute bottom-6 left-[19px] top-6 w-0.5 bg-sap-line" aria-hidden="true" />
              {c.modules.map((m, i) => {
                const md = isDone(m.status);
                const isNext = nx?.id === m.id;
                const meta = TYPE_META[m.type] || TYPE_META.scorm;
                return (
                  <li key={m.id} className="relative flex gap-4">
                    <span className={`relative z-[1] grid h-10 w-10 shrink-0 place-items-center rounded-full text-[13px] font-extrabold ring-4 ring-white ${md ? 'bg-emerald-500 text-white' : m.locked ? 'bg-slate-200 text-slate-400' : isNext ? 'bg-plum text-white shadow-glow' : 'bg-sap-head text-sap-ink'}`}>
                      {md ? <I.Check size={17} /> : m.locked ? <I.Lock size={14} /> : i + 1}
                    </span>
                    <div className={`flex min-w-0 flex-1 flex-wrap items-center gap-3 rounded-2xl border p-3.5 transition ${isNext ? 'border-plum/40 bg-plum-soft/50 shadow-sm' : 'border-sap-line bg-white'} ${m.locked ? 'opacity-60' : 'hover:border-plum/30'}`}>
                      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${meta.cls}`}><TypeIcon type={m.type} size={18} /></span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-bold leading-snug">{m.title}</p>
                        <p className="mt-0.5 flex flex-wrap gap-x-2 text-[12px] text-sap-muted">
                          <span>{meta.label}</span>
                          {m.durationMin ? <span>· {m.durationMin} min</span> : null}
                          {m.score !== null && m.score !== undefined && md ? <span>· Score {Math.round(Number(m.score))}%</span> : null}
                          {m.totalSec > 0 ? <span>· {fmtDuration(m.totalSec)} spent</span> : null}
                          {m.locked && <span>· Unlocks after module {i}</span>}
                        </p>
                        {m.description && <p className="mt-1 line-clamp-2 text-[12.5px] text-sap-muted">{m.description}</p>}
                      </div>
                      <span className="hidden sm:block"><ModuleChip status={m.status} /></span>
                      <Button size="sm" variant={isNext ? 'primary' : 'secondary'} disabled={m.locked} onClick={() => onStart(m)}>
                        {m.locked ? 'Locked' : md ? 'Review' : m.status === 'not_attempted' ? meta.verb : 'Resume'}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className="glass rounded-3xl p-6 text-center">
            <div className="mx-auto w-fit"><Ring value={c.pct} size={120} stroke={11} color={done ? '#10B981' : '#4F46E5'} sub="complete" /></div>
            <div className="mt-3 flex justify-center"><StatusChip status={c.status} /></div>
            <div className="mt-4"><Progress value={c.pct} tone={done ? 'green' : 'plum'} /></div>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-left">
              {[['Time spent', fmtDuration(c.totalSec)], ['Score', c.score !== null ? `${Math.round(Number(c.score))}%` : '—'], ['Assigned', fmtDate(c.assignedAt)], ['Due', c.due ? fmtDate(c.due) : 'No due date']].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-sap-head px-3 py-2"><dt className="text-[10.5px] font-bold uppercase tracking-wide text-sap-muted">{k}</dt><dd className="text-[13px] font-extrabold">{v}</dd></div>
              ))}
            </dl>
            {c.certificate ? (
              <Button variant="success" size="lg" className="mt-5 w-full" onClick={onCertificate}><I.Award size={16} /> Download certificate</Button>
            ) : nx ? (
              <Button variant="primary" size="lg" className="mt-5 w-full" onClick={() => onStart(nx)}><I.Play size={15} /> {c.status === 'not_started' ? 'Start course' : 'Continue'}</Button>
            ) : null}
          </section>
          {c.status !== 'not_started' && (
            <section className="glass rounded-3xl p-5">
              <p className="text-[13px] font-extrabold">{c.myRating ? 'Your rating' : 'How is this course?'}</p>
              {c.myRating ? (
                <div className="mt-2"><Stars value={c.myRating.stars} size={18} />{c.myRating.comment && <p className="mt-2 text-[12.5px] italic text-sap-muted">&ldquo;{c.myRating.comment}&rdquo;</p>}<button type="button" onClick={onRate} className="mt-2 text-[12px] font-bold text-plum hover:underline">Edit</button></div>
              ) : <Button className="mt-3 w-full" onClick={onRate}><I.Star size={14} /> Rate this course</Button>}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
