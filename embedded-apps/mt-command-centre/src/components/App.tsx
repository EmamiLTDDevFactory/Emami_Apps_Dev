'use client';
/**
 * MT Command Centre - Emami Apps hub shell (the same frame as every hub app: Emami Apps logo at the top of a white
 * sidebar that links back to the hub, plum Back strip, title bar with the data-source pill and today's date) with the
 * standard SAP order-to-cash information architecture in grouped menu sections (grouping pattern from Logistic Hub):
 *
 *   Overview · My work
 *   Order to delivery: Customer POs · Sales orders · Backorder processing · Outbound deliveries · ASN & appointments ·
 *                      Billing · Stock transfers · Document flow
 *   Cash:              Cash application · Claims & deductions · Receivables
 *   Analyse & govern:  Retailer scorecard · Reports · Batch selection rules · Administration
 *
 * The URL keeps the screen (?v=sales-orders&tab=...), so Back works and links can be shared. Any SAP document opens in
 * one drawer from anywhere (DocHost). Old links (?v=orders / allocation / dispatch / money) still land on the right page.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft, ArrowRightLeft, Boxes, Calendar, ClipboardList, FileInput, FileSpreadsheet, Gauge, GitBranch, HandCoins, Inbox, Layers, LayoutDashboard, Upload, ListChecks, Menu,
  Receipt, Scale, Settings, ShieldCheck, Store, Truck, Wallet, X, type LucideIcon,
  ShieldHalf,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { BASE_PATH } from '@/lib/config';
import { getHubEmail, hasHubSession, nameFromEmail } from '@/lib/hub';
import type { Me } from '@/lib/types';
import { Avatar, Button, CHECK_ONLY_TEXT, CheckOnlyContext, NavContext, ToastHost, cx, type Route } from './ui';
import { DocHost } from './Documents';
import OverviewScreen from './screens/OverviewScreen';
import MyWorkScreen from './screens/MyWorkScreen';
import OrdersScreen from './screens/OrdersScreen';
import SalesOrdersScreen from './screens/SalesOrdersScreen';
import ShortStockScreen from './screens/ShortStockScreen';
import DispatchScreen from './screens/DispatchScreen';
import BillingScreen from './screens/BillingScreen';
import StockTransfersScreen from './screens/StockTransfersScreen';
import RetailerPosScreen from './screens/RetailerPosScreen';
import DocFlowScreen from './screens/DocFlowScreen';
import MoneyScreen from './screens/MoneyScreen';
import ScorecardScreen from './screens/ScorecardScreen';
import SupplyProtectionScreen from './screens/SupplyProtectionScreen';
import ReportsScreen from './screens/ReportsScreen';
import StockScreen from './screens/StockScreen';
import { OfflineBar, ScreenGuard } from './Resilience';
import AdminScreen from './screens/AdminScreen';

type Item = { id: string; label: string; hint: string; icon: LucideIcon; role?: string };
const GROUPS: { title: string; items: Item[] }[] = [
  { title: '', items: [
    { id: 'overview', label: 'Overview', hint: 'KPIs, process steps, what is stuck', icon: LayoutDashboard },
    { id: 'my-work', label: 'My work', hint: 'Tasks waiting for you, AI insights', icon: Inbox },
  ] },
  { title: 'Order to delivery', items: [
    { id: 'retailer-pos', label: 'Retailer POs (EDI)', hint: 'EDI / portal POs to SAP orders: checks and exceptions', icon: FileInput },
    { id: 'customer-pos', label: 'Upload customer POs', hint: 'Upload retailer PO files, check, create orders', icon: Upload },
    { id: 'sales-orders', label: 'Sales orders', hint: 'Create, change, block, memos and returns', icon: ClipboardList },
    { id: 'supply-protection', label: 'Supply protection', hint: 'Keep stock for priority retailers', icon: ShieldHalf },
    { id: 'bop', label: 'Backorder processing', hint: 'Short stock: Win / Gain / Redistribute / Fill / Lose', icon: Layers },
    { id: 'deliveries', label: 'Outbound deliveries', hint: 'Create deliveries, pick batch, goods issue', icon: Truck },
    { id: 'asn', label: 'ASN & appointments', hint: 'Advance shipping notice, DC slot, GRN', icon: ListChecks },
    { id: 'billing', label: 'Billing', hint: 'Invoices with IRN, memos, cancellations', icon: Receipt },
    { id: 'fg-stock', label: 'Finished goods stock', hint: 'Batches, expiry, held for orders; material ledger', icon: Boxes },
    { id: 'stock-transfers', label: 'Stock transfers', hint: 'STO plant to depot: deliver, issue, receive', icon: ArrowRightLeft },
    { id: 'doc-flow', label: 'Document flow', hint: 'Find any SAP document and its chain', icon: GitBranch },
  ] },
  { title: 'Cash', items: [
    { id: 'cash-application', label: 'Cash application', hint: 'Match retailer payments to invoices', icon: Wallet },
    { id: 'claims', label: 'Claims & deductions', hint: 'Short payments, penalties, disputes', icon: Scale },
    { id: 'receivables', label: 'Receivables', hint: 'Open items, ageing, overdue', icon: HandCoins },
  ] },
  { title: 'Analyse & govern', items: [
    { id: 'scorecard', label: 'Retailer scorecard', hint: 'Case fill, line fill, OTIF, penalties', icon: Gauge },
    { id: 'reports', label: 'Reports', hint: 'Registers and analysis, export to Excel', icon: FileSpreadsheet },
    { id: 'batch-rules', label: 'Batch selection rules', hint: 'Shelf life and batch per retailer', icon: ShieldCheck },
    { id: 'admin', label: 'Administration', hint: 'People, roles, scope, audit trail', icon: Settings, role: 'admin' },
  ] },
];
const ALL = GROUPS.flatMap((g) => g.items);

/** Screen id + query, with the rev 1 names (orders / allocation / dispatch / money + tab) mapped to the new pages. */
function resolve(raw: string, q: Record<string, string>): { id: string; query: Record<string, string> } {
  let id = raw.replace(/^\//, '') || 'overview';
  const query = { ...q };
  const tab = query.tab;
  const take = (to: string) => { id = to; delete query.tab; };
  if (id === 'orders') { if (tab === 'po') take('customer-pos'); else id = 'sales-orders'; }
  else if (id === 'allocation') id = 'bop';
  else if (id === 'dispatch') { if (tab === 'asn') take('asn'); else if (tab === 'rules') take('batch-rules'); else id = 'deliveries'; }
  else if (id === 'money') {
    if (tab === 'payments') take('cash-application'); else if (tab === 'receivables') take('receivables'); else if (tab === 'claims') take('claims'); else id = 'billing';
  }
  return { id, query };
}

function readRoute(): Route {
  if (typeof window === 'undefined') return { to: '/', query: {} };
  const p = new URLSearchParams(window.location.search);
  const q: Record<string, string> = {};
  p.forEach((val, k) => { if (k !== 'v') q[k] = val; });
  const { id, query } = resolve(p.get('v') || '', q);
  return { to: id === 'overview' ? '/' : `/${id}`, query };
}

export default function App() {
  const [route, setRoute] = useState<Route>({ to: '/', query: {} });
  const [me, setMe] = useState<Me | null>(null);
  const [err, setErr] = useState<{ text: string; status: number } | null>(null);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    setRoute(readRoute());
    const pop = () => setRoute(readRoute());
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);

  useEffect(() => {
    if (!hasHubSession()) { setErr({ text: 'Please sign in to Emami Apps first, then open MT Command Centre from the hub.', status: 401 }); return; }
    api.me().then(setMe).catch((e) => setErr({ text: e.message, status: e instanceof ApiError ? e.status : 0 }));
  }, []);

  const go = useCallback((to: string, q: Record<string, string> = {}) => {
    const { id, query } = resolve(to, q);
    const p = new URLSearchParams();
    if (id !== 'overview') p.set('v', id);
    for (const [k, v] of Object.entries(query)) if (v) p.set(k, v);
    window.history.pushState(null, '', `${window.location.pathname}${p.toString() ? `?${p}` : ''}`);
    setRoute({ to: id === 'overview' ? '/' : `/${id}`, query });
    setMenu(false);
    document.getElementById('mtcc-main')?.scrollTo({ top: 0 });
  }, []);
  const nav = useMemo(() => ({ route, go }), [route, go]);
  // keep the open page visible in the menu (deep links land on items below the fold)
  useEffect(() => { document.querySelector('nav[aria-label="Sections"] [aria-current="page"]')?.scrollIntoView({ block: 'nearest' }); }, [route.to, me]);

  if (err) {
    return (
      <div className="grid min-h-screen place-items-center bg-bg p-6">
        <div className="max-w-md rounded-2xl border border-line bg-panel p-8 text-center shadow-card">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${BASE_PATH}/emami-apps-logo.png`} alt="Emami Apps" width={140} height={116} className="mx-auto" />
          <h1 className="mt-3 text-lg font-extrabold">MT Command Centre</h1>
          <p className="mt-2 text-sm text-muted">{err.status === 403 ? 'You do not have access to MT Command Centre yet. Ask the app admin to add you.' : err.text}</p>
          {err.status === 401 ? (
            <a href="/" className="mt-5 inline-flex h-9 items-center rounded-xl bg-gradient-to-br from-accent to-accent-deep px-4 text-sm font-semibold text-white">Go to Emami Apps</a>
          ) : err.status !== 403 && <Button className="mt-5" variant="primary" onClick={() => window.location.reload()}>Try again</Button>}
        </div>
      </div>
    );
  }

  const isAdmin = !!me?.roles.includes('admin');
  const view = route.to === '/' ? 'overview' : route.to.slice(1);
  const active = ALL.find((n) => n.id === view) ?? ALL[0];
  const email = me ? getHubEmail() : '';
  const roleText = isAdmin ? 'Admin' : (me?.roles.filter((r) => r !== 'viewer').map((r) => r[0].toUpperCase() + r.slice(1)).join(', ') || 'Viewer');

  const screen = (() => {
    if (!me) return <div className="space-y-3"><div className="skeleton h-24 rounded-2xl" /><div className="skeleton h-56 rounded-2xl" /><div className="skeleton h-40 rounded-2xl" /></div>;
    switch (view) {
      case 'my-work': return <MyWorkScreen me={me} />;
      case 'retailer-pos': return <RetailerPosScreen me={me} />;
      case 'customer-pos': return <OrdersScreen me={me} section="po" />;
      case 'sales-orders': return <SalesOrdersScreen me={me} />;
      case 'bop': return <ShortStockScreen me={me} />;
      case 'deliveries': return <DispatchScreen me={me} section="deliveries" />;
      case 'asn': return <DispatchScreen me={me} section="asn" />;
      case 'billing': return <BillingScreen me={me} />;
      case 'fg-stock': return <StockScreen me={me} />;
      case 'stock-transfers': return <StockTransfersScreen me={me} />;
      case 'doc-flow': return <DocFlowScreen />;
      case 'cash-application': return <MoneyScreen me={me} section="payments" />;
      case 'claims': return <MoneyScreen me={me} section="claims" />;
      case 'receivables': return <MoneyScreen me={me} section="receivables" />;
      case 'scorecard': return <ScorecardScreen me={me} />;
      case 'supply-protection': return <SupplyProtectionScreen me={me} />;
      case 'reports': return <ReportsScreen me={me} />;
      case 'batch-rules': return <DispatchScreen me={me} section="rules" />;
      case 'admin': return isAdmin ? <AdminScreen /> : <OverviewScreen me={me} />;
      default: return <OverviewScreen me={me} />;
    }
  })();

  return (
    <ToastHost>
      <NavContext.Provider value={nav}>
      <CheckOnlyContext.Provider value={!!me?.checkOnly}>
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
            <nav className="scroll-thin flex flex-1 flex-col gap-0.5 overflow-y-auto p-3" aria-label="Sections">
              {GROUPS.map((g) => {
                const items = g.items.filter((n) => !n.role || me?.roles.includes(n.role));
                if (!items.length) return null;
                return (
                  <div key={g.title || 'top'} className={cx(g.title && 'mt-3')}>
                    {g.title && <p className="px-3 pb-1 text-[10.5px] font-bold uppercase tracking-wider text-faint">{g.title}</p>}
                    {items.map((n) => (
                      <button key={n.id} type="button" aria-current={view === n.id ? 'page' : undefined} onClick={() => go(n.id)}
                        className={cx('flex w-full items-start gap-3 rounded-xl px-3 py-2 text-left transition', view === n.id ? 'bg-accent/10 text-accent' : 'text-ink hover:bg-sunken')}>
                        <span className={cx('mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg', view === n.id ? 'bg-gradient-to-br from-accent to-accent-deep text-white' : 'bg-sunken text-accent')}><n.icon size={16} /></span>
                        <span className="min-w-0"><span className="block text-sm font-bold">{n.label}</span><span className="block text-[11px] leading-snug text-muted">{n.hint}</span></span>
                      </button>
                    ))}
                  </div>
                );
              })}
            </nav>
            <div className="border-t border-line p-3">
              {me && <div className="flex items-center gap-2.5 px-1">
                <Avatar email={email} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold">{nameFromEmail(email)}</div>
                  <div className="truncate text-2xs text-muted">{roleText} · {email}</div>
                </div>
              </div>}
              {me && <p className="mt-2 px-1 text-[11px] leading-snug text-faint">Source: {me.demo ? 'mock data (SAP not connected yet)' : `SAP ${me.system}`}</p>}
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col overflow-clip bg-bg">
            <div className="flex bg-plum">
              <a href="/" className="flex items-center gap-1.5 border-r border-white/20 bg-plum px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-plum-deep"><ArrowLeft size={14} /> Back</a>
            </div>
            <header className="relative flex items-center gap-2.5 border-b border-line bg-panel px-4 py-2.5">
              <button type="button" className="p-1 lg:hidden" onClick={() => setMenu(true)} aria-label="Open menu"><Menu size={22} /></button>
              <Store size={18} className="text-accent" />
              <h1 className="text-[15px] font-extrabold">MT Command Centre</h1>
              <span className="hidden truncate text-2xs text-muted sm:inline">Modern Trade order to cash · {active.label}</span>
              <div className="flex-1" />
              {me?.checkOnly && <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[11px] font-bold text-accent" title={CHECK_ONLY_TEXT}>Check only</span>}
              {me?.demo && <span className="rounded-full border border-warn/30 bg-warn/10 px-2.5 py-1 text-[11px] font-bold text-warn" title="SAP (ZMT_O2C_SRV) is not connected yet: every figure is demo data and documents are created in the demo only.">Mock data</span>}
              {me && (me.scope.salesOrgs?.length || me.scope.plants?.length) ? (
                <span className="hidden rounded-full border border-accent/30 bg-accent/10 px-2.5 py-1 text-[11px] font-bold text-accent sm:inline" title="Set by the app admin">
                  Your scope: {[...(me.scope.salesOrgs || []), ...(me.scope.plants || [])].slice(0, 3).join(', ')}
                </span>
              ) : null}
              {me && <div className="hidden items-center gap-1.5 rounded-full border border-line bg-bg px-2.5 py-1 md:flex"><Calendar size={13} className="text-accent" /><span className="text-[11.5px] font-bold">{new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</span></div>}
            </header>
            <OfflineBar />
            <main id="mtcc-main" className="scroll-thin min-h-0 flex-1 overflow-y-auto p-3 lg:p-5">
              <div className={cx('mx-auto', view === 'reports' ? 'max-w-none' : 'max-w-7xl')}>
                {me?.checkOnly && <p role="status" className="mb-3 rounded-xl border border-accent/30 bg-accent/10 px-3 py-2 text-[13px] font-semibold text-accent">{CHECK_ONLY_TEXT}</p>}
                {me && <div className="mb-4 flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-accent to-accent-deep text-white"><active.icon size={20} /></span>
                  <div className="min-w-0"><h2 className="text-xl font-extrabold tracking-tight">{active.label}</h2><p className="text-[13px] text-muted">{active.hint}</p></div>
                </div>}
                <ScreenGuard key={view} name={view}>{me ? <DocHost me={me}>{screen}</DocHost> : screen}</ScreenGuard>
              </div>
            </main>
          </div>
        </div>
      </CheckOnlyContext.Provider>
      </NavContext.Provider>
    </ToastHost>
  );
}
