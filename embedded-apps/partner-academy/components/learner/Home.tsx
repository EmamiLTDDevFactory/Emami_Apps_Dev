'use client';
import { useMemo } from 'react';
import * as I from '../icons';
import { Avatar, Banner, Button, Empty, Ring } from '../ui';
import { fmtDate, isDone } from '@/lib/format';
import type { LearnerHome, MyCourse } from '@/lib/types';
import { CatalogCard, CourseCard, ResumeCard } from './CourseCards';
import { SectionTitle } from './common';
import { BadgeIcon, LevelBar, StreakCalendar } from './Achievements';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function Home({ home, openCourse, resume, go, openCatalog }: {
  home: LearnerHome; openCourse: (c: MyCourse) => void; resume: (c: MyCourse) => void; go: (v: string) => void; openCatalog: (id: string) => void;
}) {
  const cs = home.courses;
  const g = home.game;
  const s = useMemo(() => {
    const done = cs.filter((c) => isDone(c.status));
    const active = cs.filter((c) => !isDone(c.status)).sort((a, b) => Number(b.overdue) - Number(a.overdue) || String(b.lastAccess || '').localeCompare(String(a.lastAccess || '')) || String(a.due || '9999').localeCompare(String(b.due || '9999')));
    const dueSoon = cs.filter((c) => !isDone(c.status) && c.due).sort((a, b) => String(a.due).localeCompare(String(b.due))).slice(0, 5);
    return { done, active, dueSoon, overdue: cs.filter((c) => c.overdue), certs: cs.filter((c) => c.certificate).length };
  }, [cs]);
  const first = home.learner.name.split(' ')[0];
  const pct = cs.length ? Math.round((s.done.length / cs.length) * 100) : 0;
  const pinned = home.announcements.filter((a) => a.pinned);
  const other = home.announcements.filter((a) => !a.pinned);

  return (
    <div className="fade-up space-y-8">
      {/* hero */}
      <section className="hero-mesh grain relative overflow-hidden rounded-[28px] p-6 text-white shadow-lift sm:p-9">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border-[40px] border-white/5" />
        <div className="relative grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <p className="text-[14px] font-semibold text-white/70">{greeting()},</p>
            <h1 className="mt-1 font-display text-[32px] font-extrabold leading-[1.05] tracking-tight sm:text-[44px]">{first} <span className="inline-block origin-[70%_70%] animate-[wave_2.2s_ease-in-out_1]">👋</span></h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/75">
              {s.overdue.length ? <>You have <b className="text-orange-300">{s.overdue.length} overdue course{s.overdue.length === 1 ? '' : 's'}</b>. A few minutes today keeps you compliant.</>
                : s.active.length ? <>You have <b className="text-white">{s.active.length} course{s.active.length === 1 ? '' : 's'}</b> in progress. Keep the momentum going.</>
                  : cs.length ? <>You are all caught up. Brilliant work!</> : <>Welcome to {home.config.portalName}. Your courses will appear here.</>}
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              {s.active[0] && <button type="button" onClick={() => resume(s.active[0])} className="btn btn-lg bg-white text-plum-deep shadow-lg hover:bg-orange-50"><I.Play size={16} /> {s.active[0].status === 'not_started' ? 'Start learning' : 'Resume learning'}</button>}
              <button type="button" onClick={() => go('courses')} className="btn btn-lg border border-white/25 bg-white/10 text-white hover:bg-white/20"><I.BookOpen size={16} /> My courses</button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="glass-dark col-span-2 flex items-center gap-4 rounded-2xl p-4">
              <Ring value={pct} size={86} stroke={9} color="#FDBA74" track="rgba(255,255,255,0.15)" sub="done" />
              <div className="min-w-0 flex-1 text-[13px] text-white/75">
                <p><b className="text-[18px] text-white tabular-nums">{s.done.length}</b> / {cs.length} courses complete</p>
                {g && <LevelBar g={g} dark />}
              </div>
            </div>
            {g && (
              <div className="glass-dark rounded-2xl p-4">
                <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white/60"><I.Flame size={13} className={g.streak ? 'flame text-orange-300' : ''} /> Streak</p>
                <p className="mt-1 font-display text-[26px] font-extrabold tabular-nums">{g.streak}<span className="ml-1 text-[13px] font-bold text-white/60">day{g.streak === 1 ? '' : 's'}</span></p>
              </div>
            )}
            <div className="glass-dark rounded-2xl p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white/60"><I.Award size={13} /> Certificates</p>
              <p className="mt-1 font-display text-[26px] font-extrabold tabular-nums">{s.certs}</p>
            </div>
            {!g && (
              <div className="glass-dark rounded-2xl p-4">
                <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white/60"><I.Alert size={13} /> Overdue</p>
                <p className="mt-1 font-display text-[26px] font-extrabold tabular-nums">{s.overdue.length}</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {pinned.map((a) => <Announce key={a.id} a={a} pinned />)}

      {s.active.length > 0 && (
        <section>
          <SectionTitle title="Continue learning" sub="Pick up right where you left off" icon={<I.PlayCircle size={19} className="text-plum" />} />
          <div className="rail -mx-1 flex gap-4 overflow-x-auto px-1 pb-2">
            {s.active.slice(0, 8).map((c) => <ResumeCard key={c.courseId} c={c} onResume={() => resume(c)} />)}
          </div>
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <section>
          <SectionTitle title="My courses" sub={`${cs.length} assigned · ${s.done.length} completed`} right={cs.length > 3 ? <Button size="sm" onClick={() => go('courses')}>See all <I.ArrowRight size={13} /></Button> : undefined} />
          {cs.length === 0 ? (
            <div className="glass rounded-3xl"><Empty icon={<I.BookOpen size={24} />} title="No courses assigned yet" sub="When Emami assigns a course to you, it appears here and you get an email." /></div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
              {[...s.active, ...s.done].slice(0, 6).map((c) => <CourseCard key={c.courseId} c={c} onOpen={() => openCourse(c)} />)}
            </div>
          )}
        </section>

        <aside className="space-y-5">
          <section className="glass rounded-3xl p-5">
            <h3 className="flex items-center gap-2 font-display text-[15px] font-extrabold"><I.Calendar size={16} className="text-plum" /> Coming up</h3>
            {s.dueSoon.length ? (
              <ol className="mt-4 space-y-3">
                {s.dueSoon.map((c) => {
                  const d = new Date(`${c.due}T00:00:00`);
                  return (
                    <li key={c.courseId}>
                      <button type="button" onClick={() => openCourse(c)} className="flex w-full items-center gap-3 rounded-2xl p-1.5 text-left transition hover:bg-sap-head">
                        <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-center leading-none ${c.overdue ? 'bg-rose-50 text-rose-700' : (c.daysLeft ?? 99) <= 3 ? 'bg-amber-50 text-amber-700' : 'bg-plum-soft text-plum'}`}>
                          <span><span className="block text-[17px] font-extrabold">{d.getDate()}</span><span className="block text-[10px] font-extrabold uppercase">{d.toLocaleDateString('en-GB', { month: 'short' })}</span></span>
                        </span>
                        <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-bold">{c.title}</span><span className={`block text-[11.5px] font-semibold ${c.overdue ? 'text-rose-600' : 'text-sap-muted'}`}>{c.overdue ? `${-(c.daysLeft || 0)} days overdue` : c.daysLeft === 0 ? 'Due today' : `${c.daysLeft} days left`} · {c.pct}%</span></span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            ) : <p className="mt-3 text-[13px] text-sap-muted">Nothing due. Enjoy learning at your own pace.</p>}
          </section>

          {g && home.config.gamificationOn && (
            <section className="glass rounded-3xl p-5">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-[15px] font-extrabold"><I.Trophy size={16} className="text-amber-500" /> Achievements</h3>
                <button type="button" onClick={() => go('achievements')} className="text-[12px] font-bold text-plum hover:underline">View all</button>
              </div>
              <div className="mt-4 grid grid-cols-4 gap-2">
                {g.badges.slice(0, 8).map((b) => <BadgeIcon key={b.id} b={b} size={48} />)}
              </div>
              <div className="mt-4"><StreakCalendar days={g.activeDays} weeks={12} compact /></div>
            </section>
          )}

          {home.config.leaderboardOn && home.leaderboard.length > 0 && (
            <section className="glass rounded-3xl p-5">
              <h3 className="flex items-center gap-2 font-display text-[15px] font-extrabold"><I.Crown size={16} className="text-amber-500" /> Top learners</h3>
              <ol className="mt-3 space-y-1.5">
                {home.leaderboard.slice(0, 5).map((r, i) => (
                  <li key={i} className={`flex items-center gap-3 rounded-xl px-2.5 py-2 ${r.me ? 'bg-plum-soft ring-1 ring-plum/20' : ''}`}>
                    <span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-extrabold ${i === 0 ? 'bg-amber-400 text-white' : i === 1 ? 'bg-slate-300 text-white' : i === 2 ? 'bg-orange-300 text-white' : 'bg-sap-head text-sap-muted'}`}>{i + 1}</span>
                    <Avatar name={r.name} size={28} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-bold">{r.name}{r.me ? ' (you)' : ''}</span><span className="block truncate text-[11px] text-sap-muted">{r.org}</span></span>
                    <span className="text-[12px] font-extrabold tabular-nums text-plum">{r.xp.toLocaleString('en-IN')} XP</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {other.map((a) => <Announce key={a.id} a={a} />)}
        </aside>
      </div>

      {home.config.catalogOn && home.catalog.length > 0 && (
        <section>
          <SectionTitle title="Explore more" sub="Optional courses you can join any time" icon={<I.Compass size={19} className="text-plum" />} right={<Button size="sm" onClick={() => go('explore')}>Browse catalog <I.ArrowRight size={13} /></Button>} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {home.catalog.slice(0, 4).map((c) => <CatalogCard key={c.courseId} c={c} onOpen={() => openCatalog(c.courseId)} />)}
          </div>
        </section>
      )}
    </div>
  );
}

function Announce({ a, pinned }: { a: LearnerHome['announcements'][number]; pinned?: boolean }) {
  const tone = a.tone === 'warning' ? 'warn' : a.tone === 'success' ? 'ok' : 'info';
  if (pinned) {
    return (
      <Banner tone={tone}>
        <span className="flex flex-wrap items-baseline gap-x-2"><I.Pin size={13} className="inline" /><b>{a.title}</b><span className="whitespace-pre-line">{a.body}</span></span>
      </Banner>
    );
  }
  return (
    <section className="glass rounded-3xl p-5">
      <p className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-orange"><I.Megaphone size={13} /> Announcement · {fmtDate(a.at)}</p>
      <h3 className="mt-1.5 font-display text-[15px] font-extrabold">{a.title}</h3>
      <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-sap-muted">{a.body}</p>
    </section>
  );
}
