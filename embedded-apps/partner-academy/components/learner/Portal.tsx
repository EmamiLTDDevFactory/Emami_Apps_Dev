'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as I from '../icons';
import Player from '../Player';
import { Avatar, Banner, Button, Empty, Modal, Skeleton, Tabs, useUi } from '../ui';
import { completeModule, errText, launchModule, learnerHome } from '@/lib/api';
import { isDone } from '@/lib/format';
import type { Launch, LearnerHome, MyCourse, MyModule } from '@/lib/types';
import { Confetti, RateModal, SectionTitle, nextModule, type Auth } from './common';
import { CourseCard } from './CourseCards';
import CourseView from './CourseView';
import Home from './Home';
import Explore from './Explore';
import Achievements from './Achievements';
import { Certificates, Profile, certFor } from './Me';
import LessonReader from './LessonReader';
import QuizPlayer from './QuizPlayer';

type View = 'home' | 'courses' | 'explore' | 'achievements' | 'certificates' | 'profile';
type Playing =
  | { kind: 'player'; launch: Launch; course: MyCourse; module: MyModule }
  | { kind: 'lesson'; course: MyCourse; module: MyModule }
  | { kind: 'quiz'; course: MyCourse; module: MyModule };
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export default function Portal({ auth = 'learner', onSignOut, onExitViewAs }: { auth?: Auth; onSignOut?: () => void; onExitViewAs?: () => void }) {
  const { toast } = useUi();
  const [home, setHome] = useState<LearnerHome | null>(null);
  const [err, setErr] = useState('');
  const [view, setViewRaw] = useState<View>('home');
  const [courseId, setCourseId] = useState<string | null>(null);
  const [catalogId, setCatalogId] = useState<string | null>(null);
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [celebrate, setCelebrate] = useState<MyCourse | null>(null);
  const [rating, setRating] = useState<MyCourse | null>(null);

  const load = useCallback(async () => {
    try { const h = await learnerHome(auth); setHome(h); setErr(''); return h; } catch (e) { setErr(errText(e)); return null; }
  }, [auth]);
  useEffect(() => { void load(); }, [load]);

  const setView = (v: View) => { setViewRaw(v); setCourseId(null); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const openCourse = (c: MyCourse) => { setCourseId(c.courseId); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const start = useCallback(async (course: MyCourse, mod: MyModule) => {
    if (mod.locked) { toast('Finish the earlier modules first: this course is done in order.', 'info'); return; }
    if (mod.type === 'lesson') { setPlaying({ kind: 'lesson', course, module: mod }); return; }
    if (mod.type === 'quiz') { setPlaying({ kind: 'quiz', course, module: mod }); return; }
    try {
      const launch = await launchModule(course.courseId, mod.id, auth);
      setPlaying({ kind: 'player', launch, course, module: mod });
    } catch (e) { toast(errText(e), 'error'); }
  }, [auth, toast]);

  const resume = (c: MyCourse) => {
    const nx = nextModule(c);
    if (nx) void start(c, nx); else openCourse(c);
  };

  const afterPlay = async (changed: boolean, courseDone: string[] = []) => {
    const before = home;
    setPlaying(null);
    if (!changed) return;
    const fresh = await load();
    if (!fresh) return;
    const newly = fresh.courses.find((c) => (c.certificate && !before?.courses.find((b) => b.courseId === c.courseId)?.certificate) || courseDone.includes(c.title));
    if (newly && isDone(newly.status)) setCelebrate(newly);
  };

  const goNext = async (cid: string, nextId: string) => {
    setPlaying(null);
    const fresh = await load();
    const c = fresh?.courses.find((x) => x.courseId === cid);
    const m = c?.modules.find((x) => x.id === nextId);
    if (c && m) void start(c, m);
  };

  if (err && !home) {
    return (
      <div className="aurora grid min-h-[100dvh] place-items-center p-6">
        <div className="glass max-w-md rounded-3xl p-6 text-center">
          <Banner tone="error">{err}</Banner>
          <div className="mt-4 flex justify-center gap-2"><Button onClick={() => void load()}>Try again</Button>{onSignOut && <Button variant="primary" onClick={onSignOut}>Sign in again</Button>}</div>
        </div>
      </div>
    );
  }

  const course = courseId ? home?.courses.find((c) => c.courseId === courseId) || null : null;
  return (
    <div className="aurora min-h-[100dvh] pb-20 md:pb-0">
      {home?.viewAs && (
        <div className="sticky top-0 z-40 flex flex-wrap items-center justify-center gap-3 bg-amber-400 px-4 py-2 text-[13px] font-bold text-amber-950">
          <I.Eye size={16} /> Viewing as {home.learner.name} ({home.learner.email}). Read only: nothing is recorded.
          {onExitViewAs && <button type="button" onClick={onExitViewAs} className="rounded-lg bg-amber-950 px-3 py-1 text-[12px] text-white">Back to admin</button>}
        </div>
      )}
      <Header home={home} view={view} setView={setView} onSignOut={home?.viewAs ? undefined : onSignOut} />
      <main className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
        {!home ? <Loading /> : course ? (
          <CourseView c={course} onBack={() => setCourseId(null)} onStart={(m) => void start(course, m)} onCertificate={() => void certFor(home, course)} onRate={() => setRating(course)} />
        ) : view === 'home' ? (
          <Home home={home} openCourse={openCourse} resume={resume} go={(v) => setView(v as View)} openCatalog={(id) => { setView('explore'); setCatalogId(id); }} />
        ) : view === 'courses' ? (
          <MyCourses home={home} openCourse={openCourse} />
        ) : view === 'explore' ? (
          <Explore home={home} auth={auth} openId={catalogId} setOpenId={setCatalogId} onEnrolled={async (id) => { setCatalogId(null); const f = await load(); const c = f?.courses.find((x) => x.courseId === id); if (c) openCourse(c); }} />
        ) : view === 'achievements' ? (
          <Achievements home={home} />
        ) : view === 'certificates' ? (
          <Certificates home={home} />
        ) : (
          <Profile home={home} onSaved={() => void load()} />
        )}
      </main>
      {home && <BottomNav home={home} view={view} setView={setView} />}

      {playing?.kind === 'player' && (
        <Player launch={playing.launch} heading={playing.course.title} step={playing.course.modules.length > 1 ? `Module ${playing.course.modules.findIndex((m) => m.id === playing.module.id) + 1} of ${playing.course.modules.length}` : undefined}
          alreadyDone={isDone(playing.module.status)}
          onMarkDone={playing.launch.type === 'pdf' ? async () => {
            try { const r = await completeModule(playing.course.courseId, playing.module.id, 0, auth); toast(r.preview ? 'Preview: nothing recorded' : 'Marked as read'); return r.courseDone || []; } catch (e) { toast(errText(e), 'error'); throw e; }
          } : undefined}
          onClose={(c) => void afterPlay(c)} />
      )}
      {playing?.kind === 'lesson' && <LessonReader course={playing.course} module={playing.module} auth={auth} onClose={(c, d) => void afterPlay(c, d)} onNext={(n) => void goNext(playing.course.courseId, n.id)} />}
      {playing?.kind === 'quiz' && <QuizPlayer course={playing.course} module={playing.module} auth={auth} onClose={(c, d) => void afterPlay(c, d)} onNext={(n) => void goNext(playing.course.courseId, n.id)} />}

      {celebrate && home && (
        <>
          <Confetti />
          <Modal title="" onClose={() => setCelebrate(null)} width="max-w-md">
            <div className="pb-2 text-center">
              <div className="relative mx-auto h-24 w-24">
                <span className="absolute inset-0 animate-ping rounded-full bg-amber-300/40" />
                <span className="shine relative grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-amber-300 via-orange-400 to-rose-500 text-white shadow-[0_10px_40px_rgba(251,146,60,0.5)]"><I.Trophy size={44} /></span>
              </div>
              <p className="mt-5 text-[12px] font-extrabold uppercase tracking-[0.2em] text-orange">Course complete</p>
              <h3 className="mt-1 font-display text-[24px] font-extrabold">Brilliant, {home.learner.name.split(' ')[0]}!</h3>
              <p className="mt-2 text-[14px] text-sap-muted">You completed <b className="text-sap-ink">{celebrate.title}</b>{home.game ? ' and earned +200 XP' : ''}. Your certificate is ready.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                <Button variant="success" size="lg" onClick={() => void certFor(home, celebrate)}><I.Download size={15} /> Certificate</Button>
                {!home.viewAs && <Button size="lg" onClick={() => { setRating(celebrate); setCelebrate(null); }}><I.Star size={15} /> Rate course</Button>}
              </div>
            </div>
          </Modal>
        </>
      )}
      {rating && <RateModal course={rating} auth={auth} onClose={() => setRating(null)} onSaved={() => void load()} />}
    </div>
  );
}

const NAV: { id: View; label: string; icon: (p: { size?: number }) => React.ReactNode }[] = [
  { id: 'home', label: 'Home', icon: I.Home },
  { id: 'courses', label: 'My Courses', icon: I.BookOpen },
  { id: 'explore', label: 'Explore', icon: I.Compass },
  { id: 'achievements', label: 'Achievements', icon: I.Trophy },
  { id: 'certificates', label: 'Certificates', icon: I.Award },
];
function navFor(home: LearnerHome) {
  return NAV.filter((n) => (n.id !== 'explore' || home.config.catalogOn) && (n.id !== 'achievements' || (home.config.gamificationOn && home.game)));
}

function Header({ home, view, setView, onSignOut }: { home: LearnerHome | null; view: View; setView: (v: View) => void; onSignOut?: () => void }) {
  const [menu, setMenu] = useState(false);
  const certs = home?.courses.filter((c) => c.certificate).length || 0;
  const overdue = home?.courses.filter((c) => c.overdue).length || 0;
  return (
    <header className="sticky top-0 z-30 border-b border-sap-line/70 bg-white/85 backdrop-blur-xl">
      <div className="banner-line h-[3px]" aria-hidden="true" />
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <button type="button" onClick={() => setView('home')} className="flex min-w-0 items-center gap-2.5" aria-label="Home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${BASE}/emami-group-logo.png`} alt="Emami" className="h-10 w-auto rounded-lg" />
          <span className="hidden min-w-0 text-left sm:block">
            <span className="block truncate font-display text-[15px] font-extrabold leading-tight text-sap-ink">{home?.config.portalName || 'Emami Partner Academy'}</span>
            <span className="block truncate text-[11px] font-semibold text-sap-muted">{home?.config.tagline || home?.config.orgName || 'Emami Limited'}</span>
          </span>
        </button>
        <nav className="mx-auto hidden items-center gap-1 rounded-2xl bg-sap-head p-1 md:flex" aria-label="Sections">
          {home && navFor(home).map(({ id, label, icon: Ic }) => (
            <button key={id} type="button" onClick={() => setView(id)} aria-current={view === id ? 'page' : undefined}
              className={`relative flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13px] font-bold transition ${view === id ? 'bg-white text-plum shadow-card' : 'text-sap-muted hover:text-sap-ink'}`}>
              <Ic size={15} /> {label}
              {id === 'certificates' && certs > 0 && <span className="rounded-full bg-amber-100 px-1.5 text-[10.5px] text-amber-700">{certs}</span>}
              {id === 'courses' && overdue > 0 && <span className="h-2 w-2 rounded-full bg-rose-500" />}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {home?.game && (
            <button type="button" onClick={() => setView('achievements')} className="hidden items-center gap-2 rounded-full bg-gradient-to-r from-amber-50 to-orange-50 px-3 py-1.5 text-[12px] font-extrabold text-orange-700 ring-1 ring-orange-200 lg:flex" title="Your XP and streak">
              <I.Zap size={14} className="fill-orange-400 text-orange-500" /> {home.game.xp.toLocaleString('en-IN')} XP
              {home.game.streak > 0 && <span className="flex items-center gap-0.5 border-l border-orange-200 pl-2"><I.Flame size={13} className="flame text-rose-500" />{home.game.streak}</span>}
            </button>
          )}
          {home && (
            <div className="relative">
              <button type="button" onClick={() => setMenu(!menu)} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 ring-1 ring-sap-line transition hover:bg-sap-head" aria-expanded={menu}>
                <Avatar name={home.learner.name} size={32} />
                <span className="hidden max-w-[140px] truncate text-[12.5px] font-bold text-sap-ink lg:block">{home.learner.name.split(' ')[0]}</span>
                <I.ChevronDown size={14} className="text-sap-muted" />
              </button>
              {menu && (
                <div className="pop-in absolute right-0 top-full z-40 mt-2 w-72 overflow-hidden rounded-2xl bg-white text-sap-ink shadow-pop ring-1 ring-sap-line" onMouseLeave={() => setMenu(false)}>
                  <div className="flex items-center gap-3 border-b border-sap-line px-4 py-3.5">
                    <Avatar name={home.learner.name} size={40} />
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-bold">{home.learner.name}</p>
                      <p className="truncate text-[12px] text-sap-muted">{home.learner.email}</p>
                      {home.learner.org && <p className="truncate text-[11.5px] font-semibold text-plum">{home.learner.org}</p>}
                    </div>
                  </div>
                  {([['profile', 'My profile', I.User], ['certificates', 'Certificates', I.Award], ['achievements', 'Achievements', I.Trophy]] as const).map(([id, l, Ic]) => (
                    <button key={id} type="button" onClick={() => { setView(id); setMenu(false); }} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-[13px] hover:bg-sap-head"><Ic size={15} /> {l}</button>
                  ))}
                  {onSignOut && <button type="button" onClick={onSignOut} className="flex w-full items-center gap-2.5 border-t border-sap-line px-4 py-2.5 text-left text-[13px] text-rose-600 hover:bg-rose-50"><I.LogOut size={15} /> Sign out</button>}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function BottomNav({ home, view, setView }: { home: LearnerHome; view: View; setView: (v: View) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-sap-line bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Sections">
      {[...navFor(home), { id: 'profile' as View, label: 'Profile', icon: I.User }].slice(0, 5).map(({ id, label, icon: Ic }) => (
        <button key={id} type="button" onClick={() => setView(id)} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10.5px] font-bold ${view === id ? 'text-plum' : 'text-sap-muted'}`}>
          <span className={`grid h-7 w-12 place-items-center rounded-full ${view === id ? 'bg-plum-soft' : ''}`}><Ic size={18} /></span>{label}
        </button>
      ))}
    </nav>
  );
}

function Loading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-64 !rounded-[28px]" />
      <div className="flex gap-4"><Skeleton className="h-36 flex-1" /><Skeleton className="h-36 flex-1" /></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Skeleton className="h-72" /><Skeleton className="h-72" /><Skeleton className="h-72" /></div>
    </div>
  );
}

type Filter = 'all' | 'todo' | 'progress' | 'done' | 'overdue';
function MyCourses({ home, openCourse }: { home: LearnerHome; openCourse: (c: MyCourse) => void }) {
  const [filter, setFilter] = useState<Filter>('all');
  const cs = home.courses;
  const by = useMemo(() => ({
    all: cs, todo: cs.filter((c) => c.status === 'not_started'), progress: cs.filter((c) => c.status === 'in_progress' || c.status === 'failed'),
    done: cs.filter((c) => isDone(c.status)), overdue: cs.filter((c) => c.overdue),
  }), [cs]);
  const list = [...by[filter]].sort((a, b) => Number(isDone(a.status)) - Number(isDone(b.status)) || Number(b.overdue) - Number(a.overdue) || String(a.due || '9999').localeCompare(String(b.due || '9999')));
  return (
    <div className="fade-up">
      <SectionTitle title="My courses" sub="Everything assigned to you and every course you joined" icon={<I.BookOpen size={19} className="text-plum" />}
        right={<Tabs value={filter} onChange={setFilter} tabs={[
          { id: 'all', label: 'All', count: by.all.length }, { id: 'todo', label: 'To do', count: by.todo.length }, { id: 'progress', label: 'In progress', count: by.progress.length },
          { id: 'done', label: 'Completed', count: by.done.length }, { id: 'overdue', label: 'Overdue', count: by.overdue.length },
        ]} />} />
      {by.overdue.length > 0 && filter !== 'done' && <div className="mb-4"><Banner tone="warn"><b>{by.overdue.length === 1 ? `"${by.overdue[0].title}" is overdue.` : `${by.overdue.length} courses are overdue.`}</b> The course stays open: please complete it as soon as possible.</Banner></div>}
      {list.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{list.map((c) => <CourseCard key={c.courseId} c={c} onOpen={() => openCourse(c)} />)}</div>
      ) : <div className="glass rounded-3xl"><Empty icon={<I.BookOpen size={24} />} title={cs.length ? 'Nothing here' : 'No courses yet'} sub={cs.length ? 'No course matches this filter.' : 'When Emami assigns a course to you, it appears here.'} /></div>}
    </div>
  );
}
