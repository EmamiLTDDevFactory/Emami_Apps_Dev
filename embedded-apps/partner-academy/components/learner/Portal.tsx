'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as I from '../icons';
import Player from '../Player';
import { Avatar, Banner, Button, Drawer, Empty, Field, Modal, ModuleChip, Progress, Ring, Skeleton, StatusChip, Tabs, useUi } from '../ui';
import { errText, launchModule, learnerHome, saveProfile } from '@/lib/api';
import { downloadCertificate } from '@/lib/certificate';
import { colorOf, fmtDate, fmtDuration, isDone } from '@/lib/format';
import type { Launch, LearnerHome, MyCourse, MyModule } from '@/lib/types';

type Auth = 'learner' | { bearer: string };
type View = 'learning' | 'certificates' | 'profile';
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export default function Portal({ auth = 'learner', onSignOut, onExitViewAs }: { auth?: Auth; onSignOut?: () => void; onExitViewAs?: () => void }) {
  const { toast } = useUi();
  const [home, setHome] = useState<LearnerHome | null>(null);
  const [err, setErr] = useState('');
  const [view, setView] = useState<View>('learning');
  const [outline, setOutline] = useState<string | null>(null);
  const [playing, setPlaying] = useState<{ launch: Launch; course: MyCourse; idx: number } | null>(null);
  const [celebrate, setCelebrate] = useState<MyCourse | null>(null);
  const [pendingDone, setPendingDone] = useState<string[]>([]);

  const load = useCallback(async () => {
    try { setHome(await learnerHome(auth)); setErr(''); } catch (e) { setErr(errText(e)); }
  }, [auth]);
  useEffect(() => { void load(); }, [load]);

  const start = async (course: MyCourse, mod: MyModule) => {
    try {
      const launch = await launchModule(course.courseId, mod.id, auth);
      setPlaying({ launch, course, idx: course.modules.findIndex((m) => m.id === mod.id) });
    } catch (e) { toast(errText(e), 'error'); }
  };
  const open = (c: MyCourse) => {
    if (c.modules.length === 1 && !c.modules[0].locked) void start(c, c.modules[0]);
    else setOutline(c.courseId);
  };
  const closePlayer = async (changed: boolean) => {
    setPlaying(null);
    if (changed) {
      const before = home;
      const fresh = await learnerHome(auth).catch(() => null);
      if (fresh) {
        setHome(fresh);
        const newly = fresh.courses.find((c) => c.certificate && !before?.courses.find((b) => b.courseId === c.courseId)?.certificate);
        if (newly || pendingDone.length) { setCelebrate(newly || fresh.courses.find((c) => pendingDone.includes(c.title)) || null); setOutline(null); }
      }
      setPendingDone([]);
    }
  };

  if (err && !home) {
    return (
      <div className="grid min-h-[100dvh] place-items-center p-6">
        <div className="glass max-w-md rounded-2xl p-6 text-center">
          <Banner tone="error">{err}</Banner>
          <div className="mt-4 flex justify-center gap-2"><Button onClick={() => void load()}>Try again</Button>{onSignOut && <Button variant="primary" onClick={onSignOut}>Sign in again</Button>}</div>
        </div>
      </div>
    );
  }

  const current = outline ? home?.courses.find((c) => c.courseId === outline) || null : null;
  return (
    <div className="aurora min-h-[100dvh]">
      {home?.viewAs && (
        <div className="sticky top-0 z-40 flex flex-wrap items-center justify-center gap-3 bg-amber-400 px-4 py-2 text-[13px] font-bold text-amber-950">
          <I.Eye size={16} /> Viewing as {home.learner.name} ({home.learner.email}). Read only: modules open in preview and nothing is recorded.
          {onExitViewAs && <button type="button" onClick={onExitViewAs} className="rounded-lg bg-amber-950 px-3 py-1 text-[12px] text-white">Back to admin</button>}
        </div>
      )}
      <Header home={home} view={view} setView={setView} onSignOut={home?.viewAs ? undefined : onSignOut} />
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
        {!home ? <Loading /> : view === 'learning' ? <MyLearning home={home} open={open} openOutline={setOutline} /> : view === 'certificates' ? <Certificates home={home} /> : <Profile home={home} onSaved={load} readOnly={!!home.viewAs} />}
      </main>
      {current && home && (
        <Outline course={current} today={home.today} onClose={() => setOutline(null)} onStart={(m) => void start(current, m)} onCertificate={() => void certFor(home, current)} />
      )}
      {playing && (
        <Player launch={playing.launch} heading={playing.course.title} step={playing.course.modules.length > 1 ? `Module ${playing.idx + 1} of ${playing.course.modules.length}` : undefined}
          onClose={(c) => void closePlayer(c)} onDone={(titles) => setPendingDone(titles)} />
      )}
      {celebrate && home && (
        <Modal title="" onClose={() => setCelebrate(null)} width="max-w-md">
          <div className="py-2 text-center">
            <div className="relative mx-auto h-20 w-20">
              <span className="absolute inset-0 animate-ping rounded-full bg-emerald-300/40" />
              <span className="relative grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-lg"><I.Award size={38} /></span>
            </div>
            <h3 className="mt-5 font-display text-[22px] font-extrabold">Congratulations, {home.learner.name.split(' ')[0]}!</h3>
            <p className="mt-2 text-[14px] text-sap-muted">You have completed <b className="text-sap-ink">{celebrate.title}</b>. Your certificate is ready.</p>
            <div className="mt-6 flex justify-center gap-2">
              <Button onClick={() => setCelebrate(null)}>Close</Button>
              <Button variant="success" onClick={() => { void certFor(home, celebrate); setCelebrate(null); }}><I.Download size={15} /> Download certificate</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function certFor(home: LearnerHome, c: MyCourse) {
  if (!c.certificate) return;
  const verifyUrl = `${window.location.origin}${BASE}/?verify=${c.certificate.id}`;
  return downloadCertificate({
    id: c.certificate.id, name: home.learner.name, course: c.title, organisation: home.learner.org, completedOn: fmtDate(c.completedAt || c.certificate.issuedAt),
    score: c.score, portalName: home.config.portalName, orgName: home.config.orgName, note: home.config.certNote, verifyUrl,
  });
}

function Header({ home, view, setView, onSignOut }: { home: LearnerHome | null; view: View; setView: (v: View) => void; onSignOut?: () => void }) {
  const [menu, setMenu] = useState(false);
  const certs = home?.courses.filter((c) => c.certificate).length || 0;
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-gradient-to-r from-[#1E2470] via-[#2D2B78] to-[#3F2A9E] text-white shadow-lg">
      <div className="banner-line h-1" aria-hidden="true" />
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-2.5 sm:px-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${BASE}/emami-group-logo.png`} alt="Emami" className="h-10 w-auto rounded-lg bg-white px-1.5 py-0.5" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[16px] font-extrabold leading-tight">{home?.config.portalName || 'Emami Partner Academy'}</p>
          <p className="truncate text-[11px] text-white/65">{home?.config.orgName || 'Emami Limited'}</p>
        </div>
        <nav className="order-3 flex w-full gap-1 sm:order-none sm:w-auto" aria-label="Sections">
          {([['learning', 'My Learning', I.BookOpen], ['certificates', 'Certificates', I.Award], ['profile', 'Profile', I.User]] as const).map(([id, label, Ic]) => (
            <button key={id} type="button" onClick={() => setView(id)} aria-current={view === id ? 'page' : undefined}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-bold transition sm:flex-none ${view === id ? 'bg-white text-navy shadow' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}>
              <Ic size={15} /> {label}
              {id === 'certificates' && certs > 0 && <span className={`rounded-full px-1.5 text-[10.5px] ${view === id ? 'bg-plum-soft text-plum' : 'bg-white/20'}`}>{certs}</span>}
            </button>
          ))}
        </nav>
        {home && (
          <div className="relative">
            <button type="button" onClick={() => setMenu(!menu)} className="flex items-center gap-2 rounded-full border border-white/20 bg-white/10 py-1 pl-1 pr-3 hover:bg-white/15" aria-expanded={menu}>
              <Avatar name={home.learner.name} size={30} />
              <span className="hidden max-w-[140px] truncate text-[12.5px] font-bold md:block">{home.learner.name}</span>
              <I.ChevronDown size={14} />
            </button>
            {menu && (
              <div className="pop-in absolute right-0 top-full z-40 mt-2 w-64 overflow-hidden rounded-2xl bg-white text-sap-ink shadow-pop ring-1 ring-sap-line" onMouseLeave={() => setMenu(false)}>
                <div className="border-b border-sap-line px-4 py-3">
                  <p className="truncate text-[13.5px] font-bold">{home.learner.name}</p>
                  <p className="truncate text-[12px] text-sap-muted">{home.learner.email}</p>
                  {home.learner.org && <p className="mt-1 truncate text-[11.5px] font-semibold text-plum">{home.learner.org}</p>}
                </div>
                <button type="button" onClick={() => { setView('profile'); setMenu(false); }} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-[13px] hover:bg-sap-head"><I.User size={15} /> My profile</button>
                {onSignOut && <button type="button" onClick={onSignOut} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-[13px] text-rose-600 hover:bg-rose-50"><I.LogOut size={15} /> Sign out</button>}
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

function Loading() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-44" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><Skeleton className="h-64" /><Skeleton className="h-64" /><Skeleton className="h-64" /></div>
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

type Filter = 'all' | 'todo' | 'progress' | 'done' | 'overdue';
function MyLearning({ home, open, openOutline }: { home: LearnerHome; open: (c: MyCourse) => void; openOutline: (id: string) => void }) {
  const [filter, setFilter] = useState<Filter>('all');
  const cs = home.courses;
  const done = cs.filter((c) => isDone(c.status));
  const overdue = cs.filter((c) => c.overdue);
  const inProg = cs.filter((c) => c.status === 'in_progress' || c.status === 'failed');
  const todo = cs.filter((c) => c.status === 'not_started');
  const resume = [...inProg].sort((a, b) => String(b.lastAccess || '').localeCompare(String(a.lastAccess || '')))[0] || todo.sort((a, b) => String(a.due || '9999').localeCompare(String(b.due || '9999')))[0];
  const totalMods = cs.reduce((a, c) => a + c.total, 0);
  const doneMods = cs.reduce((a, c) => a + c.done, 0);
  const list = useMemo(() => {
    const by = { all: cs, todo, progress: inProg, done, overdue }[filter];
    return [...by].sort((a, b) => Number(isDone(a.status)) - Number(isDone(b.status)) || Number(b.overdue) - Number(a.overdue) || String(a.due || '9999').localeCompare(String(b.due || '9999')));
  }, [cs, filter]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="fade-up space-y-6">
      {/* hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2740B5] via-[#3732A8] to-[#5B2DB1] p-6 text-white shadow-lift sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-white/10 blur-xl" />
        <div className="pointer-events-none absolute bottom-0 right-1/3 h-40 w-40 rounded-full bg-orange-400/20 blur-2xl" />
        <div className="relative flex flex-wrap items-center gap-6">
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-white/75">{greeting()},</p>
            <h1 className="mt-0.5 font-display text-[28px] font-extrabold leading-tight sm:text-[34px]">{home.learner.name}</h1>
            <p className="mt-1 text-[13.5px] text-white/75">{home.learner.org}{home.learner.ptype ? ` · ${home.learner.ptype}` : ''}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              {[
                { l: 'Assigned', v: cs.length, i: <I.BookOpen size={14} /> },
                { l: 'In progress', v: inProg.length, i: <I.PlayCircle size={14} /> },
                { l: 'Completed', v: done.length, i: <I.CheckCircle size={14} /> },
                { l: 'Overdue', v: overdue.length, i: <I.Alert size={14} />, warn: overdue.length > 0 },
              ].map((s) => (
                <span key={s.l} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] font-bold ring-1 ${s.warn ? 'bg-amber-400/90 text-amber-950 ring-amber-300' : 'bg-white/12 ring-white/20'}`}>{s.i}<span className="tabular-nums text-[15px]">{s.v}</span> {s.l}</span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-4 rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur">
            <Ring value={cs.length ? (done.length / cs.length) * 100 : 0} size={104} stroke={10} color="#FDBA74" track="rgba(255,255,255,0.18)" sub="complete" />
            <div className="text-[12.5px] leading-relaxed text-white/80">
              <p><b className="text-[15px] text-white tabular-nums">{done.length}</b> of {cs.length} courses</p>
              <p><b className="text-[15px] text-white tabular-nums">{doneMods}</b> of {totalMods} modules</p>
              <p><b className="text-[15px] text-white tabular-nums">{cs.filter((c) => c.certificate).length}</b> certificates</p>
            </div>
          </div>
        </div>
      </section>

      {overdue.length > 0 && (
        <Banner tone="warn">
          <b>{overdue.length === 1 ? `"${overdue[0].title}" is overdue.` : `${overdue.length} courses are overdue.`}</b> The course stays open: please complete it as soon as possible.
        </Banner>
      )}

      {resume && !isDone(resume.status) && (
        <section className="glass flex flex-wrap items-center gap-4 overflow-hidden rounded-2xl p-4 sm:p-5">
          <CourseBadge c={resume} size={56} />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-orange">{resume.status === 'not_started' ? 'Up next' : 'Continue where you left off'}</p>
            <p className="truncate font-display text-[17px] font-extrabold">{resume.title}</p>
            <div className="mt-2 flex items-center gap-3"><Progress value={resume.pct} className="max-w-xs" /><span className="text-[12px] font-semibold text-sap-muted">{resume.done}/{resume.total} modules</span><DueText c={resume} /></div>
          </div>
          <Button variant="primary" size="lg" onClick={() => open(resume)}><I.Play size={15} /> {resume.status === 'not_started' ? 'Start' : 'Resume'}</Button>
        </section>
      )}

      <section>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h2 className="flex-1 font-display text-[19px] font-extrabold">My courses</h2>
          <Tabs value={filter} onChange={setFilter} tabs={[
            { id: 'all', label: 'All', count: cs.length }, { id: 'todo', label: 'To do', count: todo.length }, { id: 'progress', label: 'In progress', count: inProg.length },
            { id: 'done', label: 'Completed', count: done.length }, { id: 'overdue', label: 'Overdue', count: overdue.length },
          ]} />
        </div>
        {cs.length === 0 ? (
          <div className="glass rounded-2xl"><Empty icon={<I.BookOpen size={24} />} title="No courses assigned yet" sub="When Emami assigns a course to you, it appears here and you get an email." /></div>
        ) : list.length === 0 ? (
          <div className="glass rounded-2xl"><Empty title="Nothing here" sub="No course matches this filter." /></div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c) => <CourseCard key={c.courseId} c={c} onOpen={() => open(c)} onOutline={() => openOutline(c.courseId)} />)}
          </div>
        )}
      </section>
    </div>
  );
}

function CourseBadge({ c, size = 48 }: { c: Pick<MyCourse, 'color' | 'title'>; size?: number }) {
  const col = colorOf(c.color);
  return (
    <span className="grid shrink-0 place-items-center rounded-2xl text-white shadow-md" style={{ width: size, height: size, background: `linear-gradient(135deg, ${col.from}, ${col.to})` }}>
      <I.BookOpen size={size * 0.45} />
    </span>
  );
}

function DueText({ c }: { c: MyCourse }) {
  if (isDone(c.status)) return <span className="flex items-center gap-1 text-[12px] font-bold text-emerald-600"><I.CheckCircle size={13} /> Completed {fmtDate(c.completedAt)}</span>;
  if (!c.due) return <span className="text-[12px] text-sap-muted">No due date</span>;
  if (c.overdue) return <span className="flex items-center gap-1 text-[12px] font-bold text-rose-600"><I.Alert size={13} /> Overdue by {-(c.daysLeft || 0)} day{c.daysLeft === -1 ? '' : 's'}</span>;
  const d = c.daysLeft ?? 0;
  return <span className={`flex items-center gap-1 text-[12px] font-bold ${d <= 3 ? 'text-amber-600' : 'text-sap-muted'}`}><I.Calendar size={13} /> {d === 0 ? 'Due today' : `Due in ${d} day${d === 1 ? '' : 's'}`} · {fmtDate(c.due)}</span>;
}

function CourseCard({ c, onOpen, onOutline }: { c: MyCourse; onOpen: () => void; onOutline: () => void }) {
  const col = colorOf(c.color);
  const mins = c.modules.reduce((a, m) => a + (m.durationMin || 0), 0);
  const done = isDone(c.status);
  return (
    <article className="glass card-hover flex flex-col overflow-hidden rounded-2xl">
      <div className="relative h-28 overflow-hidden px-4 pt-3 text-white" style={{ background: `linear-gradient(135deg, ${col.from}, ${col.to})` }}>
        <svg className="absolute -right-6 -top-6 opacity-20" width="150" height="150" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="none" stroke="white" strokeWidth="8" /><circle cx="50" cy="50" r="22" fill="none" stroke="white" strokeWidth="6" /></svg>
        <div className="relative flex items-start justify-between gap-2">
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider">{c.category || 'Course'}</span>
          {done ? <span className="flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10.5px] font-extrabold text-emerald-600"><I.CheckCircle size={12} /> Done</span>
            : c.overdue ? <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-extrabold text-rose-600">Overdue</span>
              : c.cycle ? <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10.5px] font-bold">Mandatory</span> : null}
        </div>
        <div className="relative mt-5 flex items-center gap-3 text-[11.5px] font-semibold text-white/90">
          <span className="flex items-center gap-1"><I.Layers size={13} /> {c.total} module{c.total === 1 ? '' : 's'}</span>
          {mins > 0 && <span className="flex items-center gap-1"><I.Clock size={13} /> {mins} min</span>}
          {c.sequential && c.total > 1 && <span className="flex items-center gap-1"><I.Lock size={12} /> In order</span>}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-[16px] font-extrabold leading-snug">{c.title}</h3>
        {c.description && <p className="mt-1 line-clamp-2 text-[12.5px] text-sap-muted">{c.description}</p>}
        <div className="mt-auto pt-4">
          <div className="mb-1.5 flex items-center justify-between text-[11.5px] font-semibold text-sap-muted"><span>{c.done} of {c.total} modules</span><span className="tabular-nums">{c.pct}%</span></div>
          <Progress value={c.pct} tone={done ? 'green' : c.overdue ? 'orange' : 'plum'} />
          <div className="mt-3"><DueText c={c} /></div>
          <div className="mt-4 flex gap-2">
            <Button variant={done ? 'secondary' : 'primary'} className="flex-1" onClick={onOpen}>
              {done ? <><I.Refresh size={14} /> Review</> : c.status === 'not_started' ? <><I.Play size={14} /> Start course</> : <><I.Play size={14} /> Continue</>}
            </Button>
            {c.total > 1 && <Button onClick={onOutline} aria-label="Course outline"><I.ClipboardList size={15} /></Button>}
          </div>
        </div>
      </div>
    </article>
  );
}

function Outline({ course, onClose, onStart, onCertificate }: { course: MyCourse; today: string; onClose: () => void; onStart: (m: MyModule) => void; onCertificate: () => void }) {
  const col = colorOf(course.color);
  const next = course.modules.find((m) => !isDone(m.status) && !m.locked);
  return (
    <Drawer onClose={onClose} width="max-w-xl"
      title={<span className="flex items-center gap-3"><CourseBadge c={course} size={40} /><span>{course.title}</span></span>}
      sub={<span className="flex flex-wrap items-center gap-2 pt-1"><StatusChip status={course.status} /> <DueText c={course} /></span>}
      footer={course.certificate
        ? <Button variant="success" onClick={onCertificate}><I.Download size={15} /> Download certificate</Button>
        : next ? <Button variant="primary" onClick={() => onStart(next)}><I.Play size={14} /> {next.status === 'not_attempted' ? 'Start' : 'Resume'} module {course.modules.indexOf(next) + 1}</Button> : null}>
      {course.description && <p className="text-[13.5px] leading-relaxed text-sap-muted">{course.description}</p>}
      <div className="mt-4 rounded-2xl p-4" style={{ background: col.soft }}>
        <div className="flex items-center justify-between text-[12.5px] font-bold" style={{ color: col.text }}><span>Your progress</span><span>{course.done} of {course.total} modules · {course.pct}%</span></div>
        <Progress value={course.pct} className="mt-2 bg-white" tone={isDone(course.status) ? 'green' : 'plum'} />
        {course.sequential && course.total > 1 && <p className="mt-2 text-[12px]" style={{ color: col.text }}><I.Lock size={11} className="mr-1 inline" />Modules unlock in order: finish one to open the next.</p>}
      </div>
      <ol className="mt-5 space-y-2.5">
        {course.modules.map((m, i) => {
          const done = isDone(m.status);
          const isNext = next?.id === m.id;
          return (
            <li key={m.id} className={`flex items-center gap-3 rounded-2xl border p-3 transition ${isNext ? 'border-plum/40 bg-plum-soft/60 shadow-sm' : 'border-sap-line bg-white'} ${m.locked ? 'opacity-70' : ''}`}>
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[13px] font-extrabold ${done ? 'bg-emerald-500 text-white' : m.locked ? 'bg-slate-100 text-slate-400' : isNext ? 'bg-plum text-white' : 'bg-sap-head text-sap-ink'}`}>
                {done ? <I.Check size={16} /> : m.locked ? <I.Lock size={14} /> : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-bold">{m.title}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11.5px] text-sap-muted">
                  <span className="flex items-center gap-1">{m.type === 'video' ? <I.Video size={12} /> : <I.Package size={12} />}{m.type === 'video' ? 'Video' : 'Interactive'}</span>
                  {m.durationMin ? <span>· {m.durationMin} min</span> : null}
                  {m.score !== null && m.score !== undefined ? <span>· Score {Math.round(Number(m.score))}%</span> : null}
                  {m.locked && <span>· Unlocks after module {i}</span>}
                </p>
              </div>
              <span className="hidden sm:block"><ModuleChip status={m.status} /></span>
              <Button size="sm" variant={isNext ? 'primary' : 'secondary'} disabled={m.locked} onClick={() => onStart(m)}>
                {m.locked ? 'Locked' : done ? 'Review' : m.status === 'not_attempted' ? 'Start' : 'Resume'}
              </Button>
            </li>
          );
        })}
      </ol>
    </Drawer>
  );
}

function Certificates({ home }: { home: LearnerHome }) {
  const { toast } = useUi();
  const list = home.courses.filter((c) => c.certificate);
  if (!list.length) return <div className="glass fade-up rounded-2xl"><Empty icon={<I.Award size={24} />} title="No certificates yet" sub="Finish every module of a course and its certificate appears here, ready to download." /></div>;
  return (
    <div className="fade-up">
      <h2 className="mb-4 font-display text-[19px] font-extrabold">My certificates</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {list.map((c) => (
          <article key={c.courseId} className="glass card-hover relative overflow-hidden rounded-2xl p-5">
            <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-gradient-to-br from-orange-200/60 to-violet-200/60" />
            <div className="relative flex items-start gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md"><I.Medal size={26} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-orange">Certificate of completion</p>
                <h3 className="mt-0.5 font-display text-[16px] font-extrabold leading-snug">{c.title}</h3>
                <p className="mt-1 text-[12.5px] text-sap-muted">Completed {fmtDate(c.completedAt || c.certificate!.issuedAt)}{c.score !== null ? ` · Score ${Math.round(Number(c.score))}%` : ''}</p>
                <p className="mt-1 font-mono text-[11.5px] text-sap-muted">ID {c.certificate!.id}</p>
              </div>
            </div>
            <div className="relative mt-4 flex gap-2">
              <Button variant="primary" onClick={() => void certFor(home, c)}><I.Download size={15} /> Download PDF</Button>
              <Button onClick={() => { void navigator.clipboard?.writeText(`${window.location.origin}${BASE}/?verify=${c.certificate!.id}`); toast('Verification link copied'); }}><I.Link size={14} /> Copy verify link</Button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function Profile({ home, onSaved, readOnly }: { home: LearnerHome; onSaved: () => void; readOnly: boolean }) {
  const { toast } = useUi();
  const [phone, setPhone] = useState(home.learner.phone || '');
  const [busy, setBusy] = useState(false);
  const l = home.learner;
  const totalSec = home.courses.reduce((a, c) => a + (c.totalSec || 0), 0);
  return (
    <div className="fade-up grid gap-5 lg:grid-cols-[1.3fr_1fr]">
      <section className="glass rounded-2xl p-6">
        <div className="flex items-center gap-4">
          <Avatar name={l.name} size={64} />
          <div className="min-w-0">
            <h2 className="truncate font-display text-[21px] font-extrabold">{l.name}</h2>
            <p className="truncate text-[13px] text-sap-muted">{l.email}</p>
          </div>
        </div>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          {[['Organisation', l.org || '—'], ['Type of partner', l.ptype || '—'], ['Added on', fmtDate(l.joinDate)], ['Learning time', fmtDuration(totalSec)]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-sap-head px-4 py-3"><dt className="text-[11px] font-bold uppercase tracking-wide text-sap-muted">{k}</dt><dd className="mt-0.5 text-[14px] font-bold">{v}</dd></div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap items-end gap-3">
          <Field label="Mobile number" hint="Optional, 10 digits" className="w-56"><input className="field" inputMode="numeric" value={phone} disabled={readOnly} onChange={(e) => setPhone(e.target.value)} /></Field>
          <Button variant="primary" busy={busy} disabled={readOnly || phone === (l.phone || '')} onClick={async () => {
            setBusy(true);
            try { await saveProfile(phone); toast('Mobile number saved'); onSaved(); } catch (e) { toast(errText(e), 'error'); } finally { setBusy(false); }
          }}>Save</Button>
        </div>
        <p className="mt-4 text-[12px] text-sap-muted">To change your name, email ID or organisation, contact your Emami contact.</p>
      </section>
      <section className="glass rounded-2xl p-6">
        <h3 className="font-display text-[15px] font-extrabold">Your Emami contact</h3>
        {home.spoc ? (
          <div className="mt-4 flex items-start gap-3">
            <Avatar name={home.spoc.name} size={44} />
            <div className="min-w-0 text-[13px]">
              <p className="font-bold">{home.spoc.name}</p>
              {home.spoc.dept && <p className="text-sap-muted">{home.spoc.dept}</p>}
              {home.spoc.email && <a className="mt-2 flex items-center gap-1.5 font-semibold text-plum hover:underline" href={`mailto:${home.spoc.email}`}><I.Mail size={14} /> {home.spoc.email}</a>}
              {home.spoc.phone && <a className="mt-1 flex items-center gap-1.5 font-semibold text-plum hover:underline" href={`tel:${home.spoc.phone}`}><I.Phone size={14} /> {home.spoc.phone}</a>}
            </div>
          </div>
        ) : <p className="mt-3 text-[13px] text-sap-muted">No Emami contact is set for you yet.</p>}
        <div className="mt-6 rounded-xl bg-plum-soft/70 p-4 text-[12.5px] leading-relaxed text-sap-ink">
          <p className="flex items-center gap-1.5 font-bold text-plum"><I.Shield size={14} /> Signing in</p>
          <p className="mt-1">You sign in with your official email ID and a one-time code. There is no password to remember or share.</p>
        </div>
      </section>
    </div>
  );
}
