'use client';
import { useCallback, useEffect, useMemo, useState, type ComponentType } from 'react';
import * as I from '../icons';
import Player from '../Player';
import Portal from '../learner/Portal';
import { Avatar, Banner, Button, Skeleton, useUi } from '../ui';
import { bootstrap, errText, overview, previewModule, viewAs as viewAsApi } from '@/lib/api';
import type { AdminMe, AssignmentRow, Bootstrap, Launch, Learner } from '@/lib/types';
import { DataCtx, buildMaps, type AdminData } from './data';
import Dashboard from './Dashboard';
import Learners from './Learners';
import Courses from './Courses';
import Assignments from './Assignments';
import Reports from './Reports';
import Settings from './Settings';
import MasterData from './MasterData';
import Logs from './Logs';

type Screen = { id: string; label: string; hint: string; group: string; icon: ComponentType<{ size?: number }>; Comp: ComponentType<{ arg?: string }>; superOnly?: boolean };
const SCREENS: Screen[] = [
  { id: 'dashboard', label: 'Dashboard', hint: 'Completion at a glance', group: 'Overview', icon: I.Gauge, Comp: Dashboard },
  { id: 'learners', label: 'Learners', hint: 'Partners, approvals, import', group: 'Manage', icon: I.Users, Comp: Learners },
  { id: 'courses', label: 'Courses & Modules', hint: 'SCORM, video, course setup', group: 'Manage', icon: I.BookOpen, Comp: Courses },
  { id: 'assignments', label: 'Assignments', hint: 'Due dates, reminders, progress', group: 'Manage', icon: I.ClipboardList, Comp: Assignments },
  { id: 'reports', label: 'Reports', hint: 'Compliance, export to Excel', group: 'Analyse', icon: I.Chart, Comp: Reports },
  { id: 'settings', label: 'Settings', hint: 'Portal, reminders, annual cycle', group: 'Configure', icon: I.Settings, Comp: Settings },
  { id: 'master', label: 'Master Data', hint: 'Organisations, contacts, types', group: 'Configure', icon: I.Database, Comp: MasterData },
  { id: 'logs', label: 'Email & Audit Log', hint: 'What was sent, who changed what', group: 'Configure', icon: I.History, Comp: Logs },
];
const PANE_KEY = 'partner-academy:menu-collapsed';
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

export default function AdminApp({ me, onOpenSignIn }: { me: AdminMe; onOpenSignIn: () => void }) {
  const { toast } = useUi();
  const [boot, setBoot] = useState<Bootstrap | null>(null);
  const [rows, setRows] = useState<AssignmentRow[]>([]);
  const [today, setToday] = useState('');
  const [err, setErr] = useState('');
  const [screen, setScreen] = useState('dashboard');
  const [args, setArgs] = useState<Record<string, string | undefined>>({});
  const [visited, setVisited] = useState<Set<string>>(() => new Set(['dashboard']));
  const [wide, setWide] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [viewing, setViewing] = useState<{ token: string } | null>(null);
  const [previewing, setPreviewing] = useState<Launch | null>(null);

  const reload = useCallback(async () => {
    try {
      const [b, o] = await Promise.all([bootstrap(), overview()]);
      setBoot(b); setRows(o.rows); setToday(o.today); setErr('');
    } catch (e) { setErr(errText(e)); }
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => {
    const check = () => setWide(window.innerWidth >= 1024);
    check();
    window.addEventListener('resize', check);
    try { setCollapsed(window.localStorage.getItem(PANE_KEY) === '1'); } catch { /* storage blocked */ }
    const h = window.location.hash.slice(1);
    if (SCREENS.some((s) => s.id === h)) { setScreen(h); setVisited(new Set([h])); }
    return () => window.removeEventListener('resize', check);
  }, []);

  const go = useCallback((id: string, arg?: string) => {
    if (!SCREENS.some((s) => s.id === id)) return;
    setScreen(id);
    setArgs((a) => ({ ...a, [id]: arg }));
    setVisited((v) => new Set(v).add(id));
    setMenuOpen(false);
    try { window.history.replaceState(null, '', `#${id}`); } catch { /* ignore */ }
    window.scrollTo({ top: 0 });
  }, []);

  const data: AdminData | null = useMemo(() => (boot ? {
    me, boot, rows, today, reload, go,
    maps: buildMaps(boot),
    viewAs: (l: Learner) => { viewAsApi(l.id).then((r) => setViewing({ token: r.token })).catch((e) => toast(errText(e), 'error')); },
    preview: (moduleId: string) => { previewModule(moduleId).then(setPreviewing).catch((e) => toast(errText(e), 'error')); },
  } : null), [boot, rows, today, me, reload, go, toast]);

  const pending = boot?.learners.filter((l) => l.status === 'pending').length || 0;
  const overdue = rows.filter((r) => r.overdue && r.learnerStatus === 'active').length;
  const visible = SCREENS.filter((s) => !s.superOnly || me.isSuper);
  const current = visible.find((s) => s.id === screen) ?? visible[0];
  const groups = [...new Set(visible.map((s) => s.group))];
  const setPane = (c: boolean) => { setCollapsed(c); try { window.localStorage.setItem(PANE_KEY, c ? '1' : '0'); } catch { /* ignore */ } };
  const pane = wide
    ? `${collapsed ? 'hidden ' : ''}relative w-64 shrink-0 border-r border-sap-line bg-white shadow-card`
    : `fixed inset-y-0 left-0 z-40 w-72 max-w-[85vw] border-r border-sap-line bg-white shadow-pop transition-transform duration-200 ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`;

  if (viewing) {
    return <Portal auth={{ bearer: viewing.token }} onExitViewAs={() => setViewing(null)} />;
  }

  return (
    <div className="aurora fixed inset-0 flex overflow-hidden">
      {!wide && menuOpen && <div className="fixed inset-0 z-30 bg-brand-deep/40 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />}
      <aside className={`${pane} flex flex-col overflow-hidden`} aria-label="Academy admin menu">
        <div className="relative border-b border-sap-line px-4 pb-4 pt-5">
          <button type="button" onClick={() => (wide ? setPane(true) : setMenuOpen(false))} aria-label={wide ? 'Collapse menu' : 'Close menu'} className="absolute right-2 top-2 rounded-full p-1.5 text-sap-muted hover:bg-sap-head hover:text-sap-ink">
            {wide ? <I.ArrowLeft size={17} /> : <I.X size={17} />}
          </button>
          <a href="/" title="Back to Emami Apps" className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${BASE}/emami-group-logo.png`} alt="Emami" className="h-12 w-auto rounded-xl bg-white p-1 ring-1 ring-sap-line" />
            <div className="min-w-0">
              <p className="font-display text-[14px] font-extrabold leading-tight text-sap-ink">Partner Academy</p>
              <p className="text-[11px] font-semibold text-sap-muted">Admin console</p>
            </div>
          </a>
        </div>
        <nav className="scroll-thin flex flex-1 flex-col gap-1 overflow-y-auto p-3">
          {groups.map((g, gi) => (
            <div key={g} className="flex flex-col gap-1">
              <p className={`px-3 pb-1 ${gi ? 'pt-3' : 'pt-1'} text-[10px] font-extrabold uppercase tracking-[0.18em] text-plum/60`}>{g}</p>
              {visible.filter((s) => s.group === g).map((s) => {
                const active = s.id === current.id;
                const Ic = s.icon;
                const badge = s.id === 'learners' ? pending : s.id === 'assignments' ? overdue : 0;
                return (
                  <button key={s.id} type="button" onClick={() => go(s.id)} aria-current={active ? 'page' : undefined}
                    className={`group relative flex items-center gap-3 rounded-xl px-3 py-2 text-left transition ${active ? 'bg-gradient-to-r from-[#3B4FD8] to-plum text-white shadow-glow' : 'text-sap-ink hover:bg-sap-head'}`}>
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${active ? 'bg-white/20 text-white' : 'bg-plum-soft text-plum'}`}><Ic size={16} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-bold leading-tight">{s.label}</span>
                      <span className={`block truncate text-[11px] ${active ? 'text-white/75' : 'text-sap-muted'}`}>{s.hint}</span>
                    </span>
                    {badge > 0 && <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${active ? 'bg-white text-plum' : s.id === 'learners' ? 'bg-orange text-white' : 'bg-rose-500 text-white'}`} title={s.id === 'learners' ? 'Waiting for approval' : 'Overdue'}>{badge}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="border-t border-sap-line p-3">
          <button type="button" onClick={onOpenSignIn} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] font-bold text-plum hover:bg-plum-soft"><I.Globe size={15} /> Partner sign-in page</button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header>
          <div aria-hidden="true" className="banner-line h-1" />
          <div className="page-banner flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5 sm:px-5">
            {((wide && collapsed) || !wide) && <button type="button" onClick={() => (wide ? setPane(false) : setMenuOpen(true))} aria-label="Open menu" className="rounded-lg p-1.5 text-white hover:bg-white/10"><I.Menu size={22} /></button>}
            <div className="min-w-0">
              <h1 className="truncate text-[22px] font-extrabold leading-tight tracking-tight sm:text-[26px]">{boot?.config.portalName || 'Emami Partner Academy'}</h1>
              <p className="flex items-center gap-1 truncate text-[11.5px] font-bold uppercase tracking-[0.08em] text-white/80">{current.group} <I.ChevronRight size={11} /> {current.label}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white ring-1 ring-white/30">
              <I.Shield size={11} /> {me.role}{!me.canEdit && ' · read only'}
            </span>
            <div className="flex-1" />
            <button type="button" onClick={() => void reload()} className="rounded-lg p-2 text-white/85 hover:bg-white/10" aria-label="Refresh data" title="Refresh"><I.Refresh size={17} /></button>
            <div className="hidden items-center gap-2 rounded-full border border-white/25 bg-white/15 py-1 pl-1 pr-3 sm:flex" title={me.email}>
              <Avatar name={me.email.split('@')[0].replace(/[._-]+/g, ' ')} size={26} />
              <span className="max-w-[170px] truncate text-[12px] font-bold">{me.email.split('@')[0].split(/[._-]+/).map((p) => p[0]?.toUpperCase() + p.slice(1)).join(' ')}</span>
            </div>
          </div>
        </header>
        {me.testMode && (
          <div className="mx-3 mt-3"><Banner tone="warn"><b>Test mode.</b> Email is not connected on this server (set PA_MAIL_SENDER and grant Mail.Send), so sign-in codes are shown on the sign-in screen and reminders go only to the outbox.</Banner></div>
        )}
        <main className="scroll-thin min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
          {err && !boot && <Banner tone="error" action={<Button size="sm" onClick={() => void reload()}>Retry</Button>}>{err}</Banner>}
          {!boot && !err && <div className="space-y-4"><div className="grid gap-4 sm:grid-cols-4"><Skeleton /><Skeleton /><Skeleton /><Skeleton /></div><Skeleton className="h-72" /></div>}
          {data && (
            <DataCtx.Provider value={data}>
              {visible.map(({ id, label, Comp }) => (
                <section key={id} aria-label={label} hidden={current.id !== id} className="fade-up mx-auto max-w-[1400px]">
                  {visited.has(id) && <Comp arg={args[id]} />}
                </section>
              ))}
            </DataCtx.Provider>
          )}
        </main>
      </div>
      {previewing && <Player launch={previewing} heading="Admin preview" onClose={() => setPreviewing(null)} />}
    </div>
  );
}
