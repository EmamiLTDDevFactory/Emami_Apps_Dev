'use client';
import type { ReactNode } from 'react';
import * as I from '../icons';
import { Avatar, Empty } from '../ui';
import { fmtDate, fmtDuration, isDone } from '@/lib/format';
import type { Badge, GameStats, LearnerHome } from '@/lib/types';
import { SectionTitle } from './common';

const BADGE_ART: Record<Badge['icon'], { ic: (p: { size?: number }) => ReactNode; from: string; to: string }> = {
  step: { ic: I.Rocket, from: '#38BDF8', to: '#6366F1' },
  finish: { ic: I.Award, from: '#10B981', to: '#0D9488' },
  perfect: { ic: I.Target2, from: '#F59E0B', to: '#EF4444' },
  streak: { ic: I.Flame, from: '#FB923C', to: '#E11D48' },
  early: { ic: I.Zap, from: '#FACC15', to: '#F97316' },
  shield: { ic: I.Shield, from: '#6366F1', to: '#7C3AED' },
  scholar: { ic: I.Book, from: '#8B5CF6', to: '#EC4899' },
  speed: { ic: I.Timer, from: '#22D3EE', to: '#0EA5E9' },
};

export function BadgeIcon({ b, size = 56 }: { b: Badge; size?: number }) {
  const a = BADGE_ART[b.icon] || BADGE_ART.step;
  const Ic = a.ic;
  return (
    <span title={`${b.name}: ${b.desc}${b.earned ? '' : ' (locked)'}`} className={`relative mx-auto grid place-items-center rounded-2xl ${b.earned ? 'shine shadow-md' : 'grayscale'}`}
      style={{ width: size, height: size, background: b.earned ? `linear-gradient(135deg, ${a.from}, ${a.to})` : '#E5E7EF', opacity: b.earned ? 1 : 0.55 }}>
      <span className={b.earned ? 'text-white' : 'text-slate-400'}><Ic size={size * 0.45} /></span>
      {!b.earned && <span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-white text-slate-400 shadow ring-1 ring-slate-200"><I.Lock size={10} /></span>}
    </span>
  );
}

export function LevelBar({ g, dark }: { g: GameStats; dark?: boolean }) {
  const span = g.nextLevelXp ? g.nextLevelXp - g.levelFloorXp : 1;
  const pct = g.nextLevelXp ? Math.round(((g.xp - g.levelFloorXp) / span) * 100) : 100;
  return (
    <div className="mt-2">
      <div className={`flex items-center justify-between text-[12px] font-bold ${dark ? 'text-white/80' : 'text-sap-muted'}`}>
        <span className="flex items-center gap-1.5"><span className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-extrabold ${dark ? 'bg-orange-400 text-white' : 'bg-plum text-white'}`}>LV {g.level}</span> {g.levelName}</span>
        <span className="tabular-nums">{g.xp.toLocaleString('en-IN')}{g.nextLevelXp ? ` / ${g.nextLevelXp.toLocaleString('en-IN')}` : ''} XP</span>
      </div>
      <div className={`mt-1.5 h-2 overflow-hidden rounded-full ${dark ? 'bg-white/15' : 'bg-slate-100'}`}>
        <div className="h-full rounded-full bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400 transition-all duration-700" style={{ width: `${Math.max(3, pct)}%` }} />
      </div>
    </div>
  );
}

/** GitHub-style activity calendar for the last N weeks. */
export function StreakCalendar({ days, weeks = 12, compact }: { days: string[]; weeks?: number; compact?: boolean }) {
  const set = new Set(days);
  const today = new Date();
  const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const cols: { d: Date; on: boolean; future: boolean }[][] = [];
  const cur = new Date(end);
  cur.setDate(end.getDate() - ((end.getDay() + 6) % 7) - (weeks - 1) * 7);
  for (let w = 0; w < weeks; w += 1) {
    const col = [];
    for (let k = 0; k < 7; k += 1) {
      const ymd = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
      col.push({ d: new Date(cur), on: set.has(ymd), future: cur > end });
      cur.setDate(cur.getDate() + 1);
    }
    cols.push(col);
  }
  const sz = compact ? 'h-3 w-3' : 'h-3.5 w-3.5';
  return (
    <div>
      <div className="flex gap-[3px]">
        {cols.map((c, i) => (
          <div key={i} className="flex flex-col gap-[3px]">
            {c.map((x, j) => <span key={j} title={`${x.d.toDateString()}${x.on ? ': learned' : ''}`} className={`${sz} rounded-[3px] ${x.future ? 'bg-transparent' : x.on ? 'bg-gradient-to-br from-emerald-400 to-teal-500' : 'bg-slate-100'}`} />)}
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] font-semibold text-sap-muted">{days.length} learning day{days.length === 1 ? '' : 's'} in the last {weeks} weeks</p>
    </div>
  );
}

export default function Achievements({ home }: { home: LearnerHome }) {
  const g = home.game;
  if (!g) return <div className="glass rounded-3xl"><Empty icon={<I.Trophy size={24} />} title="Achievements are switched off" /></div>;
  const earned = g.badges.filter((b) => b.earned);
  const done = home.courses.filter((c) => isDone(c.status));
  const secs = home.courses.reduce((a, c) => a + (c.totalSec || 0), 0);
  const modulesDone = home.courses.reduce((a, c) => a + c.done, 0);
  return (
    <div className="fade-up space-y-8">
      <section className="hero-mesh grain relative overflow-hidden rounded-[28px] p-6 text-white shadow-lift sm:p-9">
        <div className="relative flex flex-wrap items-center gap-8">
          <div className="relative grid h-32 w-32 shrink-0 place-items-center rounded-full bg-gradient-to-br from-amber-300 via-orange-400 to-rose-500 shadow-[0_0_60px_rgba(251,146,60,0.45)]">
            <div className="grid h-[112px] w-[112px] place-items-center rounded-full bg-[#1B1D5C] text-center">
              <div><p className="text-[11px] font-extrabold uppercase tracking-widest text-orange-300">Level</p><p className="font-display text-[44px] font-extrabold leading-none">{g.level}</p></div>
            </div>
          </div>
          <div className="min-w-[240px] flex-1">
            <p className="text-[12px] font-extrabold uppercase tracking-[0.18em] text-orange-300">{g.levelName}</p>
            <h1 className="font-display text-[30px] font-extrabold">{g.xp.toLocaleString('en-IN')} XP</h1>
            <div className="max-w-md"><LevelBar g={g} dark /></div>
            <p className="mt-2 text-[13px] text-white/70">{g.nextLevelXp ? `${(g.nextLevelXp - g.xp).toLocaleString('en-IN')} XP to level ${g.level + 1}` : 'Top level reached. Legendary!'}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
            {[
              { l: 'Day streak', v: g.streak, s: `Best ${g.bestStreak}`, i: <I.Flame size={16} className={g.streak ? 'flame' : ''} /> },
              { l: 'Badges', v: `${earned.length}/${g.badges.length}`, s: 'earned', i: <I.Medal size={16} /> },
              { l: 'Org rank', v: g.rank.org ? `#${g.rank.org}` : '—', s: `of ${g.rank.orgSize}`, i: <I.Building size={16} /> },
              { l: 'Overall rank', v: g.rank.overall ? `#${g.rank.overall}` : '—', s: `of ${g.rank.total}`, i: <I.Crown size={16} /> },
            ].map((x) => (
              <div key={x.l} className="glass-dark rounded-2xl px-4 py-3">
                <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-white/60">{x.i} {x.l}</p>
                <p className="mt-1 font-display text-[22px] font-extrabold tabular-nums">{x.v}</p>
                <p className="text-[11px] text-white/55">{x.s}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <SectionTitle title="Badges" sub="Earn badges by learning consistently and doing well" icon={<I.Medal size={19} className="text-amber-500" />} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {g.badges.map((b) => (
            <div key={b.id} className={`glass rounded-3xl p-5 text-center transition ${b.earned ? 'card-hover' : 'opacity-80'}`}>
              <BadgeIcon b={b} size={68} />
              <p className="mt-3 font-display text-[15px] font-extrabold">{b.name}</p>
              <p className="mt-1 text-[12.5px] leading-snug text-sap-muted">{b.desc}</p>
              <p className={`mt-3 text-[11px] font-extrabold uppercase tracking-wide ${b.earned ? 'text-emerald-600' : 'text-slate-400'}`}>{b.earned ? `Earned ${b.at ? fmtDate(b.at) : ''}` : 'Locked'}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <section className="glass rounded-3xl p-6">
          <SectionTitle title="Learning activity" sub="Every square is a day you learned something" icon={<I.Activity size={19} className="text-emerald-500" />} />
          <div className="overflow-x-auto"><StreakCalendar days={g.activeDays} weeks={12} /></div>
          <dl className="mt-5 grid grid-cols-3 gap-3">
            {[['Courses done', done.length], ['Modules done', modulesDone], ['Time learning', fmtDuration(secs)]].map(([k, v]) => (
              <div key={String(k)} className="rounded-2xl bg-sap-head p-3"><dt className="text-[10.5px] font-bold uppercase tracking-wide text-sap-muted">{k}</dt><dd className="mt-0.5 font-display text-[18px] font-extrabold">{v}</dd></div>
            ))}
          </dl>
          <div className="mt-5 rounded-2xl bg-plum-soft/60 p-4 text-[12.5px] leading-relaxed text-sap-ink">
            <p className="font-bold text-plum">How to earn XP</p>
            <p className="mt-1">Complete a module +50 · pass an assessment + half your score · finish a course +200 · finish before the due date +50.</p>
          </div>
        </section>
        {home.config.leaderboardOn && (
          <section className="glass rounded-3xl p-6">
            <SectionTitle title="Leaderboard" sub="Top learners across all partners" icon={<I.Crown size={19} className="text-amber-500" />} />
            {home.leaderboard.length ? (
              <ol className="space-y-2">
                {home.leaderboard.map((r, i) => (
                  <li key={i} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${r.me ? 'bg-plum-soft ring-1 ring-plum/25' : i < 3 ? 'bg-gradient-to-r from-amber-50 to-transparent' : ''}`}>
                    <span className={`grid h-8 w-8 place-items-center rounded-full text-[13px] font-extrabold ${i === 0 ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-white shadow' : i === 1 ? 'bg-gradient-to-br from-slate-300 to-slate-400 text-white' : i === 2 ? 'bg-gradient-to-br from-orange-300 to-orange-400 text-white' : 'bg-sap-head text-sap-muted'}`}>{i === 0 ? <I.Crown size={14} /> : i + 1}</span>
                    <Avatar name={r.name} size={34} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-bold">{r.name}{r.me ? ' (you)' : ''}</span><span className="block truncate text-[11.5px] text-sap-muted">{r.org}</span></span>
                    <span className="text-[13px] font-extrabold tabular-nums text-plum">{r.xp.toLocaleString('en-IN')} XP</span>
                  </li>
                ))}
              </ol>
            ) : <p className="text-[13px] text-sap-muted">No rankings yet.</p>}
          </section>
        )}
      </div>
    </div>
  );
}
