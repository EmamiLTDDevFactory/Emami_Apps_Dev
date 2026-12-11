'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, BookOpen, Boxes, Globe, Layers, ShieldCheck, Calendar, CalendarRange, ClipboardCheck, Columns3, Rocket, Table2, FileSpreadsheet, Headset, Inbox, Keyboard, LayoutDashboard, PieChart, PlusCircle, RefreshCw, Settings, ShieldX, Users } from 'lucide-react';
import { ApiError, getCounts, getMe, getMeta, myApprovals, savePrefs, setAvailability, setUnauthorizedHandler, type TicketQuery } from '@/lib/api';
import { availableWorkspaces, multiDesk } from '@/lib/workspaces';
import { BASE_PATH } from '@/lib/config';
import { SamadhanContext, type NewTicketPreset, type Screen, type Samadhan } from '@/lib/context';
import { makeCan, SCREEN_KEY, type Scope } from '@/lib/permissions';
import { hasHubSession } from '@/lib/hub';
import type { AgentPrefs, AttachmentsInfo, Availability, BellEvent, Me, Meta } from '@/lib/types';
import MyPreferences from './MyPreferences';
import { useScreenHistory } from '@/lib/useScreenHistory';
import { Button, Notice } from './ui';
import Dashboard from './Dashboard';
import Tickets from './Tickets';
import TicketView from './TicketView';
import NewTicket from './NewTicket';
import dynamic from 'next/dynamic';
import { Skeleton as LoadingSkeleton } from './ui';
import Shortcuts from './Shortcuts';
import Bell from './Bell';
import { DeskBar, NewMenu, PersonMenu, SectionBar, type NavItem } from './AppShell';
import GlobalSearch from './GlobalSearch';

// Loaded only when opened: keeps the first load small for agents who never open Admin or the report.
const loading = () => <LoadingSkeleton />;
const Board = dynamic(() => import('./Board'), { loading });
const Reports = dynamic(() => import('./Reports'), { loading });
const Admin = dynamic(() => import('./admin/Admin'), { loading });
const Helpdesk = dynamic(() => import('./Helpdesk'), { loading });
const Analytics = dynamic(() => import('./Analytics'), { loading });
const Contacts = dynamic(() => import('./Contacts'), { loading });
const Solutions = dynamic(() => import('./Solutions'), { loading });
// v7 Phase 6
const Approvals = dynamic(() => import('./Approvals'), { loading });
const ChangeCalendar = dynamic(() => import('./ChangeCalendar'), { loading });
const Registers = dynamic(() => import('./Registers'), { loading });
const Programme = dynamic(() => import('./Program'), { loading });
// ITSM overview and configuration management (CMDB, 7.12)
const ItsmOverview = dynamic(() => import('./ItsmOverview'), { loading });
const Cmdb = dynamic(() => import('./Cmdb'), { loading });
// 2026-12-06: public portal screen and Access control (who sees which menu)
const PortalAdmin = dynamic(() => import('./PortalAdmin'), { loading });
const AccessControl = dynamic(() => import('./AccessControl'), { loading });
// Self-service for end users (Requester role): loaded only for them.
const SelfService = dynamic(() => import('./SelfService'), { loading });

// group: the menu heading the item sits under (Operate / Control / Govern).
const NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', hint: "Today's queue and trends", icon: LayoutDashboard, group: 'Operate' },
  { id: 'itsm', label: 'Service overview', hint: 'All practices, live numbers', icon: Layers, group: 'Operate' },
  { id: 'helpdesk', label: 'Helpdesk dashboard', hint: 'Region, status, type, source', icon: PieChart, group: 'Operate' },
  { id: 'tickets', label: 'Tickets', hint: 'Views, filters, bulk actions', icon: Inbox, group: 'Operate' },
  { id: 'board', label: 'Board', hint: 'Drag tickets between statuses', icon: Columns3, group: 'Operate' },
  { id: 'new', label: 'New ticket', hint: 'On behalf of a requester', icon: PlusCircle, group: 'Operate' },
  { id: 'contacts', label: 'Contacts', hint: 'Requesters and companies', icon: Users, group: 'Operate' },
  // v7 Phase 6: shown while the service desks are on.
  { id: 'approvals', label: 'My approvals', hint: 'Access, changes, transports', icon: ClipboardCheck, desks: true, group: 'Control' },
  { id: 'calendar', label: 'Change calendar', hint: 'Planned changes, freezes', icon: CalendarRange, desks: true, group: 'Control' },
  { id: 'cmdb', label: 'Assets & CMDB', hint: 'Asset tags, who has what, handovers, servers, apps', icon: Boxes, group: 'Control' },
  // v7 Phase 8: only while the S/4HANA Programme desk is on.
  { id: 'programme', label: 'S/4 Programme', hint: 'Defects, burn-down, hypercare', icon: Rocket, desks: true, desk: 'S4_PROGRAM', group: 'Control' },
  // 2026-12-06: the portal for people outside Emami (link, open / closed, approved partners).
  { id: 'portal', label: 'Public portal', hint: 'Partners and vendors raise tickets without an Emami login', icon: Globe, group: 'Control' },
  { id: 'solutions', label: 'Solutions', hint: 'Knowledge base articles', icon: BookOpen, group: 'Govern' },
  { id: 'analytics', label: 'Analytics', hint: 'SLA, agents, CSAT, trends', icon: BarChart3, group: 'Govern' },
  { id: 'reports', label: 'Daily report', hint: 'Excel in the template order', icon: FileSpreadsheet, group: 'Govern' },
  { id: 'registers', label: 'Registers', hint: 'Change, access, SAP, IT registers', icon: Table2, desks: true, group: 'Govern' },
  // 2026-12-06: who can open Samadhan, which menus each person sees, what they may do.
  { id: 'access', label: 'Access control', hint: 'People, roles, menus and permissions', icon: ShieldCheck, group: 'Govern' },
  { id: 'admin', label: 'Admin', hint: 'Agents, SLA, fields, templates', icon: Settings, group: 'Govern' },
];


type State =
  | { kind: 'checking' }
  | { kind: 'nohub' }
  | { kind: 'expired'; message: string }
  | { kind: 'denied'; message: string }
  | { kind: 'self' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; me: Me; meta: Meta; mailEnabled: boolean; mailMode?: string; mailTest?: boolean; whatsappEnabled: boolean; bellEvents: BellEvent[]; prefs: AgentPrefs; permissions?: string[]; scope: Scope; attachments: AttachmentsInfo | null };

const SCREENS = Object.keys(SCREEN_KEY) as Screen[];
/** ?screen=<id> deep link (e.g. the hub inbox points Admins at ?screen=admin). The screen guard still applies. */
function screenFromUrl(): Screen | null {
  try {
    const v = new URLSearchParams(window.location.search).get('screen');
    return v && (SCREENS as string[]).includes(v) && v !== 'ticket' ? (v as Screen) : null;
  } catch {
    return null;
  }
}

/** ?ticket=<id> deep link (hub notifications and emails point there). */
function ticketFromUrl(): number | null {
  try {
    const v = new URLSearchParams(window.location.search).get('ticket');
    return v && /^\d+$/.test(v) ? Number(v) : null;
  } catch {
    return null;
  }
}

function syncUrl(ticketId: number | null) {
  try {
    const url = new URL(window.location.href);
    if (ticketId) url.searchParams.set('ticket', String(ticketId));
    else url.searchParams.delete('ticket');
    window.history.replaceState(null, '', url.toString());
  } catch {
    /* ignore */
  }
}

export default function App() {
  const [state, setState] = useState<State>({ kind: 'checking' });
  const [screen, setScreen] = useState<Screen>('dashboard');
  const [ticketId, setTicketId] = useState<number | null>(null);
  const [preset, setPreset] = useState<{ n: number; q: TicketQuery }>({ n: 0, q: {} });
  const [newPreset, setNewPreset] = useState<{ n: number; p?: NewTicketPreset }>({ n: 0 });
  const [listIds, setListIds] = useState<number[]>([]);
  const [prefsOpen, setPrefsOpen] = useState<'notifications' | 'list' | null>(null);
  const [today, setToday] = useState('');
  const [availBusy, setAvailBusy] = useState(false);
  const [availError, setAvailError] = useState('');
  const [denied, setDenied] = useState(false);

  const { back } = useScreenHistory(state.kind === 'ready' ? { screen, ticketId } : null, (s) => {
    setScreen(s.screen);
    setTicketId(s.ticketId);
  });

  // Only once loaded: before that the ?ticket= deep link is still waiting to be read by load().
  const ready = state.kind === 'ready';
  useEffect(() => { if (ready) syncUrl(screen === 'ticket' ? ticketId : null); }, [ready, screen, ticketId]);

  // 2026-12-06: small badges on the menu - my open tickets, approvals waiting for me. Every 2 minutes while the tab is
  // visible, and when the person moves between screens (at most every 30 s; the counts are cached on the server).
  const [badges, setBadges] = useState<Partial<Record<Screen, number>>>({});
  const badgeAt = useRef(0);
  useEffect(() => {
    if (!ready) return;
    const tick = (force = false) => {
      if (document.visibilityState === 'hidden' || (!force && Date.now() - badgeAt.current < 30_000)) return;
      badgeAt.current = Date.now();
      Promise.all([getCounts().catch(() => null), myApprovals().catch(() => null)])
        .then(([c, a]) => setBadges({ tickets: Number(c?.mine ?? 0) || 0, approvals: a ? a.filter((x) => !x.decision).length : 0 }));
    };
    tick();
    const h = setInterval(() => tick(true), 120_000);
    return () => clearInterval(h);
  }, [ready, screen]);

  const load = useCallback(async () => {
    setState({ kind: 'checking' });
    try {
      const [me, meta] = await Promise.all([getMe(), getMeta()]);
      setState({
        kind: 'ready', me: me.me, meta, mailEnabled: me.mailEnabled, mailMode: me.mailMode, mailTest: me.mailTest, whatsappEnabled: me.whatsappEnabled,
        bellEvents: me.bellEvents ?? ['requester_reply'], prefs: me.prefs ?? {},
        permissions: me.permissions, scope: me.scope ?? { visibility: 'all' }, attachments: me.attachments ?? null,
      });
      const deep = ticketFromUrl();
      const wanted = screenFromUrl();
      if (deep) {
        setTicketId(deep);
        setScreen('ticket');
      } else if (wanted) {
        setScreen(wanted);
      }
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError('Something went wrong.', 0);
      if (err.status === 401) setState({ kind: 'expired', message: err.message });
      else if (err.status === 403 && err.data?.selfService) setState({ kind: 'self' });
      else if (err.status === 403) setState({ kind: 'denied', message: err.message });
      else setState({ kind: 'error', message: err.message });
    }
  }, []);

  useEffect(() => {
    setToday(new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' }));
    setUnauthorizedHandler((message) => setState({ kind: 'expired', message }));
    if (!hasHubSession()) return setState({ kind: 'nohub' });
    load();
  }, [load]);

  // v7 Phase 3: the workspace switcher, remembered in My preferences (only while the multi-desk mode is on).
  const setWorkspace = useCallback((key: string) => {
    setState((s) => (s.kind === 'ready' ? { ...s, prefs: { ...s.prefs, workspace: key || null } } : s));
    savePrefs({ workspace: key || null }).catch(() => { /* the choice still applies for this visit */ });
  }, []);
  const rememberApp = useCallback((applicationId: number) => {
    setState((s) => {
      if (s.kind !== 'ready') return s;
      const recentApps = [applicationId, ...(s.prefs.recentApps ?? []).filter((x) => x !== applicationId)].slice(0, 8);
      savePrefs({ recentApps }).catch(() => {});
      return { ...s, prefs: { ...s.prefs, recentApps } };
    });
  }, []);

  // 2026-12-03 navigation: recently viewed tickets and favourite screens, kept in My preferences.
  // Recent tickets are saved at most once per 30 s (opening tickets must not use up the per-person write limit);
  // they stay on the server, not in browser storage (no ticket subjects left on a shared PC).
  const recentSave = useRef<{ timer: ReturnType<typeof setTimeout> | null; list: { id: number; s: string }[] | null }>({ timer: null, list: null });
  useEffect(() => () => {
    const r = recentSave.current;
    if (r.timer) { clearTimeout(r.timer); if (r.list) savePrefs({ recentTickets: r.list }).catch(() => {}); }
  }, []);
  const rememberTicket = useCallback((id: number, subject: string) => {
    setState((s) => {
      if (s.kind !== 'ready') return s;
      const old = s.prefs.recentTickets ?? [];
      if (old[0]?.id === id && old[0]?.s === subject.slice(0, 100)) return s;
      const recentTickets = [{ id, s: subject.slice(0, 100) }, ...old.filter((r) => r.id !== id)].slice(0, 10);
      const r = recentSave.current;
      r.list = recentTickets;
      if (!r.timer) {
        r.timer = setTimeout(() => {
          const list = r.list;
          r.timer = null;
          r.list = null;
          if (list) savePrefs({ recentTickets: list }).catch(() => {});
        }, 30_000);
      }
      return { ...s, prefs: { ...s.prefs, recentTickets } };
    });
  }, []);
  const toggleFavScreen = useCallback((screen: Screen) => {
    setState((s) => {
      if (s.kind !== 'ready') return s;
      const old = s.prefs.favScreens ?? [];
      const favScreens = old.includes(screen) ? old.filter((x) => x !== screen) : [...old, screen].slice(0, 12);
      savePrefs({ favScreens }).catch(() => {});
      return { ...s, prefs: { ...s.prefs, favScreens } };
    });
  }, []);

  const reloadMeta = useCallback(async () => {
    const meta = await getMeta();
    setState((s) => (s.kind === 'ready' ? { ...s, meta } : s));
  }, []);

  const ctx: Samadhan | null = useMemo(() => {
    if (state.kind !== 'ready') return null;
    const sup = state.me.role === 'Supervisor' || state.me.role === 'Admin';
    const can = makeCan(state.me.role, state.permissions);
    const wsKey = state.prefs.workspace ?? '';
    const workspace = multiDesk(state.meta) && availableWorkspaces(state.meta).some((w) => w.key === wsKey) ? wsKey : '';
    return {
      me: state.me,
      meta: state.meta,
      mailEnabled: state.mailEnabled,
      whatsappEnabled: state.whatsappEnabled,
      reloadMeta,
      openTicket: (id: number) => { setTicketId(id); setScreen('ticket'); },
      openList: (q: TicketQuery = {}) => { setPreset((p) => ({ n: p.n + 1, q })); setScreen('tickets'); },
      go: (s: Screen) => { if (s === 'new') setNewPreset((p) => ({ n: p.n + 1 })); setScreen(s); },
      newTicket: (p?: NewTicketPreset) => { setNewPreset((x) => ({ n: x.n + 1, p })); setScreen('new'); },
      listIds,
      setListIds,
      isSupervisor: sup,
      isAdmin: state.me.role === 'Admin',
      can,
      scope: state.scope,
      attachments: state.attachments,
      prefs: state.prefs,
      workspace,
      setWorkspace,
      rememberApp,
      rememberTicket,
      toggleFavScreen,
    };
  }, [state, reloadMeta, listIds, setWorkspace, rememberApp, rememberTicket, toggleFavScreen]);

  // Screen guard (v7 §K 9.1): a screen the person may not use - from the menu, a deep link or a typed ?screen= - goes to
  // their first allowed screen with a notice. The API refuses the data anyway (403); this only keeps the page honest.
  useEffect(() => {
    if (!ctx || ctx.can(SCREEN_KEY[screen])) return;
    const fallback = NAV.find((n) => ctx.can(SCREEN_KEY[n.id]))?.id ?? 'dashboard';
    setScreen(fallback);
    setDenied(true);
  }, [ctx, screen]);

  if (state.kind === 'self') return <SelfService />;
  if (state.kind === 'checking') {
    return <div className="grid h-screen place-items-center bg-bg"><div className="h-9 w-9 animate-spin rounded-full border-[3px] border-accent border-t-transparent" /></div>;
  }
  if (state.kind !== 'ready' || !ctx) {
    const copy = {
      nohub: { title: 'Sign in to Emami Apps first', body: 'Open Samadhan from the Emami Apps hub - your sign-in comes from there.' },
      expired: { title: 'Your session has expired', body: `${state.kind === 'expired' ? state.message : ''} Open Samadhan again from Emami Apps.` },
      denied: { title: 'No access to Samadhan', body: state.kind === 'denied' ? state.message : '' },
      error: { title: 'Could not load Samadhan', body: state.kind === 'error' ? state.message : '' },
    }[state.kind as 'nohub' | 'expired' | 'denied' | 'error'];
    return (
      <div className="flex min-h-screen flex-col bg-bg">
        <div className="grid flex-1 place-items-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-line bg-panel p-7 text-center shadow-card">
            {state.kind === 'denied' ? (
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-bad/10 text-bad"><ShieldX size={26} /></span>
            ) : (
              <a href="/" title="Back to Emami Apps" aria-label="Back to Emami Apps" className="mx-auto block w-fit">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${BASE_PATH}/emami-apps-logo.png`} alt="Emami Apps" width={140} height={116} className="mx-auto" />
              </a>
            )}
            <h1 className="mt-4 text-lg font-extrabold">{copy.title}</h1>
            <p className="mt-1 text-sm text-muted">{copy.body}</p>
            {state.kind === 'error' ? (
              <Button variant="primary" className="mt-5" onClick={load}><RefreshCw size={14} /> Try again</Button>
            ) : (
              <a href="/" className="mt-5 inline-flex rounded-xl bg-gradient-to-br from-accent to-accent-deep px-5 py-2 text-sm font-bold text-white">Go to Emami Apps</a>
            )}
          </div>
        </div>
      </div>
    );
  }

  const { me, meta } = state;
  const visibleNav = NAV.filter((n) => ctx.can(SCREEN_KEY[n.id]) && (!n.desks || multiDesk(meta)) && (!n.desk || (meta.workspaces ?? []).some((w) => w.key === n.desk && w.available)));
  const allowed = (s: Screen) => ctx.can(SCREEN_KEY[s]);
  const activeNav = screen === 'ticket' ? 'tickets' : screen;

  const changeAvailability = async (v: Availability) => {
    setAvailBusy(true);
    try {
      await setAvailability(v);
      setState((s) => (s.kind === 'ready' ? { ...s, me: { ...s.me, availability: v } } : s));
    } catch (e) {
      setAvailError(e instanceof Error ? e.message : 'Could not change your status.');
    } finally {
      setAvailBusy(false);
    }
  };

  return (
    <SamadhanContext.Provider value={ctx}>
      <div className="flex h-screen flex-col overflow-clip bg-bg">
        <header className="z-40 flex items-center gap-2.5 border-b border-line bg-panel px-3 py-2 lg:px-5">
          <a href="/" title="Back to Emami Apps" aria-label="Back to Emami Apps" className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${BASE_PATH}/emami-apps-logo.png`} alt="Emami Apps" width={44} height={36} className="h-9 w-auto" />
          </a>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5"><Headset size={16} className="text-accent" /><h1 className="text-[15px] font-extrabold">Samadhan</h1></div>
            <div className="hidden truncate text-2xs text-muted sm:block">{multiDesk(meta) ? (meta.workspaces?.find((w) => w.key === ctx.workspace)?.name ?? 'Emami group service desk') : 'Emami Service Desk'}</div>
          </div>
          <div className="flex-1" />
          {!state.mailEnabled ? (
            <span className="hidden rounded-full border border-warn/30 bg-warn/10 px-2.5 py-1 text-[11px] font-bold text-warn md:inline" title="SAMADHAN_MAIL_ENABLED is off on the server: replies are saved but no email is sent, and the mailbox is not read.">
              Mail off
            </span>
          ) : (state.mailTest || state.mailMode === 'send-only') && (
            <span className="hidden rounded-full border border-warn/30 bg-warn/10 px-2.5 py-1 text-[11px] font-bold text-warn md:inline" data-testid="mail-mode" title={state.mailTest ? 'Test mode: every email goes only to the test address set on the server (the real recipients are listed inside).' : 'Send-only: emails go out from the no-reply address; incoming mail is not turned into tickets.'}>
              {state.mailTest ? 'Mail: test mode' : 'Mail: send-only'}
            </span>
          )}
          <GlobalSearch />
          <Bell events={state.bellEvents} muted={state.prefs.bellMuted ?? []} onSettings={() => setPrefsOpen('notifications')} />
          <button type="button" onClick={() => window.dispatchEvent(new Event('samadhan:shortcuts'))} className="hidden h-8 items-center gap-1 rounded-lg border border-line px-2 text-2xs font-semibold text-muted hover:text-ink md:flex" title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts"><Keyboard size={13} /> ?</button>
          {allowed('new') && <NewMenu />}
          <div className="hidden items-center gap-1.5 rounded-full border border-line bg-bg px-2.5 py-1 xl:flex"><Calendar size={13} className="text-accent" /><span className="text-[11.5px] font-bold">{today}</span></div>
          <PersonMenu statuses={meta.agentStatuses} availBusy={availBusy} onAvailability={changeAvailability} onPreferences={() => setPrefsOpen('list')} />
        </header>
        <DeskBar />
        <SectionBar items={visibleNav} active={activeNav} badges={badges} onBack={back} onOpen={(n) => (n.id === 'tickets' ? ctx.openList({}) : ctx.go(n.id))}
          favs={state.prefs.favScreens ?? []} onToggleFav={toggleFavScreen} recent={state.prefs.recentTickets ?? []} onOpenTicket={ctx.openTicket} />
        <main className="scroll-thin min-h-0 flex-1 overflow-y-auto p-3 lg:p-5">
          <div className="mx-auto max-w-7xl">
            {availError && <div className="mb-3"><Notice tone="bad" onClose={() => setAvailError('')}>{availError}</Notice></div>}
            {denied && <div className="mb-3"><Notice tone="warn" onClose={() => setDenied(false)}>You don&apos;t have access to that screen. Ask a Samadhan admin if you need it.</Notice></div>}
            {screen === 'dashboard' && allowed('dashboard') && <Dashboard />}
            {screen === 'tickets' && allowed('tickets') && <Tickets key={preset.n} preset={preset.q} />}
            {screen === 'ticket' && ticketId && allowed('ticket') && <TicketView key={ticketId} id={ticketId} />}
            {screen === 'new' && allowed('new') && <NewTicket key={newPreset.n} preset={newPreset.p} />}
            {screen === 'helpdesk' && allowed('helpdesk') && <Helpdesk />}
            {screen === 'contacts' && allowed('contacts') && <Contacts />}
            {screen === 'solutions' && allowed('solutions') && <Solutions />}
            {screen === 'analytics' && allowed('analytics') && <Analytics />}
            {screen === 'board' && allowed('board') && <Board />}
            {screen === 'reports' && allowed('reports') && <Reports />}
            {screen === 'admin' && allowed('admin') && <Admin />}
            {screen === 'approvals' && allowed('approvals') && <Approvals />}
            {screen === 'calendar' && allowed('calendar') && <ChangeCalendar />}
            {screen === 'registers' && allowed('registers') && <Registers />}
            {screen === 'programme' && allowed('programme') && <Programme />}
            {screen === 'itsm' && allowed('itsm') && <ItsmOverview />}
            {screen === 'cmdb' && allowed('cmdb') && <Cmdb />}
            {screen === 'portal' && allowed('portal') && <PortalAdmin />}
            {screen === 'access' && allowed('access') && <AccessControl />}
          </div>
          <Shortcuts />
          <MyPreferences
            open={prefsOpen !== null}
            start={prefsOpen ?? 'notifications'}
            onClose={() => setPrefsOpen(null)}
            prefs={state.prefs}
            events={state.bellEvents}
            onSaved={(p) => setState((s) => (s.kind === 'ready' ? { ...s, prefs: p } : s))}
          />
        </main>
      </div>
    </SamadhanContext.Provider>
  );
}
