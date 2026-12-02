'use client';
import { useEffect, useState } from 'react';
import { BadgeCheck, History, PencilRuler } from 'lucide-react';
import { cx } from '../ui';
import PlanFrame from '../plan/PlanFrame';
import HistoryTab from './HistoryTab';
import RatesTab from './RatesTab';
import ReviewTab from './ReviewTab';
import { useHubSession } from '@/lib/client/session';
import { fiscalYear } from '@/lib/budgetMgmt/rules';
import type { SegmentFilter } from './shared';

type Tab = 'history' | 'rates' | 'review';
const TABS: { id: Tab; label: string; hint: string; icon: typeof History }[] = [
  { id: 'history', label: 'History & Classify', hint: 'Load purchases, classify A / B / C', icon: History },
  { id: 'rates', label: 'Rates & Edit', hint: 'Derived rates, freight, simulate, adjust', icon: PencilRuler },
  { id: 'review', label: 'Review & Approve', hint: 'Submit, approve, reject, revise', icon: BadgeCheck },
];
const readTab = (): Tab => { const t = new URLSearchParams(window.location.search).get('tab'); return TABS.some((x) => x.id === t) ? (t as Tab) : 'history'; };

export default function MgmtScreen() {
  const hub = useHubSession();
  const [tab, setTabState] = useState<Tab>('history');
  const [fy, setFy] = useState(fiscalYear());
  // Raw Material / Perfume (ROH + material group 106): one choice for all three tabs.
  const [segment, setSegment] = useState<SegmentFilter>('ALL');
  // Draft rates just generated on History: Rates & Edit opens on them and loads the drafts.
  const [gen, setGen] = useState<{ land1: string; gjahr: string; message: string } | null>(null);
  // Tab in the URL (?tab=): the browser Back button moves between the tabs.
  useEffect(() => {
    setTabState(readTab());
    const on = () => setTabState(readTab());
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  const setTab = (t: Tab) => { history.pushState(null, '', `?tab=${t}`); setTabState(t); };
  const years = Array.from({ length: 6 }, (_, i) => String(Number(fiscalYear()) + 1 - i));
  const email = hub && hub !== 'checking' ? hub.email : '';

  return (
    <PlanFrame active="budget-rate-mgmt">
      <div className="overflow-hidden rounded-xl border border-line bg-panel p-4 text-ink">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-2xs font-medium text-muted">Budget</p>
            <h2 className="text-xl font-semibold">Raw Material <span className="font-normal text-muted">(Budget Rate Preparation)</span></h2>
            <p className="mt-0.5 text-xs text-muted">Classify purchases, derive Avg base and Last purchase rates with freight, simulate, edit and approve — Raw Material and Perfume.</p>
          </div>
          <label className="flex items-center gap-2 rounded-lg bg-sunken px-3 py-2 text-sm font-medium">Financial year
            <select className="h-8 rounded-lg border border-line bg-panel px-2 text-sm text-ink" value={fy} onChange={(e) => setFy(e.target.value)}>{(years.includes(fy) ? years : [fy, ...years]).map((y) => <option key={y}>{y}</option>)}</select>
          </label>
        </div>
      </div>
      <div role="tablist" aria-label="Raw Material (Budget Rate Preparation)" className="grid gap-2 sm:grid-cols-3">
        {TABS.map((t, i) => {
          const on = tab === t.id; const Icon = t.icon;
          return (
            <button key={t.id} role="tab" type="button" aria-selected={on} tabIndex={on ? 0 : -1} onClick={() => setTab(t.id)}
              onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) setTab(TABS[(i + d + TABS.length) % TABS.length].id); }}
              className={cx('flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition', on ? 'border-accent bg-accent text-white' : 'border-line bg-panel text-ink hover:bg-sunken')}>
              <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', on ? 'bg-white/20' : 'bg-sunken text-muted')}><Icon size={18} /></span>
              <span><span className="block text-sm font-semibold">{i + 1}. {t.label}</span><span className={cx('block text-2xs', on ? 'text-white/80' : 'text-muted')}>{t.hint}</span></span>
            </button>
          );
        })}
      </div>
      {tab === 'history' && <HistoryTab segment={segment} setSegment={setSegment} gjahr={fy} email={email} onGenerated={(g) => { setGen(g); setTab('rates'); }} />}
      {tab === 'rates' && <RatesTab segment={segment} setSegment={setSegment} gjahr={fy} generated={gen} />}
      {tab === 'review' && <ReviewTab segment={segment} setSegment={setSegment} gjahr={fy} email={email} />}
    </PlanFrame>
  );
}
