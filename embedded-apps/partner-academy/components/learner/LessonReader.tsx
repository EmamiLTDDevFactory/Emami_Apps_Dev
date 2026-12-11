'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as I from '../icons';
import { Banner, Button, Skeleton } from '../ui';
import { completeModule, errText, learnerContent } from '@/lib/api';
import { isDone } from '@/lib/format';
import type { Block, MyCourse, MyModule } from '@/lib/types';
import { LessonBlocks, type Auth } from './common';

/** Full-screen lesson reader: reading progress, estimated time, mark complete, go to the next module. */
export default function LessonReader({ course, module, auth, onClose, onNext }: {
  course: MyCourse; module: MyModule; auth: Auth;
  onClose: (changed: boolean, courseDone: string[]) => void; onNext?: (next: MyModule) => void;
}) {
  const [data, setData] = useState<{ title: string; blocks: Block[]; preview: boolean } | null>(null);
  const [err, setErr] = useState('');
  const [pct, setPct] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(isDone(module.status));
  const [courseDone, setCourseDone] = useState<string[]>([]);
  const changed = useRef(false);
  const started = useRef(Date.now());
  const scroller = useRef<HTMLDivElement>(null);
  const idx = course.modules.findIndex((m) => m.id === module.id);
  const next = course.modules[idx + 1];

  useEffect(() => {
    learnerContent(course.courseId, module.id, auth).then((r) => {
      if (r.type !== 'lesson') throw new Error('This module is not a lesson.');
      setData(r); changed.current = true;
    }).catch((e) => setErr(errText(e)));
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [course.courseId, module.id, auth]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const on = () => setPct(el.scrollHeight <= el.clientHeight ? 100 : Math.round((el.scrollTop / (el.scrollHeight - el.clientHeight)) * 100));
    on();
    el.addEventListener('scroll', on, { passive: true });
    return () => el.removeEventListener('scroll', on);
  }, [data]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(changed.current, courseDone); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose, courseDone]);

  const words = data ? data.blocks.reduce((a, b) => a + JSON.stringify(b).split(/\s+/).length, 0) : 0;
  const mins = Math.max(1, Math.round(words / 200));

  const complete = async () => {
    setBusy(true);
    try {
      const r = await completeModule(course.courseId, module.id, Math.round((Date.now() - started.current) / 1000), auth);
      changed.current = true;
      setDone(true);
      setCourseDone(r.courseDone || []);
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };

  return createPortal(
    <div className="fixed inset-0 z-[70] flex flex-col bg-[#FBFBFE]">
      <div className="shrink-0 border-b border-sap-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2.5">
          <button type="button" onClick={() => onClose(changed.current, courseDone)} className="rounded-xl p-2 text-sap-muted hover:bg-sap-head hover:text-sap-ink" aria-label="Close lesson"><I.ArrowLeft size={18} /></button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11.5px] font-bold uppercase tracking-[0.12em] text-plum">{course.title} · Module {idx + 1} of {course.modules.length}</p>
            <p className="truncate font-display text-[15px] font-extrabold">{module.title}</p>
          </div>
          <span className="hidden items-center gap-1.5 rounded-full bg-sap-head px-3 py-1 text-[12px] font-bold text-sap-muted sm:flex"><I.Clock size={13} /> {mins} min read</span>
          {done ? <span className="chip bg-emerald-50 text-emerald-700"><I.CheckCircle size={12} /> Completed</span> : null}
        </div>
        <div className="h-1 bg-slate-100"><div className="h-full bg-gradient-to-r from-orange to-[#7C3AED] transition-[width] duration-150" style={{ width: `${pct}%` }} /></div>
      </div>

      <div ref={scroller} className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        <article className="mx-auto max-w-3xl px-5 pb-24 pt-10 sm:px-8">
          {err && <Banner tone="error">{err}</Banner>}
          {!data && !err && <div className="space-y-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-5" /><Skeleton className="h-5" /><Skeleton className="h-5 w-4/5" /><Skeleton className="h-40" /></div>}
          {data && (
            <>
              <p className="text-[12px] font-extrabold uppercase tracking-[0.18em] text-orange">Lesson {idx + 1}</p>
              <h1 className="mt-2 font-display text-[30px] font-extrabold leading-[1.15] tracking-tight text-sap-ink sm:text-[38px]">{data.title}</h1>
              {module.description && <p className="mt-3 text-[17px] leading-relaxed text-sap-muted">{module.description}</p>}
              <div className="my-8 h-px bg-gradient-to-r from-plum/30 via-orange/30 to-transparent" />
              <LessonBlocks blocks={data.blocks} />

              <div className="mt-14 overflow-hidden rounded-3xl border border-sap-line bg-white p-6 text-center shadow-card sm:p-8">
                {done ? (
                  <>
                    <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"><I.CheckCircle size={30} /></span>
                    <h3 className="mt-3 font-display text-[20px] font-extrabold">{data.preview ? 'End of lesson (preview)' : 'Lesson complete'}</h3>
                    <p className="mt-1 text-[14px] text-sap-muted">{courseDone.length ? `You have completed ${courseDone.join(', ')}!` : next ? `Up next: ${next.title}` : 'You have reached the end of this course.'}</p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                      <Button onClick={() => onClose(changed.current, courseDone)}>Back to course</Button>
                      {next && !courseDone.length && onNext && <Button variant="primary" size="lg" onClick={() => onNext(next)}>Continue <I.ArrowRight size={15} /></Button>}
                    </div>
                  </>
                ) : (
                  <>
                    <p className="font-display text-[18px] font-extrabold">Finished reading?</p>
                    <p className="mt-1 text-[13.5px] text-sap-muted">Mark this lesson complete to record your progress{next ? ' and unlock the next module' : ''}.</p>
                    <Button className="mt-5" variant="primary" size="lg" busy={busy} onClick={() => void complete()}><I.CheckCircle size={16} /> Mark as complete</Button>
                  </>
                )}
              </div>
            </>
          )}
        </article>
      </div>
    </div>,
    document.body,
  );
}
