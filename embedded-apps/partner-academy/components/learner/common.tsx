'use client';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import * as I from '../icons';
import { Button, Modal, useUi } from '../ui';
import { coverUrl, errText, rateCourse } from '@/lib/api';
import { colorOf, fmtDate, isDone } from '@/lib/format';
import type { Block, ModuleType, MyCourse } from '@/lib/types';

export type Auth = 'learner' | { bearer: string };

/** Visual meta per module type. */
export const TYPE_META: Record<ModuleType, { label: string; icon: (p: { size?: number }) => ReactNode; cls: string; verb: string }> = {
  scorm: { label: 'Interactive', icon: I.Package, cls: 'bg-indigo-50 text-indigo-600', verb: 'Open' },
  video: { label: 'Video', icon: I.PlayCircle, cls: 'bg-rose-50 text-rose-600', verb: 'Watch' },
  pdf: { label: 'Document', icon: I.FileText, cls: 'bg-sky-50 text-sky-600', verb: 'Read' },
  lesson: { label: 'Lesson', icon: I.BookOpen, cls: 'bg-emerald-50 text-emerald-600', verb: 'Read' },
  quiz: { label: 'Assessment', icon: I.Help, cls: 'bg-amber-50 text-amber-600', verb: 'Take' },
};
export function TypeIcon({ type, size = 16 }: { type: ModuleType; size?: number }) {
  const Ic = (TYPE_META[type] || TYPE_META.scorm).icon;
  return <Ic size={size} />;
}

/** Deterministic hash for generative cover art. */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Course cover: the uploaded image, else generative art in the course colour. */
export function Cover({ c, className = '', children, rounded = 'rounded-2xl' }: { c: { title: string; color: string | null; cover: string | null; category?: string | null }; className?: string; children?: ReactNode; rounded?: string }) {
  const col = colorOf(c.color);
  const [broken, setBroken] = useState(false);
  const h = hash(c.title);
  const shapes = useMemo(() => Array.from({ length: 6 }, (_, i) => {
    const v = (h >> (i * 5)) & 31;
    return { x: (v * 13 + i * 37) % 100, y: ((v * 7 + i * 53) % 100), r: 10 + ((v * 3 + i * 11) % 28), o: 0.08 + ((v % 5) / 40) };
  }), [h]);
  const src = c.cover && !broken ? coverUrl(c.cover) : '';
  return (
    <div className={`relative overflow-hidden ${rounded} ${className}`} style={{ background: `linear-gradient(135deg, ${col.from}, ${col.to})` }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" onError={() => setBroken(true)} />
      ) : (
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {shapes.map((s, i) => (i % 2
            ? <circle key={i} cx={s.x} cy={s.y * 0.6} r={s.r * 0.6} fill="white" opacity={s.o} />
            : <rect key={i} x={s.x - s.r / 2} y={s.y * 0.6 - s.r / 2} width={s.r} height={s.r} rx={s.r / 4} fill="white" opacity={s.o * 0.8} transform={`rotate(${(s.x + s.y) % 90} ${s.x} ${s.y * 0.6})`} />))}
          <path d={`M0 ${40 + (h % 12)} Q 30 ${25 + (h % 20)} 60 ${42 - (h % 9)} T 100 ${30 + (h % 15)} V60 H0Z`} fill="white" opacity="0.10" />
        </svg>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" />
      <div className="relative h-full">{children}</div>
    </div>
  );
}

export function Stars({ value, size = 14, className = '' }: { value: number; size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <I.Star size={size} className="absolute inset-0 text-amber-300" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}><I.Star size={size} className="fill-amber-400 text-amber-400" /></span>
          </span>
        );
      })}
    </span>
  );
}

export function DueText({ c, light }: { c: MyCourse; light?: boolean }) {
  const mut = light ? 'text-white/80' : 'text-sap-muted';
  if (isDone(c.status)) return <span className={`flex items-center gap-1 text-[12px] font-bold ${light ? 'text-emerald-200' : 'text-emerald-600'}`}><I.CheckCircle size={13} /> Completed {fmtDate(c.completedAt)}</span>;
  if (!c.due) return <span className={`text-[12px] ${mut}`}>{c.selfEnrolled ? 'Self-paced' : 'No due date'}</span>;
  if (c.overdue) return <span className={`flex items-center gap-1 text-[12px] font-bold ${light ? 'text-rose-200' : 'text-rose-600'}`}><I.Alert size={13} /> Overdue by {-(c.daysLeft || 0)} day{c.daysLeft === -1 ? '' : 's'}</span>;
  const d = c.daysLeft ?? 0;
  return <span className={`flex items-center gap-1 text-[12px] font-bold ${d <= 3 ? (light ? 'text-amber-200' : 'text-amber-600') : mut}`}><I.Calendar size={13} /> {d === 0 ? 'Due today' : `Due in ${d} day${d === 1 ? '' : 's'}`}</span>;
}

export const courseMinutes = (c: MyCourse) => c.modules.reduce((a, m) => a + (m.durationMin || 0), 0);
export const nextModule = (c: MyCourse) => c.modules.find((m) => !isDone(m.status) && !m.locked) || null;

/** Inline text with **bold** only (no HTML). */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return <>{parts.map((p, i) => (p.startsWith('**') && p.endsWith('**') ? <strong key={i} className="font-extrabold text-sap-ink">{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>))}</>;
}

/** Lesson blocks rendered as a premium reading page (shared by the learner reader and admin preview). */
export function LessonBlocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="lesson space-y-5">
      {blocks.map((b, i) => {
        switch (b.t) {
          case 'h': return <h2 key={i} className="pt-3 font-display text-[22px] font-extrabold leading-tight tracking-tight text-sap-ink sm:text-[25px]">{b.text}</h2>;
          case 'p': return <p key={i} className="text-[16px] leading-[1.8] text-[#2B3150]"><Rich text={b.text} /></p>;
          case 'list': {
            const L = b.ordered ? 'ol' : 'ul';
            return (
              <L key={i} className="space-y-2.5">
                {b.items.map((it, j) => (
                  <li key={j} className="flex gap-3 text-[16px] leading-[1.7] text-[#2B3150]">
                    <span className={`mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-extrabold ${b.ordered ? 'bg-plum text-white' : 'bg-plum-soft text-plum'}`}>{b.ordered ? j + 1 : <I.Check size={12} />}</span>
                    <span><Rich text={it} /></span>
                  </li>
                ))}
              </L>
            );
          }
          case 'callout': {
            const t = { info: { cls: 'border-sky-200 bg-sky-50 text-sky-950', ic: <I.Info size={18} className="text-sky-600" />, def: 'Good to know' }, tip: { cls: 'border-emerald-200 bg-emerald-50 text-emerald-950', ic: <I.Lightbulb size={18} className="text-emerald-600" />, def: 'Tip' }, warn: { cls: 'border-amber-200 bg-amber-50 text-amber-950', ic: <I.Alert size={18} className="text-amber-600" />, def: 'Watch out' } }[b.tone] || { cls: 'border-sky-200 bg-sky-50', ic: <I.Info size={18} />, def: 'Note' };
            return (
              <div key={i} className={`flex gap-3 rounded-2xl border p-4 sm:p-5 ${t.cls}`}>
                <span className="mt-0.5 shrink-0">{t.ic}</span>
                <div><p className="text-[13px] font-extrabold uppercase tracking-wide">{b.title || t.def}</p><p className="mt-1 text-[15px] leading-relaxed"><Rich text={b.text} /></p></div>
              </div>
            );
          }
          case 'quote': return (
            <figure key={i} className="relative rounded-2xl bg-gradient-to-br from-plum-soft to-white p-6 ring-1 ring-plum/10">
              <I.Quote size={28} className="absolute left-4 top-4 text-plum/15" />
              <blockquote className="relative pl-6 font-display text-[18px] font-bold italic leading-relaxed text-plum-deep">{b.text}</blockquote>
              {b.by && <figcaption className="mt-2 pl-6 text-[13px] font-semibold text-sap-muted">— {b.by}</figcaption>}
            </figure>
          );
          case 'keypoints': return (
            <div key={i} className="rounded-2xl bg-gradient-to-br from-[#1E2470] to-[#4B2DB1] p-5 text-white shadow-lift sm:p-6">
              <p className="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.16em] text-orange-300"><I.Target2 size={15} /> {b.title || 'Key takeaways'}</p>
              <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {b.items.map((it, j) => <li key={j} className="flex gap-2.5 rounded-xl bg-white/10 p-3 text-[14px] leading-snug ring-1 ring-white/10"><I.CheckCircle size={16} className="mt-0.5 shrink-0 text-emerald-300" /><span><Rich text={it} /></span></li>)}
              </ul>
            </div>
          );
          case 'divider': return <div key={i} className="flex items-center gap-3 py-2"><span className="h-px flex-1 bg-sap-line" /><span className="h-1.5 w-1.5 rounded-full bg-plum/40" /><span className="h-px flex-1 bg-sap-line" /></div>;
          default: return null;
        }
      })}
    </div>
  );
}

/** Confetti burst (pure CSS, no library). */
export function Confetti({ pieces = 90 }: { pieces?: number }) {
  const [on, setOn] = useState(true);
  useEffect(() => { const t = setTimeout(() => setOn(false), 4200); return () => clearTimeout(t); }, []);
  const bits = useMemo(() => Array.from({ length: pieces }, (_, i) => {
    const h = hash(`c${i}`);
    return { left: h % 100, delay: (h >> 7) % 900, dur: 2400 + ((h >> 11) % 1600), size: 6 + ((h >> 3) % 7), color: ['#F97316', '#6366F1', '#10B981', '#F43F5E', '#FBBF24', '#0EA5E9', '#A855F7'][h % 7], rot: h % 360, round: h % 3 === 0 };
  }), [pieces]);
  if (!on || typeof document === 'undefined') return null;
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden" aria-hidden="true">
      {bits.map((b, i) => (
        <span key={i} className="confetti absolute top-[-20px]" style={{ left: `${b.left}%`, width: b.size, height: b.round ? b.size : b.size * 0.45, background: b.color, borderRadius: b.round ? 999 : 2, animationDelay: `${b.delay}ms`, animationDuration: `${b.dur}ms`, transform: `rotate(${b.rot}deg)` }} />
      ))}
    </div>,
    document.body,
  );
}

export function RateModal({ course, auth, onClose, onSaved }: { course: MyCourse; auth: Auth; onClose: () => void; onSaved: () => void }) {
  const { toast } = useUi();
  const [stars, setStars] = useState(course.myRating?.stars || 0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState(course.myRating?.comment || '');
  const [busy, setBusy] = useState(false);
  const words = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];
  return (
    <Modal title="Rate this course" sub={course.title} onClose={onClose} width="max-w-md"
      footer={<><Button onClick={onClose}>Later</Button><Button variant="primary" busy={busy} disabled={!stars} onClick={async () => {
        setBusy(true);
        try { await rateCourse(course.courseId, stars, comment.trim(), auth); toast('Thank you for your feedback'); onSaved(); onClose(); } catch (e) { toast(errText(e), 'error'); } finally { setBusy(false); }
      }}>Submit</Button></>}>
      <div className="text-center">
        <div className="flex justify-center gap-1.5" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((i) => (
            <button key={i} type="button" aria-label={`${i} star${i === 1 ? '' : 's'}`} onMouseEnter={() => setHover(i)} onClick={() => setStars(i)} className="rounded-lg p-1 transition hover:scale-110">
              <I.Star size={34} className={(hover || stars) >= i ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
            </button>
          ))}
        </div>
        <p className="mt-1 h-5 text-[13px] font-bold text-amber-600">{words[hover || stars]}</p>
      </div>
      <textarea rows={3} className="field mt-4" maxLength={1000} placeholder="What did you find useful? What could be better? (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
    </Modal>
  );
}

export function SectionTitle({ title, sub, right, icon }: { title: string; sub?: ReactNode; right?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1">
        <h2 className="flex items-center gap-2 font-display text-[19px] font-extrabold tracking-tight text-sap-ink">{icon}{title}</h2>
        {sub && <p className="mt-0.5 text-[13px] text-sap-muted">{sub}</p>}
      </div>
      {right}
    </div>
  );
}
