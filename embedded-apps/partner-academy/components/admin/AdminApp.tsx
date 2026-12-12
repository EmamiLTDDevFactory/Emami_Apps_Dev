'use client';
import { useCallback, useEffect, useMemo, useState, type ComponentType } from 'react';
import * as I from '../icons';
import Player from '../Player';
import Portal from '../learner/Portal';
import { Avatar, Banner, Button, Modal, Skeleton, useLoad, useUi } from '../ui';
import { bootstrap, errText, outbox, overview, previewModule, viewAs as viewAsApi } from '@/lib/api';
import { ago } from '@/lib/format';
import type { AdminMe, AssignmentRow, Bootstrap, Launch, Learner, Module } from '@/lib/types';
import { DataCtx, buildMaps, type AdminData } from './data';
import { NativePreview } from './kit';
import CommandPalette, { buildItems } from './CommandPalette';
import Dashboard from './Dashboard';
import Learners from './Learners';
import Courses from './Courses';
import Assignments from './Assignments';
import Reports from './Reports';
import Analytics from './Analytics';
import Announcements from './Announcements';
import Roles from './Roles';
import Settings from './Settings';
import MasterData from './MasterData';
import Logs from './Logs';

type ScreenProps = { arg?: string; nonce?: number };
type Screen = { id: string; label: string; hint: string; group: string; key: string; icon: ComponentType<{ size?: number }>; Comp: ComponentType<ScreenProps>; superOnly?: boolean };
const SCREENS: Screen[] = [
  { id: 'dashboard', label: 'Dashboard', hint: 'Compliance at a glance', group: 'Overview', key: 'd', icon: I.Gauge, Comp: Dashboard },
  { id: 'courses', label: 'Courses & Modules', hint: 'Lessons, quizzes, SCORM, video, PDF', group: 'Content', key: 'c', icon: I.BookOpen, Comp: Courses },
  { id: 'learners', label: 'Learners', hint: 'Partners, approvals, import', group: 'People', key: 'l', icon: I.Users, Comp: Learners },
  { id: 'assignments', label: 'Assignments', hint: 'Due dates, reminders, progress', group: 'People', key: 'a', icon: I.ClipboardList, Comp: Assignments },
  { id: 'announcements', label: 'Announcements', hint: 'News on learner home pages', group: 'People', key: 'n', icon: I.Megaphone, Comp: Announcements },
  { id: 'analytics', label: 'Analytics', hint: 'Engagement, quizzes, ratings', group: 'Insights', key: 'y', icon: I.TrendingUp, Comp: Analytics },
  { id: 'reports', label: 'Reports', hint: 'Compliance, export to Excel', group: 'Insights', key: 'r', icon: I.Chart, Comp: Reports },
  { id: 'settings', label: 'Settings', hint: 'Portal, reminders, engagement', group: 'Configure', key: 's', icon: I.Settings, Comp: Settings },
  { id: 'master', label: 'Master Data', hint: 'Organisations, contacts, types', group: 'Configure', key: 'm', icon: I.Database, Comp: MasterData },
  { id: 'roles', label: 'Roles & Access', hint: 'Who administers the Academy', group: 'Configure', key: 'o', icon: I.Shield, Comp: Roles, superOnly: true },
  { id: 'logs', label: 'Email & Audit Log', hint: 'What was sent, who changed what', group: 'Configure', key: 'g', icon: I.History, Comp: Logs },
];
const PANE_KEY = 'partner-academy:menu-collapsed';
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const prettyName = (email: string) => email.split('@')[0].split(/[._-]+/).filter(Boolean).map((p) => p[0].toUpperCase() + p.slice(1)).join(' ');

export default function AdminApp({ me, onOpenSignIn }: { me: AdminMe; onOpenSignIn: () => void }) {
  const { toast } = useUi();
  const screens = useMemo(() => SCREENS.filter((s) => !s.superOnly || me.isSuper), [me.isSuper]);
  const [boot, setBoot] = useState<Bootstrap | null>(null);
  const [rows, setRows] = useState<AssignmentRow[]>([]);
  const [today, setToday] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [screen, setScreen] = useState('dashboard');
  const [args, setArgs] = useState<Record<string, { arg?: string; n: number }>>({});
  const [visited, setVisited] = useState<Set<string>>(() => new Set(['dashboard']));
  const [wide, setWide] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [viewing, setViewing] = useState<{ token: string } | null>(null);
  const [previewing, setPreviewing] = useState<Launch | null>(null);
  const [nativePreview, setNativePreview] = useState<Module | null>(null);
  const [palette, setPalette] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  const [bell, setBell] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const mails = useLoad(outbox, [boot]);

  const reload = useCallback(async () => {
    setBusy(true);
    try {
      const [b, o] = await Promise.all([bootstrap(), overview()]);
      setBoot(b); setRows(o.rows); setToday(o.today); setErr('');
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => {
    const check = () => setWide(window.innerWidth >= 1024);
    check();
    window.addEventListener('resize', check);
    try { setCollapsed(window.localStorage.getItem(PANE_KEY) === '1'); } catch { /* storage blocked */ }
    const h = window.location.hash.slice(1);
    if (screens.some((s) => s.id === h)) { setScreen(h); setVisited(new Set([h])); }
    return () => window.removeEventListener('resize', check);
  }, []);

  const go = useCallback((id: string, arg?: string) => {
    if (!screens.some((s) => s.id === id)) return;
    setScreen(id);
    setArgs((a) => ({ ...a, [id]: { arg, n: (a[id]?.n || 0) + 1 } }));
    setVisited((v) => new Set(v).add(id));
    setMenuOpen(false);
    try { window.history.replaceState(null, '', `#${id}`); } catch { /* ignore */ }
    document.getElementById('pa-main')?.scrollTo({ top: 0 });
  }, []);

  const data: AdminData | null = useMemo(() => (boot ? {
    me, boot, rows, today, reload, go,
    maps: buildMaps(boot),
    viewAs: (l: Learner) => { viewAsApi(l.id).then((r) => setViewing({ token: r.token })).catch((e) => toast(errText(e), 'error')); },
    preview: (moduleId: string) => {
      const m = boot.modules.find((x) => x.id === moduleId);
      if (m && (m.type === 'lesson' || m.type === 'quiz')) { setNativePreview(m); return; }
      previewModule(moduleId).then(setPreviewing).catch((e) => toast(errText(e), 'error'));
    },
  } : null), [boot, rows, today, me, reload, go, toast]);

  // keyboard: ⌘K / Ctrl+K / "/" palette, "g" then a letter to jump, "?" shortcuts
  useEffect(() => {
    let gPressed = 0;
    const h = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '/') { e.preventDefault(); setPalette(true); return; }
      if (e.key === '?') { setShortcuts(true); return; }
      if (e.key.toLowerCase() === 'g') { gPressed = Date.now(); return; }
      if (Date.now() - gPressed < 1200) {
        const s = screens.find((x) => x.key === e.key.toLowerCase());
        if (s) { go(s.id); gPressed = 0; }
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [go]);

  const pending = boot?.learners.filter((l) => l.status === 'pending').length || 0;
  const overdueRows = rows.filter((r) => r.overdue && r.learnerStatus === 'active');
  const weekAgo = Date.now() - 7 * 86400000;
  const failed = (mails.data || []).filter((m) => m.status === 'failed' && new Date(m.created_at).getTime() > weekAgo);
  const notes = [
    ...(pending ? [{ id: 'p', icon: <I.UserCheck size={16} />, tone: 'bg-orange-50 text-orange-600', title: `${pending} registration${pending === 1 ? '' : 's'} waiting for approval`, sub: 'Partners who asked to join', go: () => go('learners', 'pending') }] : []),
    ...(overdueRows.length ? [{ id: 'o', icon: <I.Alert size={16} />, tone: 'bg-rose-50 text-rose-600', title: `${overdueRows.length} overdue assignment${overdueRows.length === 1 ? '' : 's'}`, sub: `Across ${new Set(overdueRows.map((r) => r.learnerId)).size} learners`, go: () => go('assignments', 'overdue') }] : []),
    ...(failed.length ? [{ id: 'f', icon: <I.Mail size={16} />, tone: 'bg-amber-50 text-amber-600', title: `${failed.length} email${failed.length === 1 ? '' : 's'} failed this week`, sub: `Latest ${ago(failed[0].created_at)}`, go: () => go('logs') }] : []),
  ];
  const current = screens.find((s) => s.id === screen) ?? screens[0];
  const groups = [...new Set(screens.map((s) => s.group))];
  const setPane = (c: boolean) => { setCollapsed(c); try { window.localStorage.setItem(PANE_KEY, c ? '1' : '0'); } catch { /* ignore */ } };
  const rail = wide && collapsed;
  const pane = wide
    ? `relative ${rail ? 'w-[76px]' : 'w-[264px]'} shrink-0 transition-[width] duration-200`
    : `fixed inset-y-0 left-0 z-40 w-72 max-w-[85vw] shadow-pop transition-transform duration-200 ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`;
  const items = useMemo(() => (data ? buildItems(data, screens, () => setShortcuts(true)) : []), [data]);

  if (viewing) return <Portal auth={{ bearer: viewing.token }} onExitViewAs={() => setViewing(null)} />;

  return (
    <div className="aurora fixed inset-0 flex overflow-hidden">
      {!wide && menuOpen && <div className="fixed inset-0 z-30 bg-brand-deep/50 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />}
      <aside className={`${pane} flex flex-col overflow-hidden bg-gradient-to-b from-[#141A4F] via-[#1B1F63] to-[#2A1F78] text-white`} aria-label="Academy admin menu">
        <div className="pointer-events-none absolute -left-16 top-1/3 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-10 bottom-10 h-48 w-48 rounded-full bg-orange-500/10 blur-3xl" />
        <div className={`relative flex items-center gap-3 ${rail ? 'justify-center px-2' : 'px-4'} pb-4 pt-5`}>
          <a href="/" title="Back to Emami Apps" className="flex min-w-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${BASE}/emami-group-logo.png`} alt="Emami" className={`${rail ? 'h-10' : 'h-11'} w-auto shrink-0 rounded-xl bg-white p-1 shadow-lg`} />
            {!rail && (
              <span className="min-w-0">
                <span className="block font-display text-[15px] font-extrabold leading-tight">Partner Academy</span>
                <span className="block text-[10.5px] font-bold uppercase tracking-[0.18em] text-orange-300">Admin console</span>
              </span>
            )}
          </a>
          {!wide && <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu" className="ml-auto rounded-lg p-1.5 text-white/70 hover:bg-white/10"><I.X size={18} /></button>}
        </div>
        {!rail && (
          <div className="relative px-3 pb-2">
            <button type="button" onClick={() => setPalette(true)} className="flex w-full items-center gap-2 rounded-xl bg-white/[0.08] px-3 py-2 text-left text-[12.5px] text-white/60 ring-1 ring-white/10 transition hover:bg-white/[0.12] hover:text-white">
              <I.Search size={14} /> <span className="flex-1">Quick search</span><kbd className="rounded bg-white/10 px-1.5 text-[10px] font-bold">⌘K</kbd>
            </button>
          </div>
        )}
        <nav className="scroll-thin relative flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 pb-3">
          {groups.map((g) => (
            <div key={g} className="flex flex-col gap-0.5">
              {rail ? <span className="mx-auto my-2 h-px w-8 bg-white/10" /> : <p className="px-3 pb-1 pt-4 text-[10px] font-extrabold uppercase tracking-[0.2em] text-white/40">{g}</p>}
              {screens.filter((s) => s.group === g).map((s) => {
                const active = s.id === current.id;
                const Ic = s.icon;
                const badge = s.id === 'learners' ? pending : s.id === 'assignments' ? overdueRows.length : 0;
                return (
                  <button key={s.id} type="button" onClick={() => go(s.id)} aria-current={active ? 'page' : undefined} aria-label={s.label}
                    className={`group relative flex items-center gap-3 rounded-xl ${rail ? 'justify-center px-0 py-2.5' : 'px-3 py-2'} text-left transition ${active ? 'bg-white text-[#1B1F63] shadow-lg shadow-black/20' : 'text-white/75 hover:bg-white/[0.08] hover:text-white'}`}>
                    {active && !rail && <span className="absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-orange-400" />}
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition ${active ? 'bg-gradient-to-br from-[#4F46E5] to-[#7C3AED] text-white' : 'bg-white/[0.06] group-hover:bg-white/10'}`}><Ic size={16} /></span>
                    {!rail && <span className="min-w-0 flex-1 truncate text-[13px] font-bold">{s.label}</span>}
                    {badge > 0 && (
                      <span className={`${rail ? 'absolute right-1.5 top-1' : ''} rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${s.id === 'learners' ? 'bg-orange-500 text-white' : 'bg-rose-500 text-white'}`} title={s.id === 'learners' ? 'Waiting for approval' : 'Overdue'}>{badge}</span>
                    )}
                    {rail && (
                      <span className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-lg bg-[#0F1340] px-2.5 py-1.5 text-[12px] font-bold text-white shadow-pop group-hover:block">
                        {s.label}<span className="block text-[10.5px] font-medium text-white/60">{s.hint}</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className={`relative border-t border-white/10 p-3 ${rail ? 'flex flex-col items-center gap-1' : ''}`}>
          {!rail && (
            <button type="button" onClick={onOpenSignIn} className="mb-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] font-bold text-white/75 hover:bg-white/[0.08] hover:text-white"><I.Globe size={15} /> Partner sign-in page</button>
          )}
          {wide && (
            <button type="button" onClick={() => setPane(!collapsed)} aria-label={collapsed ? 'Expand menu' : 'Collapse menu'} title={collapsed ? 'Expand menu' : 'Collapse menu'}
              className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] font-bold text-white/60 hover:bg-white/[0.08] hover:text-white ${rail ? '' : 'w-full'}`}>
              {collapsed ? <I.ChevronRight size={16} /> : <><I.ChevronLeft size={16} /> Collapse</>}
            </button>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="relative z-20 border-b border-sap-line bg-white/85 backdrop-blur">
          <div className="flex items-center gap-2 px-3 py-2.5 sm:px-5">
            {!wide && <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu" className="rounded-lg p-1.5 text-sap-ink hover:bg-sap-head"><I.Menu size={21} /></button>}
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[12.5px]">
              <span className="hidden font-semibold text-sap-muted sm:inline">{boot?.config.portalName || 'Emami Partner Academy'}</span>
              <I.ChevronRight size={13} className="hidden text-slate-300 sm:block" />
              <span className="hidden font-semibold text-sap-muted md:inline">{current.group}</span>
              <I.ChevronRight size={13} className="hidden text-slate-300 md:block" />
              <span className="truncate font-display text-[15px] font-extrabold text-sap-ink">{current.label}</span>
            </nav>
            <div className="flex-1" />
            <button type="button" onClick={() => setPalette(true)} className="hidden h-9 w-64 items-center gap-2 rounded-xl bg-sap-head px-3 text-left text-[12.5px] text-sap-muted ring-1 ring-sap-line transition hover:bg-white hover:ring-plum/30 md:flex">
              <I.Search size={15} /> <span className="flex-1">Search…</span><kbd className="rounded-md bg-white px-1.5 py-0.5 text-[10.5px] font-bold ring-1 ring-sap-line">⌘K</kbd>
            </button>
            <button type="button" onClick={() => setPalette(true)} aria-label="Search" className="rounded-xl p-2 text-sap-muted hover:bg-sap-head md:hidden"><I.Search size={18} /></button>
            <button type="button" onClick={() => void reload()} className="rounded-xl p-2 text-sap-muted hover:bg-sap-head hover:text-sap-ink" aria-label="Refresh data" title="Refresh">
              <I.Refresh size={17} className={busy ? 'animate-spin' : ''} />
            </button>
            <div className="relative">
              <button type="button" onClick={() => { setBell(!bell); setUserMenu(false); }} aria-label={`Notifications${notes.length ? ` (${notes.length})` : ''}`} aria-expanded={bell}
                className="relative rounded-xl p-2 text-sap-muted hover:bg-sap-head hover:text-sap-ink">
                <I.Bell size={18} />
                {notes.length > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9.5px] font-extrabold text-white ring-2 ring-white">{notes.length}</span>}
              </button>
              {bell && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setBell(false)} />
                  <div className="pop-in absolute right-0 top-full z-40 mt-2 w-80 overflow-hidden rounded-2xl bg-white shadow-pop ring-1 ring-sap-line">
                    <div className="flex items-center justify-between border-b border-sap-line px-4 py-3"><p className="font-display text-[14px] font-extrabold">Needs your attention</p><span className="text-[11px] text-sap-muted">{notes.length} item{notes.length === 1 ? '' : 's'}</span></div>
                    {notes.length ? notes.map((n) => (
                      <button key={n.id} type="button" onClick={() => { setBell(false); n.go(); }} className="flex w-full items-start gap-3 border-b border-sap-line/60 px-4 py-3 text-left last:border-0 hover:bg-sap-head">
                        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${n.tone}`}>{n.icon}</span>
                        <span className="min-w-0 flex-1"><span className="block text-[13px] font-bold">{n.title}</span><span className="block text-[11.5px] text-sap-muted">{n.sub}</span></span>
                        <I.ChevronRight size={15} className="mt-2 text-slate-300" />
                      </button>
                    )) : (
                      <div className="px-4 py-8 text-center"><span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"><I.CheckCircle size={20} /></span><p className="mt-2 text-[13px] font-bold">All clear</p><p className="text-[12px] text-sap-muted">No approvals, overdue courses or failed emails.</p></div>
                    )}
                  </div>
                </>
              )}
            </div>
            <div className="relative">
              <button type="button" onClick={() => { setUserMenu(!userMenu); setBell(false); }} aria-expanded={userMenu} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-sap-head" title={me.email}>
                <Avatar name={prettyName(me.email)} size={30} />
                <span className="hidden text-left leading-tight lg:block"><span className="block max-w-[150px] truncate text-[12.5px] font-bold">{prettyName(me.email)}</span><span className="block text-[10.5px] font-bold uppercase tracking-wide text-plum">{me.role}{!me.canEdit && ' · read only'}</span></span>
                <I.ChevronDown size={14} className="text-sap-muted" />
              </button>
              {userMenu && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setUserMenu(false)} />
                  <div className="pop-in absolute right-0 top-full z-40 mt-2 w-64 overflow-hidden rounded-2xl bg-white shadow-pop ring-1 ring-sap-line">
                    <div className="border-b border-sap-line bg-gradient-to-br from-plum-soft to-white px-4 py-3">
                      <p className="truncate text-[13.5px] font-bold">{prettyName(me.email)}</p>
                      <p className="truncate text-[12px] text-sap-muted">{me.email}</p>
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-plum px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white"><I.Shield size={10} /> {me.role}</span>
                    </div>
                    {[
                      { l: 'Keyboard shortcuts', i: <I.Command size={15} />, f: () => setShortcuts(true) },
                      { l: 'Partner sign-in page', i: <I.Globe size={15} />, f: onOpenSignIn },
                      { l: 'Back to Emami Apps', i: <I.Home size={15} />, f: () => { window.location.href = '/'; } },
                    ].map((x) => <button key={x.l} type="button" onClick={() => { setUserMenu(false); x.f(); }} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-[13px] hover:bg-sap-head">{x.i} {x.l}</button>)}
                  </div>
                </>
              )}
            </div>
          </div>
        </header>
        {me.testMode && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-[12px] text-amber-900"><b>Test mode.</b> Email is not connected on this server, so sign-in codes show on the sign-in screen and reminders go only to the email log.</div>
        )}
        <main id="pa-main" className="scroll-thin min-h-0 flex-1 overflow-y-auto p-3 sm:p-6">
          {err && !boot && <Banner tone="error" action={<Button size="sm" onClick={() => void reload()}>Retry</Button>}>{err}</Banner>}
          {!boot && !err && <div className="mx-auto max-w-[1400px] space-y-4"><Skeleton className="h-10 w-72" /><div className="grid gap-4 sm:grid-cols-4"><Skeleton /><Skeleton /><Skeleton /><Skeleton /></div><Skeleton className="h-72" /></div>}
          {data && (
            <DataCtx.Provider value={data}>
              {screens.map(({ id, label, Comp }) => (
                <section key={id} aria-label={label} hidden={current.id !== id} className="fade-up mx-auto max-w-[1400px]">
                  {visited.has(id) && <Comp arg={args[id]?.arg} nonce={args[id]?.n} />}
                </section>
              ))}
              {palette && <CommandPalette items={items} onClose={() => setPalette(false)} />}
            </DataCtx.Provider>
          )}
        </main>
      </div>
      {previewing && <Player launch={previewing} heading="Admin preview" onClose={() => setPreviewing(null)} />}
      {nativePreview && <NativePreview module={nativePreview} onClose={() => setNativePreview(null)} />}
      {shortcuts && (
        <Modal title="Keyboard shortcuts" onClose={() => setShortcuts(false)} width="max-w-md">
          <ul className="space-y-1.5 text-[13px]">
            {[['⌘K / Ctrl K', 'Open quick search'], ['/', 'Open quick search'], ['?', 'Show this list'], ...screens.map((s) => [`G then ${s.key.toUpperCase()}`, `Go to ${s.label}`]), ['Esc', 'Close a dialog']].map(([k, v]) => (
              <li key={k} className="flex items-center justify-between rounded-lg px-2 py-1 hover:bg-sap-head"><span>{v}</span><kbd className="rounded-md bg-sap-head px-2 py-0.5 text-[11px] font-bold ring-1 ring-sap-line">{k}</kbd></li>
            ))}
          </ul>
        </Modal>
      )}
    </div>
  );
}
