'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BarChart3, Building2, Calendar, Gauge, LayoutDashboard, Megaphone, Menu, PieChart, Scale, Settings2, Table2, Tags, X, type LucideIcon } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { BASE_PATH } from '@/lib/config';
import { AppContext, type Ctx, type NsvState, type View } from '@/lib/context';
import { amt, compactPeriods, defaultSelection, fmtDateTime, isYtd, parsePeriodList, range, selLabel, setHeadlineUnit, type Unit } from '@/lib/format';
import { getHubEmail, hasHubSession, nameFromEmail } from '@/lib/hub';
import { applyFilters } from '@/lib/model';
import type { AppConfig, Filters, Me, Meta, SummaryRow } from '@/lib/types';
import FilterBar from './FilterBar';
import ExclusionBanner from './ExclusionBanner';
import Settings from './settings/Settings';
import Overview from './dash/Overview';
import Report from './Report';
import Brands from './dash/Brands';
import MediaMix from './dash/MediaMix';
import Budget from './dash/Budget';
import CostCentres from './dash/CostCentres';
import SpendVsSales from './dash/SpendVsSales';
import { Avatar, Button, Empty, Notice, Skeleton, cx } from './ui';

const NAV: { id: View; label: string; hint: string; icon: LucideIcon; admin?: boolean }[] = [
  { id: 'overview', label: 'Overview', hint: 'A&P spend at a glance', icon: LayoutDashboard },
  { id: 'report', label: 'MIS report', hint: 'Summary + G/L drill-down', icon: Table2 },
  { id: 'brands', label: 'Products', hint: 'Portfolio, growth, Pareto', icon: Tags },
  { id: 'sales', label: 'Spend vs sales', hint: 'Net sales, A&P % NSV, ROI', icon: Scale },
  { id: 'media', label: 'Media mix', hint: 'ATL / BTL, media, G/L', icon: PieChart },
  { id: 'budget', label: 'Budget vs actual', hint: 'Budget utilisation', icon: Gauge },
  { id: 'costcentres', label: 'Cost centres', hint: 'Sites, mapping, reconciliation', icon: Building2 },
  { id: 'settings', label: 'Settings', hint: 'Exclusions, budget upload, mappings', icon: Settings2, admin: true },
];
const VIEWS = new Set<View>(NAV.map((n) => n.id));

// ---------------------------------------------------------------- URL state (?v=report&fy=2026&pp=1-8&cc=1000|EM01&site=HO ...)

/**
 * The app opens on companies 1000 + EM01, the current fiscal year and the current period only. All companies come
 * from one SAP read per period (filtered on the server), so two companies open as fast as one.
 */
const DEFAULT_COMPANIES = ['1000', 'EM01'];
/** Net sales open on the domestic consumer + health care sales orgs; so=all = every sales org. */
const DEFAULT_SALES_ORGS = ['EM01', 'EM02'];
const LIST_KEYS = ['site', 'groups', 'categories', 'brands', 'products', 'gls'] as const;
/** URL names of the list filters (brands = brand family, kept from older links; pr = products). */
const URL_KEY: Record<(typeof LIST_KEYS)[number], string> = { site: 'site', groups: 'groups', categories: 'categories', brands: 'brands', products: 'pr', gls: 'gl' };
function readUrl(): { view: View; filters: Filters; unit: Unit } {
  const def = defaultSelection(); // YTD up to the previous period (n-1)
  const q = typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search);
  const view = (q.get('v') as View) || 'overview';
  const unit = q.get('u') as Unit;
  const list = (k: string) => (q.get(k) || '').split('|').filter(Boolean);
  // pp = the periods ("1-8", "4-6,9"); links from before multi-select carry p=n, which meant YTD up to n.
  let periods = parsePeriodList(q.get('pp') || '');
  const old = Number(q.get('p'));
  if (!periods.length && Number.isInteger(old) && old >= 1 && old <= 12) periods = range(1, old);
  const fyQ = /^20\d\d$/.test(q.get('fy') || '') ? (q.get('fy') as string) : '';
  if (!periods.length) periods = !fyQ || fyQ === def.fy ? def.periods : range(1, 12);
  const cc = (q.get('cc') || '').toUpperCase();
  const so = (q.get('so') || '').toUpperCase();
  return {
    view: VIEWS.has(view) ? view : 'overview',
    unit: unit === 'crore' || unit === 'inr' ? unit : 'lakh',
    filters: {
      fy: fyQ || def.fy,
      periods,
      companies: cc === 'ALL' ? [] : cc ? cc.split(/[|,]/).filter((c) => /^[A-Z0-9]{4}$/.test(c)) : DEFAULT_COMPANIES,
      site: list('site'), groups: list('groups'), categories: list('categories'), brands: list('brands'), products: list('pr'), gls: list('gl'), salesOrgs: so === 'ALL' ? [] : so ? so.split(/[|,]/).filter((o) => /^[A-Z0-9]{1,4}$/.test(o)) : DEFAULT_SALES_ORGS,
      excl: q.get('x') !== '0',
    },
  };
}
function writeUrl(view: View, f: Filters, unit: Unit) {
  const q = new URLSearchParams();
  q.set('v', view); q.set('fy', f.fy); q.set('pp', compactPeriods(f.periods));
  q.set('cc', f.companies.length ? f.companies.join('|') : 'all');
  if (unit !== 'lakh') q.set('u', unit);
  if (!f.excl) q.set('x', '0');
  q.set('so', f.salesOrgs.length ? f.salesOrgs.join('|') : 'all');
  for (const k of LIST_KEYS) if (f[k].length) q.set(URL_KEY[k], f[k].join('|'));
  try { window.history.replaceState(null, '', `${window.location.pathname}?${q}`); } catch { /* sandboxed */ }
}

type Load = { kind: 'loading' } | { kind: 'error'; message: string; status: number } | { kind: 'ready'; rows: SummaryRow[]; meta: Meta };

export default function App() {
  const [session, setSession] = useState<boolean | null>(null);
  const [view, setView] = useState<View>('overview');
  const [filters, setFiltersState] = useState<Filters | null>(null);
  const [unit, setUnit] = useState<Unit>('lakh');
  setHeadlineUnit(unit); // KPI tiles and notes in the same unit as the tables (spend and NSV in ₹ lakh by default)
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [load, setLoad] = useState<Load>({ kind: 'loading' });
  const [menu, setMenu] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    setSession(hasHubSession());
    const u = readUrl();
    setView(u.view); setFiltersState(u.filters); setUnit(u.unit);
  }, []);

  useEffect(() => { if (filters) writeUrl(view, filters, unit); }, [view, filters, unit]);

  const fy = filters?.fy; const excl = filters?.excl;
  // Plain strings, so effects and memos change only when the selection really changes.
  const periodsKey = filters ? compactPeriods(filters.periods) : '';
  const companiesKey = filters ? filters.companies.join(',') : '';
  const orgsKey = filters ? filters.salesOrgs.join(',') : '';
  const [settingsRev, setSettingsRev] = useState(0);
  const [busy, setBusy] = useState(false);
  // fy / periods / companies / exclusions switch for every API call; settingsRev changes after a settings save.
  const q = useMemo(() => (fy && periodsKey ? { fy, periods: parsePeriodList(periodsKey), companies: companiesKey ? companiesKey.split(',') : [], excl: excl !== false, rev: settingsRev } : null), [fy, periodsKey, companiesKey, excl, settingsRev]);
  useEffect(() => {
    if (!session || !q) return;
    let live = true;
    // Keep the current screen while new data loads (a thin bar shows it), so a screen keeps its state - e.g. the
    // confirmation after a settings save. Only the very first load shows the skeleton.
    setLoad((l) => (l.kind === 'ready' ? l : { kind: 'loading' }));
    setBusy(true);
    Promise.all([api.config(), api.summary({ ...q, refresh: nonce > 0 }), me ? Promise.resolve(me) : api.me()])
      .then(([c, s, m]) => { if (!live) return; setConfig(c); setMe(m); setLoad({ kind: 'ready', rows: s.rows, meta: s.meta }); })
      .catch((e: ApiError) => live && setLoad({ kind: 'error', message: e.message, status: e.status }))
      .finally(() => live && setBusy(false));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- me is read once; nonce = manual refresh
  }, [session, q, nonce]);

  // Net sales value: its own read, started with the spend and never holding it up (screens show a placeholder until it
  // arrives, and the spend alone if it fails). Exclusion rules are spend settings: the sales do not depend on them.
  const [nsv, setNsv] = useState<NsvState>({ kind: 'loading' });
  const nsvQ = useMemo(() => (fy && periodsKey ? { fy, periods: parsePeriodList(periodsKey), companies: companiesKey ? companiesKey.split(',') : [], salesOrgs: orgsKey ? orgsKey.split(',') : [] } : null), [fy, periodsKey, companiesKey, orgsKey]);
  useEffect(() => {
    if (!session || !nsvQ) return;
    let live = true;
    setNsv((s) => (s.kind === 'ready' ? s : { kind: 'loading' }));
    const { salesOrgs, ...p } = nsvQ;
    api.nsv({ ...p, refresh: nonce > 0 }, { salesOrgs })
      .then((d) => live && setNsv({ kind: 'ready', data: d }))
      .catch((e: ApiError) => live && setNsv({ kind: 'error', message: e.message }));
    return () => { live = false; };
  }, [session, nsvQ, nonce]);

  const setFilters = useCallback((f: Partial<Filters>) => setFiltersState((old) => (old ? { ...old, ...f } : old)), []);
  const go = useCallback((v: View, f?: Partial<Filters>) => { setView(v); if (f) setFilters(f); setMenu(false); }, [setFilters]);

  const ctx: Ctx | null = useMemo(() => {
    if (!filters || !config || !me || !q || load.kind !== 'ready') return null;
    const all = load.rows;
    const ps = filters.periods;
    const sel = { periods: ps, latest: ps[ps.length - 1], n: ps.length, ytd: isYtd(ps), cy: selLabel(filters.fy, ps), py: selLabel(Number(filters.fy) - 1, ps) };
    const companies = [...new Set([...(load.meta.companiesInData ?? []), ...filters.companies, ...all.map((r) => r.CompanyCode)].filter(Boolean))].sort();
    return {
      me, q, sel, refreshAll: () => setSettingsRev((n) => n + 1),
      config, meta: load.meta, all, companies, rows: applyFilters(all, filters), filters, setFilters, unit, setUnit, nsv,
      fmt: (v: number) => amt(v, unit), go, reload: () => setNonce((n) => n + 1),
    };
  }, [filters, config, me, q, load, unit, setFilters, go, nsv]);

  if (session === null || !filters) return <div className="p-6"><Skeleton rows={6} /></div>;
  if (!session) {
    return (
      <div className="grid min-h-screen place-items-center bg-bg p-6">
        <div className="max-w-md rounded-2xl border border-line bg-panel p-8 text-center shadow-card">
          <Megaphone className="mx-auto mb-3 text-accent" size={30} />
          <h1 className="text-lg font-extrabold">Marketing Spend Analysis</h1>
          <p className="mt-2 text-sm text-muted">Please sign in to Emami Apps first, then open Marketing Spend Analysis from the hub.</p>
          <a href="/" className="mt-5 inline-flex h-9 items-center rounded-xl bg-gradient-to-br from-accent to-accent-deep px-4 text-sm font-semibold text-white">Go to Emami Apps</a>
        </div>
      </div>
    );
  }

  const sapEmpty = load.kind === 'ready' && load.meta.source === 'sap' && load.meta.sourceRows === 0 ? load.meta : null;
  const email = getHubEmail();
  const nav = NAV.filter((n) => !n.admin || me?.admin);
  const active = nav.find((n) => n.id === view) ?? nav[0];
  return (
    <div className="flex h-screen overflow-clip bg-plum">
      {menu && <div className="fixed inset-0 z-30 bg-plum-deep/50 backdrop-blur-sm lg:hidden" onClick={() => setMenu(false)} />}
      <aside className={cx('z-40 flex w-64 shrink-0 flex-col border-r border-line bg-panel transition-transform', 'fixed inset-y-0 left-0 lg:static', menu ? 'translate-x-0' : '-translate-x-full lg:translate-x-0')}>
        <div className="relative flex items-center justify-center border-b border-line px-4 pb-5 pt-5">
          <button type="button" className="absolute right-3 top-3 p-1 text-muted lg:hidden" onClick={() => setMenu(false)} aria-label="Close menu"><X size={18} /></button>
          <a href="/" title="Back to Emami Apps" aria-label="Back to Emami Apps" className="block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${BASE_PATH}/emami-apps-logo.png`} alt="Emami Apps" width={172} height={142} />
          </a>
        </div>
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3" aria-label="Sections">
          {nav.map((n) => (
            <button
              key={n.id}
              type="button"
              aria-current={view === n.id ? 'page' : undefined}
              onClick={() => go(n.id)}
              className={cx('flex items-start gap-3 rounded-xl px-3 py-2.5 text-left transition', view === n.id ? 'bg-accent/10 text-accent' : 'text-ink hover:bg-sunken')}
            >
              <span className={cx('mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg', view === n.id ? 'bg-gradient-to-br from-accent to-accent-deep text-white' : 'bg-sunken text-accent')}><n.icon size={16} /></span>
              <span><span className="block text-sm font-bold">{n.label}</span><span className="block text-[11px] text-muted">{n.hint}</span></span>
            </button>
          ))}
        </nav>
        <div className="border-t border-line p-3">
          <div className="flex items-center gap-2.5 px-1">
            <Avatar email={email} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-semibold">{nameFromEmail(email)}</div>
              <div className="truncate text-2xs text-muted">{me?.admin ? 'Admin' : 'Viewer'} · {email}</div>
            </div>
          </div>
          {load.kind === 'ready' && (
            <p className="mt-2 px-1 text-[11px] leading-snug text-faint">
              Source: {load.meta.source === 'sap' ? `SAP ${load.meta.system}` : 'mock data'} · read {fmtDateTime(load.meta.fetchedAt)}
            </p>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-clip bg-bg">
        <div className="flex bg-plum">
          <a href="/" className="flex items-center gap-1.5 border-r border-white/20 bg-plum px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-plum-deep"><ArrowLeft size={14} /> Back</a>
        </div>
        <header className="relative flex items-center gap-2.5 border-b border-line bg-panel px-4 py-2.5" aria-busy={busy}>
          {busy && load.kind === 'ready' && <span aria-hidden data-testid="loading-bar" className="absolute inset-x-0 bottom-0 h-0.5 animate-pulse bg-accent" />}
          <button type="button" className="p-1 lg:hidden" onClick={() => setMenu(true)} aria-label="Open menu"><Menu size={22} /></button>
          <Megaphone size={18} className="text-accent" />
          <h1 className="text-[15px] font-extrabold">Marketing Spend Analysis</h1>
          <span className="hidden text-2xs text-muted sm:inline">ATL / BTL advertisement expenses{view === 'sales' ? ' and net sales' : ''} · {active.label}</span>
          <div className="flex-1" />
          {load.kind === 'ready' && load.meta.source === 'mock' && (
            <span className="rounded-full border border-warn/30 bg-warn/10 px-2.5 py-1 text-[11px] font-bold text-warn" title="The server has no SAP connection set (PUBEXP_SAP_ODATA_ROOT): every figure is generated demo data.">Mock data</span>
          )}
          {me?.scope && (
            <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[11px] font-bold text-accent" data-testid="scope-badge"
              title={`You see only these products (set by a Marketing Spend Analysis admin): ${[...(me.scope.products ?? []), ...me.scope.ranges, ...me.scope.categories, ...me.scope.types].join(', ')}`}>
              Your products: {(() => { const all = [...(me.scope.products ?? []), ...me.scope.ranges, ...me.scope.categories, ...me.scope.types.map((t) => t.split(' › ')[1] ?? t)]; return all.length > 2 ? `${all.slice(0, 2).join(', ')} +${all.length - 2}` : all.join(', '); })()}
            </span>
          )}
          {load.kind === 'ready' && load.meta.budget === 'mock' && (
            <span className="hidden rounded-full border border-line bg-sunken px-2.5 py-1 text-[11px] font-bold text-muted sm:inline" title="The budget comes from a mock until it is uploaded or the budget table is joined in SAP (phase 2).">Budget: mock</span>
          )}
          <div className="hidden items-center gap-1.5 rounded-full border border-line bg-bg px-2.5 py-1 md:flex"><Calendar size={13} className="text-accent" /><span className="text-[11.5px] font-bold">{new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</span></div>
        </header>
        <main className="scroll-thin min-h-0 flex-1 overflow-y-auto p-3 lg:p-5">
          <div className={cx('mx-auto', view === 'report' ? 'max-w-none' : 'max-w-7xl')}>
            {load.kind === 'loading' && (
              <div className="space-y-3">
                <div className="h-14 rounded-2xl border border-line bg-panel" />
                <div className="rounded-2xl border border-line bg-panel p-5"><Skeleton rows={10} /></div>
              </div>
            )}
            {load.kind === 'error' && (
              <div className="rounded-2xl border border-line bg-panel">
                <Empty icon={BarChart3} title={load.status === 403 ? 'No access yet' : load.status === 401 ? 'Session expired' : 'Could not load the expenses'}>
                  <Notice tone={load.status === 403 ? 'warn' : 'bad'}>{load.message}</Notice>
                  {load.status === 401 ? (
                    <a href="/" className="mt-3 inline-flex text-sm font-bold text-accent">Sign in again</a>
                  ) : load.status !== 403 && (
                    <Button className="mt-3" onClick={() => setNonce((n) => n + 1)}>Try again</Button>
                  )}
                </Empty>
              </div>
            )}
            {ctx && (
              <AppContext.Provider value={ctx}>
                {view !== 'settings' && <FilterBar />}
                {view !== 'settings' && <ExclusionBanner />}
                {view !== 'settings' && sapEmpty && (
                  <div className="mt-2"><Notice tone="warn">
                    SAP ({sapEmpty.system}) answered but has <b>no rows</b> for {selLabel(sapEmpty.fy, sapEmpty.periods ?? [sapEmpty.period])} (fiscal year {sapEmpty.fy}, period {(sapEmpty.periods ?? [sapEmpty.period]).map((p) => String(p).padStart(3, '0')).join(', ')}).
                    {(sapEmpty.companies ?? []).length > 0 && <> Company filter: {sapEmpty.companies.join(', ')}{sapEmpty.companiesInData?.length ? ` (SAP has data for ${sapEmpty.companiesInData.join(', ')})` : ''}.</>}
                    The connection works; the CDS view ZC_ATLBTL_EXP_SUMMARY returned nothing - check in that SAP client that ZREP_SEQ_MAP and the FSV (FAGL_011ZC) are maintained, FAGLFLEXT has postings (ledger 0L, version 001) and ZNET_SALE_MASTER / ZPROD_HIERARCHY have data.
                  </Notice></div>
                )}
                <div className="mt-3">
                  {view === 'settings' && (me?.admin ? <Settings /> : <Notice tone="warn">Settings are for Marketing Spend Analysis admins.</Notice>)}
                  {view === 'overview' && <Overview />}
                  {view === 'report' && <Report />}
                  {view === 'brands' && <Brands />}
                  {view === 'sales' && <SpendVsSales />}
                  {view === 'media' && <MediaMix />}
                  {view === 'budget' && <Budget />}
                  {view === 'costcentres' && <CostCentres />}
                </div>
              </AppContext.Provider>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
