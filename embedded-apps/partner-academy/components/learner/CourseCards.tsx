'use client';
import * as I from '../icons';
import { Button, Progress } from '../ui';
import { isDone } from '@/lib/format';
import type { CatalogCourse, MyCourse } from '@/lib/types';
import { Cover, DueText, Stars, courseMinutes, nextModule } from './common';

/** Course card for My Courses / Home grids. */
export function CourseCard({ c, onOpen }: { c: MyCourse; onOpen: () => void }) {
  const done = isDone(c.status);
  const mins = courseMinutes(c);
  const nx = nextModule(c);
  return (
    <article className="group glass card-hover flex cursor-pointer flex-col overflow-hidden rounded-3xl" onClick={onOpen} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') onOpen(); }}>
      <Cover c={c} className="h-40" rounded="rounded-none">
        <div className="flex h-full flex-col justify-between p-4 text-white">
          <div className="flex items-start justify-between gap-2">
            <span className="rounded-full bg-black/25 px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-wider backdrop-blur">{c.category || 'Course'}</span>
            {done ? <span className="flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[10.5px] font-extrabold shadow"><I.CheckCircle size={12} /> Completed</span>
              : c.overdue ? <span className="rounded-full bg-rose-500 px-2.5 py-1 text-[10.5px] font-extrabold shadow">Overdue</span>
                : c.cycle ? <span className="flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10.5px] font-extrabold text-plum shadow"><I.Shield size={11} /> Mandatory</span> : null}
          </div>
          <div className="flex items-center gap-3 text-[11.5px] font-semibold text-white/90">
            <span className="flex items-center gap-1"><I.Layers size={13} /> {c.total} module{c.total === 1 ? '' : 's'}</span>
            {mins > 0 && <span className="flex items-center gap-1"><I.Clock size={13} /> {mins} min</span>}
            {c.level && <span className="flex items-center gap-1"><I.Sliders size={12} /> {c.level}</span>}
          </div>
        </div>
        <span className="absolute bottom-3 right-3 grid h-11 w-11 translate-y-2 place-items-center rounded-full bg-white text-plum opacity-0 shadow-lg transition group-hover:translate-y-0 group-hover:opacity-100"><I.Play size={17} /></span>
      </Cover>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 font-display text-[16px] font-extrabold leading-snug">{c.title}</h3>
        {c.rating && c.rating.n > 0 && <div className="mt-1 flex items-center gap-1.5 text-[11.5px] font-bold text-sap-muted"><Stars value={c.rating.avg} size={12} /> {c.rating.avg.toFixed(1)} <span className="font-semibold">({c.rating.n})</span></div>}
        <div className="mt-auto pt-4">
          <div className="mb-1.5 flex items-center justify-between text-[11.5px] font-semibold text-sap-muted"><span>{c.done} of {c.total} done</span><span className="tabular-nums font-extrabold text-sap-ink">{c.pct}%</span></div>
          <Progress value={c.pct} tone={done ? 'green' : c.overdue ? 'orange' : 'plum'} thin />
          <div className="mt-3 flex items-center justify-between gap-2">
            <DueText c={c} />
            {!done && nx && <span className="truncate text-[11.5px] font-bold text-plum">{c.status === 'not_started' ? 'Start' : 'Continue'} <I.ArrowRight size={12} className="inline" /></span>}
          </div>
        </div>
      </div>
    </article>
  );
}

/** Wide "continue learning" card for the home rail. */
export function ResumeCard({ c, onResume }: { c: MyCourse; onResume: () => void }) {
  const nx = nextModule(c);
  return (
    <article className="glass card-hover flex w-[340px] shrink-0 overflow-hidden rounded-3xl sm:w-[420px]">
      <Cover c={c} className="w-32 shrink-0 sm:w-40" rounded="rounded-none">
        <div className="grid h-full place-items-center"><button type="button" onClick={onResume} aria-label={`Resume ${c.title}`} className="grid h-12 w-12 place-items-center rounded-full bg-white/95 text-plum shadow-lg transition hover:scale-110"><I.Play size={18} /></button></div>
      </Cover>
      <div className="flex min-w-0 flex-1 flex-col p-4">
        <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-orange">{c.status === 'not_started' ? 'Up next' : 'Continue'}</p>
        <h3 className="mt-0.5 line-clamp-2 font-display text-[15px] font-extrabold leading-snug">{c.title}</h3>
        {nx && <p className="mt-1 truncate text-[12px] text-sap-muted">Module {c.modules.indexOf(nx) + 1}: {nx.title}</p>}
        <div className="mt-auto pt-3">
          <div className="flex items-center gap-2"><Progress value={c.pct} thin /><span className="text-[11.5px] font-extrabold tabular-nums">{c.pct}%</span></div>
          <div className="mt-2"><DueText c={c} /></div>
        </div>
      </div>
    </article>
  );
}

/** Catalog card (courses open for self-enrolment). */
export function CatalogCard({ c, onOpen }: { c: CatalogCourse; onOpen: () => void }) {
  return (
    <article className="group glass card-hover flex cursor-pointer flex-col overflow-hidden rounded-3xl" onClick={onOpen} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') onOpen(); }}>
      <Cover c={c} className="h-36" rounded="rounded-none">
        <div className="flex h-full flex-col justify-between p-4 text-white">
          <span className="w-fit rounded-full bg-black/25 px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-wider backdrop-blur">{c.category || 'Course'}</span>
          <div className="flex items-center gap-3 text-[11.5px] font-semibold text-white/90">
            <span className="flex items-center gap-1"><I.Layers size={13} /> {c.modules.length} modules</span>
            {c.durationMin > 0 && <span className="flex items-center gap-1"><I.Clock size={13} /> {c.durationMin} min</span>}
          </div>
        </div>
      </Cover>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 font-display text-[15.5px] font-extrabold leading-snug">{c.title}</h3>
        {c.description && <p className="mt-1 line-clamp-2 text-[12.5px] text-sap-muted">{c.description}</p>}
        <div className="mt-auto flex items-center gap-2 pt-4 text-[11.5px] font-semibold text-sap-muted">
          {c.rating && c.rating.n > 0 ? <><Stars value={c.rating.avg} size={12} /> {c.rating.avg.toFixed(1)}</> : <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">New</span>}
          {c.level && <span>· {c.level}</span>}
          <span className="ml-auto">{c.enrolled} learner{c.enrolled === 1 ? '' : 's'}</span>
        </div>
        <Button variant="secondary" className="mt-3 w-full group-hover:border-plum group-hover:text-plum">View course</Button>
      </div>
    </article>
  );
}
