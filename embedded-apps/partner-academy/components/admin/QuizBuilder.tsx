'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as I from '../icons';
import { Banner, Button, Chip, Field, Toggle, useUi } from '../ui';
import { createNativeModule, errText, saveModuleContent } from '@/lib/api';
import type { Module, QuestionType, QuizContent, QuizQuestion } from '@/lib/types';
import { QuizView, SectionLabel, rid } from './kit';
import { useData } from './data';

const TYPES: { id: QuestionType; label: string; hint: string }[] = [
  { id: 'single', label: 'Single choice', hint: 'One correct answer' },
  { id: 'multi', label: 'Multiple choice', hint: 'One or more correct answers' },
  { id: 'truefalse', label: 'True / False', hint: 'Two fixed options' },
];
const tfOptions = () => [{ id: rid('o'), text: 'True' }, { id: rid('o'), text: 'False' }];
const newQuestion = (type: QuestionType = 'single'): QuizQuestion => {
  const options = type === 'truefalse' ? tfOptions() : [{ id: rid('o'), text: '' }, { id: rid('o'), text: '' }, { id: rid('o'), text: '' }];
  return { id: rid('q'), type, text: '', options, correct: [], explanation: '' };
};
const DEFAULT: QuizContent = { passMark: 70, shuffle: true, attempts: 3, showAnswers: true, timeLimitMin: null, questions: [newQuestion()] };

/** Problems that block saving, per question index (-1 = quiz level). */
function validate(title: string, c: QuizContent) {
  const out: { q: number; msg: string }[] = [];
  if (title.trim().length < 3) out.push({ q: -1, msg: 'Give the quiz a title (at least 3 characters).' });
  if (!c.questions.length) out.push({ q: -1, msg: 'Add at least one question.' });
  c.questions.forEach((q, i) => {
    if (!q.text.trim()) out.push({ q: i, msg: 'Write the question.' });
    const filled = q.options.filter((o) => o.text.trim());
    if (filled.length < 2) out.push({ q: i, msg: 'Give at least two options.' });
    if (!q.correct.length) out.push({ q: i, msg: 'Mark the correct answer.' });
    else if (q.type !== 'multi' && q.correct.length > 1) out.push({ q: i, msg: 'Only one answer can be correct for this question type.' });
    if (q.correct.some((id) => !q.options.find((o) => o.id === id)?.text.trim())) out.push({ q: i, msg: 'A correct answer is empty.' });
  });
  return out;
}

export default function QuizBuilder({ module, onClose, onSaved }: { module?: Module | null; onClose: () => void; onSaved?: (id: string) => void }) {
  const d = useData();
  const { toast, confirm } = useUi();
  const init = module?.content as QuizContent | null;
  const [title, setTitle] = useState(module?.title || '');
  const [description, setDescription] = useState(module?.description || '');
  const [minutes, setMinutes] = useState<number | ''>(module?.durationMin ?? '');
  const [c, setC] = useState<QuizContent>(() => (init && init.questions ? JSON.parse(JSON.stringify(init)) as QuizContent : JSON.parse(JSON.stringify(DEFAULT)) as QuizContent));
  const [mode, setMode] = useState<'build' | 'preview'>('build');
  const [answers, setAnswers] = useState(true);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const problems = useMemo(() => validate(title, c), [title, c]);
  const ready = c.questions.length - new Set(problems.filter((p) => p.q >= 0).map((p) => p.q)).size;
  const estMin = Math.max(1, Math.round(c.questions.length * 0.75));
  const original = useMemo(() => JSON.stringify({ t: module?.title || '', c: init || DEFAULT }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify({ t: title, c }) !== original;

  const setQ = (i: number, q: QuizQuestion) => setC((x) => ({ ...x, questions: x.questions.map((y, j) => (j === i ? q : y)) }));
  const moveQ = (i: number, dir: number) => setC((x) => { const n = [...x.questions]; const j = i + dir; if (j < 0 || j >= n.length) return x; [n[i], n[j]] = [n[j], n[i]]; return { ...x, questions: n }; });
  const addQ = (at: number, q: QuizQuestion) => setC((x) => ({ ...x, questions: [...x.questions.slice(0, at), q, ...x.questions.slice(at)] }));

  const asking = useRef(false);
  const close = async () => {
    if (asking.current) return;
    if (dirty) {
      asking.current = true;
      const ok = await confirm({ title: 'Discard changes?', body: 'Your edits to this quiz are not saved.', ok: 'Discard', danger: true });
      asking.current = false;
      if (!ok) return;
    }
    onClose();
  };
  const closeRef = useRef(close);
  closeRef.current = close;
  // Esc closes this editor only (capture phase, so a wizard underneath does not close too)
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); void closeRef.current(); } };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, []);
  const save = async () => {
    setTried(true); setErr('');
    if (problems.length) { setErr(`Fix ${problems.length} issue${problems.length === 1 ? '' : 's'} before saving: ${problems[0].q >= 0 ? `question ${problems[0].q + 1}: ` : ''}${problems[0].msg}`); setMode('build'); return; }
    if (module && !(await confirm({ title: 'Publish the changed quiz?', body: 'Learners who already passed keep their result. New attempts use the updated questions.', ok: 'Save quiz' }))) return;
    setBusy(true);
    try {
      const content: QuizContent = { ...c, questions: c.questions.map((q) => ({ ...q, text: q.text.trim(), explanation: (q.explanation || '').trim(), options: q.options.filter((o) => o.text.trim()).map((o) => ({ ...o, text: o.text.trim() })) })) };
      const body = { title: title.trim(), description: description.trim(), durationMin: minutes === '' ? estMin : Number(minutes), content };
      let id = module?.id;
      if (id) await saveModuleContent(id, body); else id = (await createNativeModule({ type: 'quiz', ...body })).id;
      toast(module ? 'Quiz saved' : 'Quiz created');
      await d.reload();
      onSaved?.(id!);
      onClose();
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col bg-[#F3F5FB]" role="dialog" aria-modal="true" aria-label="Quiz builder">
      <header className="flex flex-wrap items-center gap-3 border-b border-sap-line bg-white px-4 py-3 shadow-sm">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-violet-50 text-violet-600"><I.Help size={18} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-violet-600">{module ? 'Edit quiz' : 'New quiz'}</p>
          <p className="truncate font-display text-[15px] font-extrabold">{title || 'Untitled quiz'}</p>
        </div>
        <span className="hidden items-center gap-2 md:flex">
          <Chip tone="violet">{c.questions.length} question{c.questions.length === 1 ? '' : 's'}</Chip>
          <Chip tone={ready === c.questions.length ? 'green' : 'amber'}>{ready}/{c.questions.length} ready</Chip>
        </span>
        <div className="flex rounded-xl bg-sap-head p-1">
          {(['build', 'preview'] as const).map((t) => <button key={t} type="button" onClick={() => setMode(t)} className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-[12px] font-bold capitalize ${mode === t ? 'bg-white text-plum shadow-sm' : 'text-sap-muted'}`}>{t === 'build' ? <I.Pencil size={13} /> : <I.Eye size={13} />}{t}</button>)}
        </div>
        <Button onClick={() => void close()}>Cancel</Button>
        <Button variant="primary" busy={busy} onClick={() => void save()}><I.Check size={15} /> {module ? 'Save quiz' : 'Create quiz'}</Button>
      </header>
      {err && <div className="px-4 pt-3"><Banner tone="error">{err}</Banner></div>}
      {mode === 'preview' ? (
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-4 py-8">
          <div className="mx-auto mb-4 flex max-w-2xl justify-end"><Toggle checked={answers} onChange={setAnswers} label="Show correct answers" /></div>
          <QuizView title={title} content={c} showAnswers={answers} />
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 lg:grid-cols-[340px_1fr]">
          <aside className="scroll-thin min-h-0 overflow-y-auto border-r border-sap-line bg-white p-5">
            <SectionLabel>Quiz details</SectionLabel>
            <div className="space-y-3">
              <Field label="Title" required error={tried && title.trim().length < 3 ? 'At least 3 characters' : undefined}><input className="field field-lg" autoFocus={!module} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Cyber Security final assessment" /></Field>
              <Field label="Short description"><input className="field" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Shown in the course outline" /></Field>
              <Field label="Minutes" hint={`Auto: ~${estMin}`}><input type="number" min={1} className="field" value={minutes} placeholder={String(estMin)} onChange={(e) => setMinutes(e.target.value ? Number(e.target.value) : '')} /></Field>
            </div>
            <div className="mt-6"><SectionLabel>Rules</SectionLabel></div>
            <div className="space-y-4">
              <Field label={`Pass mark · ${c.passMark}%`}>
                <input type="range" min={0} max={100} step={5} value={c.passMark} onChange={(e) => setC({ ...c, passMark: Number(e.target.value) })} className="w-full accent-[#4338CA]" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Attempts" hint="0 = unlimited"><input type="number" min={0} max={20} className="field" value={c.attempts} onChange={(e) => setC({ ...c, attempts: Math.max(0, Math.min(20, Number(e.target.value) || 0)) })} /></Field>
                <Field label="Time limit (min)" hint="Empty = none"><input type="number" min={1} max={300} className="field" value={c.timeLimitMin ?? ''} onChange={(e) => setC({ ...c, timeLimitMin: e.target.value ? Number(e.target.value) : null })} /></Field>
              </div>
              <Toggle checked={c.shuffle} onChange={(v) => setC({ ...c, shuffle: v })} label="Shuffle questions and options" hint="Each attempt shows a new order" />
              <Toggle checked={c.showAnswers} onChange={(v) => setC({ ...c, showAnswers: v })} label="Show answers after submitting" hint="Learners see what was right, with explanations" />
            </div>
            <div className="mt-6 rounded-2xl bg-gradient-to-br from-violet-50 to-plum-soft p-4 text-[12.5px] text-plum-deep">
              <p className="flex items-center gap-1.5 font-bold"><I.Target2 size={14} /> At a glance</p>
              <p className="mt-1">{c.questions.length} questions · {c.questions.filter((q) => q.type === 'multi').length} multiple choice · {c.questions.filter((q) => q.type === 'truefalse').length} true/false</p>
              <p className="mt-0.5">Learners need {Math.ceil((c.passMark / 100) * c.questions.length)} of {c.questions.length} correct to pass.</p>
            </div>
          </aside>
          <section className="scroll-thin min-h-0 overflow-y-auto px-4 py-5 sm:px-8">
            <div className="mx-auto max-w-3xl space-y-4">
              {c.questions.map((q, i) => (
                <QuestionCard key={q.id} q={q} i={i} n={c.questions.length} issues={tried ? problems.filter((p) => p.q === i).map((p) => p.msg) : []}
                  onChange={(nq) => setQ(i, nq)} onMove={(dir) => moveQ(i, dir)}
                  onDuplicate={() => { const ids = new Map(q.options.map((o) => [o.id, rid('o')])); addQ(i + 1, { ...q, id: rid('q'), options: q.options.map((o) => ({ ...o, id: ids.get(o.id)! })), correct: q.correct.map((x) => ids.get(x) || '').filter(Boolean) }); }}
                  onDelete={() => setC((x) => ({ ...x, questions: x.questions.filter((_, j) => j !== i) }))} />
              ))}
              <div className="grid gap-2 sm:grid-cols-3">
                {TYPES.map((t) => (
                  <button key={t.id} type="button" onClick={() => addQ(c.questions.length, newQuestion(t.id))} className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-plum/25 bg-white px-4 py-3 text-left transition hover:border-plum hover:bg-plum-soft/40">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-plum-soft text-plum"><I.Plus size={16} /></span>
                    <span><span className="block text-[13px] font-bold">{t.label}</span><span className="block text-[11.5px] text-sap-muted">{t.hint}</span></span>
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>,
    document.body,
  );
}

function QuestionCard({ q, i, n, issues, onChange, onMove, onDuplicate, onDelete }: { q: QuizQuestion; i: number; n: number; issues: string[]; onChange: (q: QuizQuestion) => void; onMove: (dir: number) => void; onDuplicate: () => void; onDelete: () => void }) {
  const setType = (type: QuestionType) => {
    if (type === q.type) return;
    if (type === 'truefalse') { const o = tfOptions(); onChange({ ...q, type, options: o, correct: [] }); return; }
    const options = q.type === 'truefalse' ? [{ id: rid('o'), text: '' }, { id: rid('o'), text: '' }, { id: rid('o'), text: '' }] : q.options;
    onChange({ ...q, type, options, correct: type === 'single' ? q.correct.slice(0, 1).filter((id) => options.some((o) => o.id === id)) : q.correct.filter((id) => options.some((o) => o.id === id)) });
  };
  const toggleCorrect = (id: string) => {
    if (q.type === 'multi') onChange({ ...q, correct: q.correct.includes(id) ? q.correct.filter((x) => x !== id) : [...q.correct, id] });
    else onChange({ ...q, correct: [id] });
  };
  const moveOpt = (j: number, dir: number) => { const o = [...q.options]; const k = j + dir; if (k < 0 || k >= o.length) return; [o[j], o[k]] = [o[k], o[j]]; onChange({ ...q, options: o }); };
  return (
    <article className={`rounded-2xl border bg-white shadow-sm ${issues.length ? 'border-rose-300' : 'border-sap-line'}`}>
      <div className="flex flex-wrap items-center gap-2 border-b border-sap-line/70 px-4 py-2.5">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-[#4F46E5] to-[#7C3AED] text-[12px] font-extrabold text-white">{i + 1}</span>
        <div className="flex rounded-lg bg-sap-head p-0.5">
          {TYPES.map((t) => <button key={t.id} type="button" onClick={() => setType(t.id)} className={`rounded-md px-2.5 py-1 text-[11.5px] font-bold ${q.type === t.id ? 'bg-white text-plum shadow-sm' : 'text-sap-muted hover:text-sap-ink'}`}>{t.label}</button>)}
        </div>
        <div className="ml-auto flex gap-0.5">
          <Mini label="Move up" disabled={i === 0} onClick={() => onMove(-1)}><I.ChevronUp size={15} /></Mini>
          <Mini label="Move down" disabled={i === n - 1} onClick={() => onMove(1)}><I.ChevronDown size={15} /></Mini>
          <Mini label="Duplicate question" onClick={onDuplicate}><I.Copy size={14} /></Mini>
          <Mini label="Delete question" danger onClick={onDelete}><I.Trash size={14} /></Mini>
        </div>
      </div>
      <div className="space-y-3 p-4">
        <textarea rows={2} className="field text-[14px] font-semibold" value={q.text} placeholder="Type the question…" onChange={(e) => onChange({ ...q, text: e.target.value })} aria-label={`Question ${i + 1}`} />
        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-sap-muted">Options · click the circle to mark {q.type === 'multi' ? 'every correct answer' : 'the correct answer'}</p>
          {q.options.map((o, j) => {
            const ok = q.correct.includes(o.id);
            return (
              <div key={o.id} className={`flex items-center gap-2 rounded-xl border px-2 py-1.5 transition ${ok ? 'border-emerald-300 bg-emerald-50/70' : 'border-sap-line'}`}>
                <button type="button" onClick={() => toggleCorrect(o.id)} aria-label={ok ? 'Correct answer' : 'Mark as correct'} title={ok ? 'Correct answer' : 'Mark as correct'}
                  className={`grid h-6 w-6 shrink-0 place-items-center border-2 transition ${q.type === 'multi' ? 'rounded-md' : 'rounded-full'} ${ok ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 hover:border-emerald-400'}`}>{ok && <I.Check size={13} />}</button>
                <span className="w-5 text-center text-[11px] font-bold text-sap-muted">{String.fromCharCode(65 + j)}</span>
                <input className="field !h-8 border-transparent bg-transparent focus:bg-white" value={o.text} readOnly={q.type === 'truefalse'} placeholder={`Option ${String.fromCharCode(65 + j)}`}
                  onChange={(e) => onChange({ ...q, options: q.options.map((x) => (x.id === o.id ? { ...x, text: e.target.value } : x)) })} />
                {q.type !== 'truefalse' && (
                  <span className="flex shrink-0">
                    <Mini label="Move option up" disabled={j === 0} onClick={() => moveOpt(j, -1)}><I.ChevronUp size={14} /></Mini>
                    <Mini label="Move option down" disabled={j === q.options.length - 1} onClick={() => moveOpt(j, 1)}><I.ChevronDown size={14} /></Mini>
                    <Mini label="Remove option" danger disabled={q.options.length <= 2} onClick={() => onChange({ ...q, options: q.options.filter((x) => x.id !== o.id), correct: q.correct.filter((x) => x !== o.id) })}><I.X size={14} /></Mini>
                  </span>
                )}
              </div>
            );
          })}
          {q.type !== 'truefalse' && q.options.length < 8 && <button type="button" onClick={() => onChange({ ...q, options: [...q.options, { id: rid('o'), text: '' }] })} className="text-[12px] font-bold text-plum hover:underline">+ Add option</button>}
        </div>
        <Field label="Explanation (shown after submitting)"><input className="field" value={q.explanation || ''} placeholder="Why the right answer is right" onChange={(e) => onChange({ ...q, explanation: e.target.value })} /></Field>
        {issues.length > 0 && <ul className="space-y-0.5 rounded-xl bg-rose-50 px-3 py-2 text-[12px] font-semibold text-rose-700">{issues.map((m) => <li key={m} className="flex items-center gap-1.5"><I.Alert size={13} /> {m}</li>)}</ul>}
      </div>
    </article>
  );
}

function Mini({ children, label, onClick, disabled, danger }: { children: React.ReactNode; label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className={`rounded-md p-1 transition disabled:opacity-30 ${danger ? 'text-rose-500 hover:bg-rose-50' : 'text-sap-muted hover:bg-sap-head hover:text-sap-ink'}`}>{children}</button>;
}
