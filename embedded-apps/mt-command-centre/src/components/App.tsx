'use client';
/**
 * MT Command Centre shell. Five places, named the way the team talks (no SAP jargon first):
 *   Home (what needs me today + AI insights) | Orders (incl. customer PO upload) | Short stock (who gets scarce stock)
 *   | Dispatch (deliveries, goods issue, ASN) | Money (invoices, payments, claims). Settings for admins in the profile menu.
 * Phones: bottom tab bar (thumb reach). Desktop: left rail. The URL keeps the screen (?v=orders&tab=po) so Back works
 * and links can be shared.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Banknote, ClipboardList, Gauge, Home as HomeIcon, Layers, LogOut, Settings, Truck, Sparkles } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { getHubEmail, hasHubSession, nameFromEmail } from '@/lib/hub';
import type { Me } from '@/lib/types';
import { Button, NavContext, ToastHost, cx, type Route } from './ui';
import HomeScreen from './screens/HomeScreen';
import OrdersScreen from './screens/OrdersScreen';
import ShortStockScreen from './screens/ShortStockScreen';
import DispatchScreen from './screens/DispatchScreen';
import MoneyScreen from './screens/MoneyScreen';
import AdminScreen from './screens/AdminScreen';
import ScorecardScreen from './screens/ScorecardScreen';

const NAV = [
  { to: '/', label: 'Home', icon: HomeIcon, hint: 'What needs you today' },
  { to: '/orders', label: 'Orders', icon: ClipboardList, hint: 'Customer orders and PO upload' },
  { to: '/allocation', label: 'Short stock', icon: Layers, hint: 'Decide who gets scarce stock' },
  { to: '/dispatch', label: 'Dispatch', icon: Truck, hint: 'Deliveries, goods issue, ASN' },
  { to: '/money', label: 'Money', icon: Banknote, hint: 'Invoices, payments, claims' },
] as const;

const HUB_URL = '/';

function readRoute(): Route {
  if (typeof window === 'undefined') return { to: '/', query: {} };
  const p = new URLSearchParams(window.location.search);
  const v = p.get('v') || '';
  const query: Record<string, string> = {};
  p.forEach((val, k) => { if (k !== 'v') query[k] = val; });
  return { to: v ? `/${v}` : '/', query };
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
    if (!hasHubSession()) { setErr({ text: 'Please sign in to Emami Apps first.', status: 401 }); return; }
    api.me().then(setMe).catch((e) => setErr({ text: e.message, status: e instanceof ApiError ? e.status : 0 }));
  }, []);

  const go = useCallback((to: string, query: Record<string, string> = {}) => {
    const p = new URLSearchParams();
    if (to !== '/') p.set('v', to.replace(/^\//, ''));
    for (const [k, v] of Object.entries(query)) if (v) p.set(k, v);
    const url = `${window.location.pathname}${p.toString() ? `?${p}` : ''}`;
    window.history.pushState(null, '', url);
    setRoute({ to, query });
    window.scrollTo({ top: 0 });
  }, []);
  const nav = useMemo(() => ({ route, go }), [route, go]);

  if (err) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-sm rounded-3xl bg-panel p-8 text-center shadow-card">
          <Layers className="mx-auto text-accent" size={40} />
          <h1 className="mt-4 text-xl font-bold">MT Command Centre</h1>
          <p className="mt-2 text-sm text-muted">{err.text}</p>
          <div className="mt-6 flex justify-center gap-2">
            {err.status === 401 || err.status === 403 ? <a href={HUB_URL}><Button kind="primary">Go to Emami Apps</Button></a> : <Button kind="primary" onClick={() => window.location.reload()}>Try again</Button>}
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = !!me?.roles.includes('admin');
  const screen = (() => {
    if (!me) return <div className="space-y-3 p-4"><div className="skeleton h-28 rounded-2xl" /><div className="skeleton h-40 rounded-2xl" /><div className="skeleton h-40 rounded-2xl" /></div>;
    switch (route.to) {
      case '/orders': return <OrdersScreen me={me} />;
      case '/allocation': return <ShortStockScreen me={me} />;
      case '/dispatch': return <DispatchScreen me={me} />;
      case '/money': return <MoneyScreen me={me} />;
      case '/scorecard': return <ScorecardScreen me={me} />;
      case '/admin': return isAdmin ? <AdminScreen /> : <HomeScreen me={me} />;
      default: return <HomeScreen me={me} />;
    }
  })();
  const email = getHubEmail();

  return (
    <ToastHost>
      <NavContext.Provider value={nav}>
        <div className="min-h-screen md:pl-60">
          {/* desktop rail */}
          <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-plum text-white md:flex">
            <div className="flex items-center gap-2 px-5 py-5">
              <div className="rounded-xl bg-accent p-2"><Layers size={20} /></div>
              <div><p className="text-sm font-bold leading-tight">MT Command Centre</p><p className="text-2xs text-white/60">Modern Trade, order to cash</p></div>
            </div>
            <nav className="flex-1 space-y-1 px-3">
              {NAV.map((n) => {
                const on = route.to === n.to;
                return (
                  <button key={n.to} type="button" onClick={() => go(n.to)} className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition', on ? 'bg-white text-plum' : 'text-white/80 hover:bg-white/10')}>
                    <n.icon size={20} />
                    <span><span className="block text-sm font-semibold">{n.label}</span><span className={cx('block text-2xs', on ? 'text-muted' : 'text-white/50')}>{n.hint}</span></span>
                  </button>
                );
              })}
              <button type="button" onClick={() => go('/scorecard')} className={cx('mt-4 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', route.to === '/scorecard' ? 'bg-white text-plum' : 'text-white/80 hover:bg-white/10')}>
                <Gauge size={20} /><span><span className="block text-sm font-semibold">Retailer scorecard</span><span className={cx('block text-2xs', route.to === '/scorecard' ? 'text-muted' : 'text-white/50')}>Fill rate, OTIF, penalties</span></span>
              </button>
              {isAdmin && (
                <button type="button" onClick={() => go('/admin')} className={cx('mt-4 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left', route.to === '/admin' ? 'bg-white text-plum' : 'text-white/80 hover:bg-white/10')}>
                  <Settings size={20} /><span className="text-sm font-semibold">People & settings</span>
                </button>
              )}
            </nav>
            <div className="border-t border-white/10 px-5 py-4 text-xs">
              <p className="font-semibold">{nameFromEmail(email)}</p>
              <p className="text-white/60">{me?.roles.filter((r) => r !== 'viewer').join(', ') || 'viewer'}</p>
              <a href={HUB_URL} className="mt-2 inline-flex items-center gap-1 text-white/70 hover:text-white"><LogOut size={14} /> Back to Emami Apps</a>
            </div>
          </aside>

          {/* top bar (phones) */}
          <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-panel/95 px-4 py-3 backdrop-blur md:hidden">
            <div className="rounded-lg bg-accent p-1.5 text-white"><Layers size={16} /></div>
            <p className="flex-1 truncate text-sm font-bold">{NAV.find((n) => n.to === route.to)?.label || (route.to === '/admin' ? 'People & settings' : route.to === '/scorecard' ? 'Retailer scorecard' : 'MT Command Centre')}</p>
            <button type="button" onClick={() => setMenu((m) => !m)} aria-label="Profile" className="flex h-9 w-9 items-center justify-center rounded-full bg-plum text-xs font-bold text-white">
              {nameFromEmail(email).split(' ').map((p) => p[0]).join('').slice(0, 2)}
            </button>
            {menu && (
              <div className="absolute right-3 top-14 z-40 w-56 rounded-2xl border border-line bg-panel p-2 shadow-pop">
                <p className="px-3 py-2 text-xs text-muted">{email}</p>
                <button type="button" className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-sunken" onClick={() => { setMenu(false); go('/scorecard'); }}><Gauge size={16} /> Retailer scorecard</button>
                {isAdmin && <button type="button" className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-sunken" onClick={() => { setMenu(false); go('/admin'); }}><Settings size={16} /> People & settings</button>}
                <a href={HUB_URL} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-sunken"><LogOut size={16} /> Back to Emami Apps</a>
              </div>
            )}
          </header>

          {me?.demo && (
            <div className="flex items-center gap-2 bg-sim/10 px-4 py-2 text-xs font-medium text-sim">
              <Sparkles size={14} /> Demo data - SAP is not connected yet. Everything works; documents are created in the demo only.
            </div>
          )}

          <main className="mx-auto max-w-6xl px-4 pb-28 pt-4 md:px-8 md:pb-10 md:pt-6">{screen}</main>

          {/* bottom tabs (phones) */}
          <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] md:hidden">
            {NAV.map((n) => {
              const on = route.to === n.to;
              return (
                <button key={n.to} type="button" onClick={() => go(n.to)} className={cx('flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-2xs font-semibold', on ? 'text-accent' : 'text-faint')}>
                  <span className={cx('rounded-full px-4 py-1', on && 'bg-accent/10')}><n.icon size={20} /></span>
                  {n.label}
                </button>
              );
            })}
          </nav>
        </div>
      </NavContext.Provider>
    </ToastHost>
  );
}
