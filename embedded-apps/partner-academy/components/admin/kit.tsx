'use client';
import { Fragment, useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import * as I from '../icons';
import { Button, Chip, Modal, Toggle } from '../ui';
import type { Block, LessonContent, Module, ModuleType, QuizContent } from '@/lib/types';

/** Visual identity of each module type. */
export const TYPE_META: Record<ModuleType, { label: string; icon: ComponentType<{ size?: number }>; cls: string; tone: 'indigo' | 'red' | 'amber' | 'green' | 'violet' }> = {
  scorm: { label: 'SCORM', icon: I.Package, cls: 'bg-indigo-50 text-indigo-600', tone: 'indigo' },
  video: { label: 'Video', icon: I.Video, cls: 'bg-rose-50 text-rose-600', tone: 'red' },
  pdf: { label: 'PDF', icon: I.FileText, cls: 'bg-amber-50 text-amber-600', tone: 'amber' },
  lesson: { label: 'Lesson', icon: I.BookOpen, cls: 'bg-emerald-50 text-emerald-600', tone: 'green' },
  quiz: { label: 'Quiz', icon: I.Help, cls: 'bg-violet-50 text-violet-600', tone: 'violet' },
};
export function TypeIcon({ type, size = 36 }: { type: ModuleType; size?: number }) {
  const m = TYPE_META[type] || TYPE_META.scorm;
  const Ic = m.icon;
  return <span className={`grid shrink-0 place-items-center rounded-xl ${m.cls}`} style={{ width: size, height: size }}><Ic size={Math.round(size * 0.45)} /></span>;
}
export function TypeChip({ m }: { m: Pick<Module, 'type' | 'version'> }) {
  const meta = TYPE_META[m.type] || TYPE_META.scorm;
  return <Chip tone={meta.tone}>{m.type === 'scorm' && m.version ? `SCORM ${m.version}` : meta.label}</Chip>;
}

export function Stars({ value, size = 13, className = '' }: { value: number; size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = Math.max(0, Math.min(1, value - n + 1));
        return (
          <span key={n} className="relative inline-block" style={{ width: size, height: size }}>
            <span className="absolute inset-0 text-slate-300"><I.Star size={size} /></span>
            <span className="absolute inset-0 overflow-hidden text-amber-400" style={{ width: `${fill * 100}%` }}><I.Star size={size} fill="currentColor" /></span>
          </span>
        );
      })}
    </span>
  );
}

/** **bold** only. */
export function Rich({ text }: { text: string }) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
  return <>{parts.map((p, i) => (p.startsWith('**') && p.endsWith('**') && p.length > 4 ? <b key={i} className="font-bold text-sap-ink">{p.slice(2, -2)}</b> : <Fragment key={i}>{p}</Fragment>))}</>;
}

const CALLOUT = {
  info: { cls: 'border-sky-200 bg-sky-50 text-sky-900', icon: I.Info, label: 'Note' },
  tip: { cls: 'border-emerald-200 bg-emerald-50 text-emerald-900', icon: I.Lightbulb, label: 'Tip' },
  warn: { cls: 'border-amber-200 bg-amber-50 text-amber-900', icon: I.Alert, label: 'Watch out' },
} as const;

/** One lesson block, styled like the learner's reading page. */
export function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case 'h': return <h3 className="mt-2 font-display text-[20px] font-extrabold leading-snug text-sap-ink">{b.text || <span className="text-slate-300">Heading</span>}</h3>;
    case 'p': return <p className="text-[15px] leading-[1.75] text-slate-700">{b.text ? <Rich text={b.text} /> : <span className="text-slate-300">Paragraph text…</span>}</p>;
    case 'list': {
      const Tag = b.ordered ? 'ol' : 'ul';
      return (
        <Tag className={`space-y-1.5 pl-1 text-[15px] leading-relaxed text-slate-700 ${b.ordered ? 'list-decimal pl-6' : ''}`}>
          {b.items.map((it, i) => (
            <li key={i} className={b.ordered ? 'pl-1' : 'flex gap-2.5'}>
              {!b.ordered && <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-plum" />}
              <span><Rich text={it} /></span>
            </li>
          ))}
        </Tag>
      );
    }
    case 'callout': {
      const c = CALLOUT[b.tone] || CALLOUT.info;
      const Ic = c.icon;
      return (
        <div className={`flex gap-3 rounded-2xl border px-4 py-3.5 ${c.cls}`}>
          <span className="mt-0.5 shrink-0"><Ic size={18} /></span>
          <div className="min-w-0 text-[14px] leading-relaxed"><p className="font-bold">{b.title || c.label}</p><p className="mt-0.5"><Rich text={b.text} /></p></div>
        </div>
      );
    }
    case 'quote':
      return (
        <figure className="relative rounded-2xl bg-gradient-to-br from-plum-soft to-white px-6 py-5">
          <span className="absolute left-4 top-3 text-plum/20"><I.Quote size={30} /></span>
          <blockquote className="relative pl-8 font-display text-[17px] font-semibold italic leading-relaxed text-plum-deep">{b.text}</blockquote>
          {b.by && <figcaption className="mt-2 pl-8 text-[12.5px] font-bold text-sap-muted">— {b.by}</figcaption>}
        </figure>
      );
    case 'keypoints':
      return (
        <div className="rounded-2xl bg-gradient-to-br from-[#1E2470] to-[#4B2DB1] p-5 text-white shadow-lift">
          <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-orange-300"><I.Target2 size={14} /> {b.title || 'Key points'}</p>
          <ul className="mt-3 space-y-2">
            {b.items.map((it, i) => <li key={i} className="flex gap-2.5 text-[14px] leading-relaxed"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/15"><I.Check size={12} /></span><span><Rich text={it} /></span></li>)}
          </ul>
        </div>
      );
    case 'divider': return <hr className="my-2 border-t-2 border-dashed border-sap-line" />;
    default: return null;
  }
}

export function LessonView({ title, description, minutes, content }: { title: string; description?: string | null; minutes?: number | null; content: LessonContent }) {
  return (
    <article className="mx-auto max-w-2xl">
      <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-emerald-600"><I.BookOpen size={13} /> Lesson{minutes ? ` · ${minutes} min read` : ''}</p>
      <h2 className="mt-1 font-display text-[28px] font-extrabold leading-tight text-sap-ink">{title || <span className="text-slate-300">Lesson title</span>}</h2>
      {description && <p className="mt-2 text-[15px] leading-relaxed text-sap-muted">{description}</p>}
      <div className="mt-6 space-y-5">{content.blocks.map((b, i) => <BlockView key={i} b={b} />)}</div>
      {!content.blocks.length && <p className="mt-8 rounded-2xl border-2 border-dashed border-sap-line px-6 py-10 text-center text-[13px] text-sap-muted">Add blocks on the left to build the lesson.</p>}
    </article>
  );
}

export function QuizView({ title, content, showAnswers }: { title: string; content: QuizContent; showAnswers: boolean }) {
  return (
    <div className="mx-auto max-w-2xl">
      <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-violet-600"><I.Help size={13} /> Quiz · {content.questions.length} question{content.questions.length === 1 ? '' : 's'} · pass mark {content.passMark}%</p>
      <h2 className="mt-1 font-display text-[26px] font-extrabold leading-tight">{title || <span className="text-slate-300">Quiz title</span>}</h2>
      <div className="mt-2 flex flex-wrap gap-2 text-[11.5px]">
        <Chip tone="slate">{content.attempts ? `${content.attempts} attempt${content.attempts === 1 ? '' : 's'}` : 'Unlimited attempts'}</Chip>
        {content.timeLimitMin ? <Chip tone="amber">{content.timeLimitMin} min time limit</Chip> : null}
        {content.shuffle && <Chip tone="sky">Shuffled</Chip>}
        <Chip tone={content.showAnswers ? 'green' : 'slate'}>{content.showAnswers ? 'Answers shown after submit' : 'Answers hidden'}</Chip>
      </div>
      <ol className="mt-6 space-y-4">
        {content.questions.map((q, i) => (
          <li key={q.id} className="rounded-2xl border border-sap-line bg-white p-4 shadow-sm">
            <p className="text-[11px] font-extrabold uppercase tracking-wide text-sap-muted">Question {i + 1} · {q.type === 'multi' ? 'Choose all that apply' : q.type === 'truefalse' ? 'True or false' : 'Choose one'}</p>
            <p className="mt-1 text-[15px] font-bold leading-snug text-sap-ink">{q.text || <span className="text-slate-300">Question text</span>}</p>
            <ul className="mt-3 space-y-2">
              {q.options.map((o) => {
                const ok = showAnswers && q.correct.includes(o.id);
                return (
                  <li key={o.id} className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-[14px] ${ok ? 'border-emerald-300 bg-emerald-50 font-semibold text-emerald-900' : 'border-sap-line'}`}>
                    <span className={`grid h-5 w-5 shrink-0 place-items-center border-2 ${q.type === 'multi' ? 'rounded-md' : 'rounded-full'} ${ok ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300'}`}>{ok && <I.Check size={12} />}</span>
                    {o.text || <span className="text-slate-300">Option</span>}
                  </li>
                );
              })}
            </ul>
            {showAnswers && q.explanation && <p className="mt-3 flex gap-2 rounded-xl bg-plum-soft/70 px-3 py-2.5 text-[13px] text-plum-deep"><I.Lightbulb size={15} className="mt-0.5 shrink-0" /><span>{q.explanation}</span></p>}
          </li>
        ))}
      </ol>
      {!content.questions.length && <p className="mt-8 rounded-2xl border-2 border-dashed border-sap-line px-6 py-10 text-center text-[13px] text-sap-muted">No questions yet.</p>}
    </div>
  );
}

/** Admin preview of a lesson or quiz (no tracking). */
export function NativePreview({ module, onClose }: { module: Module; onClose: () => void }) {
  const [answers, setAnswers] = useState(false);
  const isQuiz = module.type === 'quiz';
  return (
    <Modal title={<span className="flex items-center gap-2"><TypeIcon type={module.type} size={28} /> Preview · {module.title}</span>} sub="As learners see it. Nothing is recorded." onClose={onClose} width="max-w-4xl"
      footer={<>{isQuiz && <div className="mr-auto"><Toggle checked={answers} onChange={setAnswers} label="Show correct answers" /></div>}<Button variant="primary" onClick={onClose}>Close preview</Button></>}>
      <div className="bg-[#FAFBFE] px-1 py-4">
        {module.content
          ? isQuiz ? <QuizView title={module.title} content={module.content as QuizContent} showAnswers={answers} />
            : <LessonView title={module.title} description={module.description} minutes={module.durationMin} content={module.content as LessonContent} />
          : <p className="text-center text-[13px] text-sap-muted">This module has no content yet.</p>}
      </div>
    </Modal>
  );
}

/** Dropdown menu anchored to a trigger. */
export function Menu({ trigger, items, align = 'right', width = 'w-72' }: { trigger: (open: () => void, isOpen: boolean) => ReactNode; items: { label: string; hint?: string; icon?: ReactNode; onClick: () => void; disabled?: boolean }[]; align?: 'left' | 'right'; width?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', h);
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      {trigger(() => setOpen((o) => !o), open)}
      {open && (
        <div role="menu" className={`pop-in absolute top-full z-40 mt-2 ${width} overflow-hidden rounded-2xl bg-white p-1.5 shadow-pop ring-1 ring-sap-line ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {items.map((it) => (
            <button key={it.label} type="button" role="menuitem" disabled={it.disabled} onClick={() => { setOpen(false); it.onClick(); }}
              className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-sap-head disabled:opacity-40">
              {it.icon && <span className="mt-0.5 shrink-0">{it.icon}</span>}
              <span className="min-w-0"><span className="block text-[13px] font-bold text-sap-ink">{it.label}</span>{it.hint && <span className="block text-[11.5px] text-sap-muted">{it.hint}</span>}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Small numbered section heading for editors. */
export function SectionLabel({ children }: { children: ReactNode }) {
  return <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-sap-muted">{children}</p>;
}

/** crypto-random short id for questions / options (VAPT: no Math.random). */
export function rid(prefix = '') {
  const a = new Uint32Array(2);
  crypto.getRandomValues(a);
  return `${prefix}${a[0].toString(36)}${a[1].toString(36)}`.slice(0, 12);
}
