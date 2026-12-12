'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as I from '../icons';
import { Banner, Button, Ring, Skeleton, useUi } from '../ui';
import { errText, learnerContent, submitQuiz } from '@/lib/api';
import type { LearnerContent, MyCourse, MyModule, QuizResult } from '@/lib/types';
import { Confetti, type Auth } from './common';

type Quiz = Extract<LearnerContent, { type: 'quiz' }>;
type Stage = 'intro' | 'run' | 'check' | 'result';

/** Assessment player: intro, one question at a time with a navigator and optional timer, review, graded result. */
export default function QuizPlayer({ course, module, auth, onClose, onNext }: {
  course: MyCourse; module: MyModule; auth: Auth;
  onClose: (changed: boolean, courseDone: string[]) => void; onNext?: (next: MyModule) => void;
}) {
  const { confirm } = useUi();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [err, setErr] = useState('');
  const [stage, setStage] = useState<Stage>('intro');
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<Record<string, string[]>>({});
  const [flag, setFlag] = useState<Set<string>>(new Set());
  const [left, setLeft] = useState<number | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [busy, setBusy] = useState(false);
  const started = useRef(0);
  const changed = useRef(false);
  const idx = course.modules.findIndex((m) => m.id === module.id);
  const next = course.modules[idx + 1];

  const load = useCallback(() => {
    setQuiz(null); setErr('');
    learnerContent(course.courseId, module.id, auth).then((r) => {
      if (r.type !== 'quiz') throw new Error('This module is not an assessment.');
      setQuiz(r); changed.current = true;
    }).catch((e) => setErr(errText(e)));
  }, [course.courseId, module.id, auth]);
  useEffect(() => {
    load();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [load]);

  const submit = useCallback(async () => {
    if (!quiz) return;
    setBusy(true);
    try {
      const r = await submitQuiz(course.courseId, module.id, ans, Math.round((Date.now() - started.current) / 1000), auth);
      setResult(r); setStage('result'); changed.current = true;
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  }, [quiz, ans, course.courseId, module.id, auth]);

  // timer
  useEffect(() => {
    if (stage !== 'run' && stage !== 'check') return;
    if (left === null) return;
    if (left <= 0) { void submit(); return; }
    const t = setTimeout(() => setLeft((x) => (x === null ? null : x - 1)), 1000);
    return () => clearTimeout(t);
  }, [left, stage, submit]);

  const begin = () => {
    setAns({}); setFlag(new Set()); setI(0); setResult(null);
    started.current = Date.now();
    setLeft(quiz?.timeLimitMin ? quiz.timeLimitMin * 60 : null);
    setStage('run');
  };
  const close = async () => {
    if ((stage === 'run' || stage === 'check') && !(await confirm({ title: 'Leave the assessment?', body: 'Your answers will be lost and this attempt is not counted.', ok: 'Leave', danger: true }))) return;
    onClose(changed.current, result?.courseDone || []);
  };

  const q = quiz?.questions[i];
  const answered = quiz ? quiz.questions.filter((x) => (ans[x.id] || []).length).length : 0;
  const pick = (qid: string, oid: string, multi: boolean) => setAns((a) => {
    const cur = a[qid] || [];
    return { ...a, [qid]: multi ? (cur.includes(oid) ? cur.filter((x) => x !== oid) : [...cur, oid]) : [oid] };
  });
  const attemptsLeft = quiz && quiz.attemptsAllowed ? quiz.attemptsAllowed - quiz.attemptsUsed : null;
  const mm = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  useEffect(() => {
    if (stage !== 'run' || !quiz || !q) return;
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT') return;
      const n = Number(e.key);
      if (n >= 1 && n <= q.options.length) pick(q.id, q.options[n - 1].id, q.type === 'multi');
      if (e.key === 'ArrowRight' && i < quiz.questions.length - 1) setI(i + 1);
      if (e.key === 'ArrowLeft' && i > 0) setI(i - 1);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [stage, quiz, q, i]);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex flex-col bg-gradient-to-b from-[#F5F6FD] to-[#ECEEFA]">
      <div className="shrink-0 border-b border-sap-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-2.5">
          <button type="button" onClick={() => void close()} className="rounded-xl p-2 text-sap-muted hover:bg-sap-head hover:text-sap-ink" aria-label="Close assessment"><I.X size={18} /></button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11.5px] font-bold uppercase tracking-[0.12em] text-amber-600">Assessment · {course.title}</p>
            <p className="truncate font-display text-[15px] font-extrabold">{module.title}</p>
          </div>
          {left !== null && (stage === 'run' || stage === 'check') && (
            <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[13px] font-bold tabular-nums ${left < 60 ? 'animate-pulse bg-rose-100 text-rose-700' : 'bg-sap-head text-sap-ink'}`}><I.Timer size={14} /> {mm(left)}</span>
          )}
          {quiz?.preview && <span className="chip bg-amber-100 text-amber-800">Preview</span>}
        </div>
        {(stage === 'run' || stage === 'check') && quiz && (
          <div className="h-1 bg-slate-100"><div className="h-full bg-gradient-to-r from-amber-400 to-orange transition-all" style={{ width: `${(answered / quiz.questions.length) * 100}%` }} /></div>
        )}
      </div>

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6">
          {err && <div className="mb-4"><Banner tone="error" action={<Button size="sm" onClick={() => { setErr(''); if (!quiz) load(); }}>Retry</Button>}>{err}</Banner></div>}
          {!quiz && !err && <div className="space-y-4"><Skeleton className="h-48" /><Skeleton className="h-16" /><Skeleton className="h-16" /></div>}

          {quiz && stage === 'intro' && (
            <div className="pop-in overflow-hidden rounded-3xl bg-white shadow-lift ring-1 ring-sap-line">
              <div className="hero-mesh grain relative px-6 py-9 text-white sm:px-10">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25"><I.Help size={28} /></span>
                <h1 className="mt-4 font-display text-[28px] font-extrabold leading-tight">{quiz.title}</h1>
                <p className="mt-1 text-[14px] text-white/75">{module.description || 'Show what you have learnt in this course.'}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 p-6 sm:grid-cols-4 sm:p-8">
                {[
                  { l: 'Questions', v: quiz.questions.length, i: <I.List size={16} /> },
                  { l: 'Pass mark', v: `${quiz.passMark}%`, i: <I.Target2 size={16} /> },
                  { l: 'Time limit', v: quiz.timeLimitMin ? `${quiz.timeLimitMin} min` : 'None', i: <I.Timer size={16} /> },
                  { l: 'Attempts', v: quiz.attemptsAllowed ? `${quiz.attemptsUsed} of ${quiz.attemptsAllowed} used` : `${quiz.attemptsUsed} used`, i: <I.Refresh size={16} /> },
                ].map((s) => (
                  <div key={s.l} className="rounded-2xl bg-sap-head p-4">
                    <span className="text-plum">{s.i}</span>
                    <p className="mt-2 font-display text-[18px] font-extrabold tabular-nums">{s.v}</p>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-sap-muted">{s.l}</p>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3 border-t border-sap-line px-6 py-5 sm:px-8">
                <p className="min-w-0 flex-1 text-[13px] text-sap-muted">{quiz.best !== null ? <>Your best score so far: <b className="text-sap-ink">{Math.round(quiz.best)}%</b>. </> : null}Tip: press 1–{Math.min(8, Math.max(...quiz.questions.map((x) => x.options.length)))} to choose, ← → to move.</p>
                {attemptsLeft !== null && attemptsLeft <= 0 && !quiz.preview
                  ? <Banner tone="warn">You have used every attempt. Contact your Emami contact if you need another.</Banner>
                  : <Button variant="primary" size="lg" onClick={begin}><I.Play size={15} /> {quiz.attemptsUsed ? 'Start a new attempt' : 'Start assessment'}</Button>}
              </div>
            </div>
          )}

          {quiz && q && stage === 'run' && (
            <div key={q.id} className="fade-up">
              <div className="mb-4 flex items-center justify-between text-[12.5px] font-bold text-sap-muted">
                <span>Question {i + 1} of {quiz.questions.length}</span>
                <button type="button" onClick={() => setFlag((f) => { const n = new Set(f); if (n.has(q.id)) n.delete(q.id); else n.add(q.id); return n; })} className={`flex items-center gap-1 rounded-full px-2.5 py-1 transition ${flag.has(q.id) ? 'bg-amber-100 text-amber-800' : 'hover:bg-white'}`}>
                  <I.Bookmark size={13} className={flag.has(q.id) ? 'fill-amber-400' : ''} /> {flag.has(q.id) ? 'Marked for review' : 'Mark for review'}
                </button>
              </div>
              <div className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-sap-line sm:p-8">
                <h2 className="font-display text-[20px] font-extrabold leading-snug text-sap-ink sm:text-[22px]">{q.text}</h2>
                <p className="mt-2 text-[12.5px] font-semibold text-sap-muted">{q.type === 'multi' ? 'Select all that apply' : q.type === 'truefalse' ? 'True or false?' : 'Choose one answer'}</p>
                <div className={`mt-5 grid gap-2.5 ${q.type === 'truefalse' ? 'sm:grid-cols-2' : ''}`}>
                  {q.options.map((o, oi) => {
                    const on = (ans[q.id] || []).includes(o.id);
                    return (
                      <button key={o.id} type="button" onClick={() => pick(q.id, o.id, q.type === 'multi')} aria-pressed={on}
                        className={`group flex items-center gap-3.5 rounded-2xl border-2 px-4 py-3.5 text-left transition ${on ? 'border-plum bg-plum-soft shadow-glow' : 'border-sap-line bg-white hover:border-plum/40 hover:bg-sap-row'}`}>
                        <span className={`grid h-8 w-8 shrink-0 place-items-center ${q.type === 'multi' ? 'rounded-lg' : 'rounded-full'} border-2 text-[12px] font-extrabold transition ${on ? 'border-plum bg-plum text-white' : 'border-sap-line text-sap-muted group-hover:border-plum/50'}`}>
                          {on ? <I.Check size={15} /> : String.fromCharCode(65 + oi)}
                        </span>
                        <span className="text-[15px] font-semibold leading-snug text-sap-ink">{o.text}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="mt-5 flex items-center gap-2">
                <Button disabled={i === 0} onClick={() => setI(i - 1)}><I.ArrowLeft size={14} /> Previous</Button>
                <div className="flex-1" />
                {i < quiz.questions.length - 1
                  ? <Button variant="primary" onClick={() => setI(i + 1)}>Next <I.ArrowRight size={14} /></Button>
                  : <Button variant="accent" onClick={() => setStage('check')}>Review answers <I.ArrowRight size={14} /></Button>}
              </div>
              <div className="mt-6 flex flex-wrap justify-center gap-1.5" aria-label="Question navigator">
                {quiz.questions.map((x, xi) => {
                  const a = (ans[x.id] || []).length > 0;
                  return (
                    <button key={x.id} type="button" onClick={() => setI(xi)} aria-label={`Question ${xi + 1}`}
                      className={`relative h-8 w-8 rounded-lg text-[12px] font-extrabold transition ${xi === i ? 'bg-plum text-white shadow-glow' : a ? 'bg-emerald-100 text-emerald-800' : 'bg-white text-sap-muted ring-1 ring-sap-line hover:ring-plum/40'}`}>
                      {xi + 1}
                      {flag.has(x.id) && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {quiz && stage === 'check' && (
            <div className="fade-up rounded-3xl bg-white p-6 shadow-card ring-1 ring-sap-line sm:p-8">
              <h2 className="font-display text-[22px] font-extrabold">Ready to submit?</h2>
              <p className="mt-1 text-[14px] text-sap-muted">You answered <b className="text-sap-ink">{answered} of {quiz.questions.length}</b> questions.{flag.size ? ` ${flag.size} marked for review.` : ''}</p>
              <div className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-10">
                {quiz.questions.map((x, xi) => {
                  const a = (ans[x.id] || []).length > 0;
                  return (
                    <button key={x.id} type="button" onClick={() => { setI(xi); setStage('run'); }}
                      className={`relative rounded-xl py-2.5 text-[13px] font-extrabold ${a ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'}`}>
                      {xi + 1}{flag.has(x.id) && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-400" />}
                    </button>
                  );
                })}
              </div>
              {answered < quiz.questions.length && <div className="mt-4"><Banner tone="warn">Unanswered questions count as wrong.</Banner></div>}
              <div className="mt-6 flex flex-wrap gap-2">
                <Button onClick={() => setStage('run')}><I.ArrowLeft size={14} /> Back to questions</Button>
                <div className="flex-1" />
                <Button variant="primary" size="lg" busy={busy} onClick={() => void submit()}><I.Send size={15} /> Submit assessment</Button>
              </div>
            </div>
          )}

          {quiz && result && stage === 'result' && (
            <div className="fade-up space-y-5">
              {result.passed && <Confetti />}
              <div className={`overflow-hidden rounded-3xl text-center shadow-lift ${result.passed ? 'bg-gradient-to-br from-emerald-500 to-teal-600' : 'bg-gradient-to-br from-[#1E2470] to-[#4B2DB1]'} p-8 text-white`}>
                <div className="mx-auto w-fit rounded-full bg-white/10 p-2 ring-1 ring-white/20">
                  <Ring value={result.score} size={132} stroke={12} color={result.passed ? '#FFFFFF' : '#FDBA74'} track="rgba(255,255,255,0.2)" sub="score" />
                </div>
                <h2 className="mt-5 font-display text-[28px] font-extrabold">{result.passed ? 'You passed!' : 'Not passed yet'}</h2>
                <p className="mt-1 text-[14.5px] text-white/85">
                  {result.passed ? `Great work: you scored ${result.score}% (pass mark ${result.passMark}%).` : `You scored ${result.score}%. You need ${result.passMark}% to pass.`}
                  {result.preview ? ' Preview: nothing was recorded.' : ''}
                </p>
                {result.courseDone.length > 0 && <p className="mx-auto mt-4 w-fit rounded-full bg-white/15 px-4 py-1.5 text-[13px] font-bold ring-1 ring-white/25"><I.Award size={14} className="mr-1 inline" /> Course complete: your certificate is ready</p>}
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <button type="button" className="btn btn-lg bg-white/15 text-white ring-1 ring-white/30 hover:bg-white/25" onClick={() => onClose(changed.current, result.courseDone)}>Back to course</button>
                  {!result.passed && (!result.attemptsAllowed || result.attemptsUsed < result.attemptsAllowed) && (
                    <button type="button" className="btn btn-lg bg-white text-plum-deep" onClick={() => { setStage('intro'); load(); }}><I.Refresh size={15} /> Try again</button>
                  )}
                  {result.passed && next && !result.courseDone.length && onNext && <button type="button" className="btn btn-lg bg-white text-emerald-700" onClick={() => onNext(next)}>Next module <I.ArrowRight size={15} /></button>}
                </div>
              </div>

              {result.review && (
                <div className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-sap-line sm:p-8">
                  <h3 className="font-display text-[18px] font-extrabold">Review your answers</h3>
                  <ol className="mt-4 space-y-3">
                    {quiz.questions.map((x, xi) => {
                      const rv = result.review!.find((r) => r.id === x.id);
                      const mine = ans[x.id] || [];
                      return (
                        <li key={x.id} className={`rounded-2xl border p-4 ${rv?.correct ? 'border-emerald-200 bg-emerald-50/50' : 'border-rose-200 bg-rose-50/40'}`}>
                          <p className="flex gap-2 text-[14.5px] font-bold"><span className={`mt-0.5 shrink-0 ${rv?.correct ? 'text-emerald-600' : 'text-rose-600'}`}>{rv?.correct ? <I.CheckCircle size={17} /> : <I.XCircle size={17} />}</span><span>{xi + 1}. {x.text}</span></p>
                          <ul className="mt-2.5 space-y-1.5 pl-7">
                            {x.options.map((o) => {
                              const chosenNow = mine.includes(o.id);
                              const right = rv?.correctIds.includes(o.id) || (!!rv?.correct && chosenNow);
                              const chosen = chosenNow;
                              return (
                                <li key={o.id} className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13.5px] ${right ? 'bg-emerald-100/80 font-bold text-emerald-900' : chosen ? 'bg-rose-100/70 text-rose-900 line-through decoration-rose-400' : 'text-sap-muted'}`}>
                                  {right ? <I.Check size={14} /> : chosen ? <I.X size={14} /> : <span className="w-3.5" />} {o.text}
                                  {chosen && <span className="ml-auto text-[10.5px] font-extrabold uppercase tracking-wide opacity-70">Your answer</span>}
                                </li>
                              );
                            })}
                          </ul>
                          {rv?.explanation && <p className="mt-3 flex gap-2 rounded-xl bg-white/80 p-3 pl-3 text-[13px] leading-relaxed text-sap-ink ring-1 ring-sap-line"><I.Lightbulb size={15} className="mt-0.5 shrink-0 text-amber-500" /> {rv.explanation}</p>}
                        </li>
                      );
                    })}
                  </ol>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
