'use client';
import { useEffect, useMemo, useState } from 'react';
import { AppWindow, Boxes, Check, ChevronRight, HelpCircle, type LucideIcon, Rocket, Search, Server, ShoppingCart, X } from 'lucide-react';
import { useSamadhan } from '@/lib/context';
import type { Application } from '@/lib/types';
import { availableApps, workspaceById, wsTone } from '@/lib/workspaces';
import { cx, inputCls } from './ui';

/**
 * "Which app or area?" (redesigned 2026-12-08).
 * The old picker showed every application of every desk at once (~30 tiles) - hard to scan. Industry service portals
 * use progressive disclosure: pick the area first, then the offering inside it. Two drop-downs were considered and
 * rejected: they hide the choices, cost extra clicks and cannot be searched. So:
 *   1. the desks as one row of visible tiles (icon, name, short hint) - one click;
 *   2. only that desk's applications as compact chips - one click;
 *   3. a search box over every app (code, name, keyword) for people who know what they want - picking also sets the desk;
 *   4. once chosen, the card folds to one line "Desk > App" with Change, so the form stays short;
 *   5. recently used apps stay as one-click shortcuts.
 * One shared chooser for New ticket (agents) and the public portal.
 */

export interface ChooserApp { id: number; code: string; name: string; vendor?: string | null; workspaceId: number; aliases?: string[] }
export interface ChooserDesk { id: number; key: string; name: string; tone?: string }

const DESK_ICON: Record<string, LucideIcon> = { SEC_SALES: ShoppingCart, SAP: Boxes, S4_PROGRAM: Rocket, DIGITAL_APPS: AppWindow, INFRA_IT: Server };
const DESK_HINT: Record<string, string> = {
  SEC_SALES: 'SFA, DMS, distributor and retailer apps',
  SAP: 'SAP, Fiori, primary sales and billing',
  S4_PROGRAM: 'Defects, data migration, cutover',
  DIGITAL_APPS: 'In-house web and mobile apps',
  INFRA_IT: 'Laptop, network, email, VPN, servers',
};
/** "mSFA App (Arteria)" -> "mSFA App": the vendor shows as its own badge. */
const shortName = (n: string) => n.replace(/ \((Arteria|Salescode\.AI|Emami One)\)$/, '');
const goingForward = (v?: string | null) => Boolean(v && /salescode|emami one/i.test(v));

export function DeskAppChooser({ desks, apps, value, onChange, recent = [], notSure, inherit, testId = 'application-picker' }: {
  desks: ChooserDesk[]; apps: ChooserApp[]; value: number | null; onChange: (id: number | null) => void;
  recent?: ChooserApp[];
  /** "Not sure" choice (value null) with its label, e.g. "Not sure - let the helpdesk decide". */
  notSure?: string;
  /** "Same as the parent ticket" choice (value null) for child tickets. */
  inherit?: boolean;
  testId?: string;
}) {
  const chosen = apps.find((a) => a.id === value) ?? null;
  const [open, setOpen] = useState(!chosen);
  const [desk, setDesk] = useState<number | null>(chosen?.workspaceId ?? (desks.length === 1 ? desks[0].id : null));
  const [q, setQ] = useState('');
  // "Not sure" / "Same as the parent" picked on purpose (a null value from outside, e.g. "Let Samadhan decide", reopens the chooser).
  const [noneChosen, setNoneChosen] = useState(false);
  // A value set from outside (Samadhan's suggestion, a preset): show its desk and fold.
  useEffect(() => {
    if (chosen) { setDesk(chosen.workspaceId); setOpen(false); setNoneChosen(false); } else if (!noneChosen) setOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen?.id]);
  const term = q.trim().toLowerCase();
  const deskOf = (id: number) => desks.find((d) => d.id === id);
  const multi = desks.length > 1;
  const hits = useMemo(() => (term ? apps.filter((a) => `${a.code} ${a.name} ${a.vendor ?? ''} ${(a.aliases ?? []).join(' ')} ${deskOf(a.workspaceId)?.name ?? ''}`.toLowerCase().includes(term)) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [apps, term]);
  const pick = (a: ChooserApp) => { onChange(a.id); setDesk(a.workspaceId); setQ(''); setOpen(false); };

  const chip = (a: ChooserApp, withDesk = false) => (
    <button key={a.id} type="button" role="radio" aria-checked={value === a.id} onClick={() => pick(a)} title={a.name}
      className={cx('flex min-h-[40px] min-w-0 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition', value === a.id ? 'border-accent bg-accent/10 ring-1 ring-accent' : 'border-line bg-panel hover:border-accent/50 hover:bg-sunken')}>
      <span className={cx('grid h-6 min-w-[2.5rem] shrink-0 place-items-center rounded-md border px-1 text-[10px] font-extrabold', deskOf(a.workspaceId)?.tone ?? 'border-line bg-sunken')}>{a.code}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold">{shortName(a.name)}</span>
        {withDesk && multi && <span className="block truncate text-[10.5px] text-faint">{deskOf(a.workspaceId)?.name}</span>}
      </span>
      {a.vendor && <span className={cx('shrink-0 rounded px-1 text-[10px] font-bold', goingForward(a.vendor) ? 'bg-good/10 text-good' : 'bg-sunken text-muted')} title={goingForward(a.vendor) ? 'Going forward' : 'Today'}>{a.vendor}</span>}
    </button>
  );

  if (!apps.length) return null;

  // Folded: one line with the choice and Change.
  if (!open && (chosen || ((inherit || notSure) && noneChosen))) {
    const d = chosen ? deskOf(chosen.workspaceId) : null;
    const Icon = (d && DESK_ICON[d.key]) || (chosen ? AppWindow : HelpCircle);
    return (
      <div className="flex items-center gap-2 rounded-xl border border-accent/40 bg-accent/[0.06] px-3 py-2" data-testid={testId}>
        <Icon size={16} className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1 truncate text-[13px]">
          {chosen ? <>{d && multi && <><span className="text-muted">{d.name}</span><ChevronRight size={12} className="mx-1 inline text-faint" /></>}<b>{shortName(chosen.name)}</b> <span className="text-2xs text-faint">{chosen.code}</span></>
            : <b>{inherit ? 'Same as the parent ticket' : notSure ?? 'Not sure'}</b>}
        </span>
        <button type="button" onClick={() => setOpen(true)} className="shrink-0 text-2xs font-bold text-accent hover:underline" data-testid="app-change">Change</button>
      </div>
    );
  }

  const deskApps = desk ? apps.filter((a) => a.workspaceId === desk) : [];
  return (
    <div className="space-y-3" data-testid={testId}>
      <div className="relative">
        <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
        <input className={cx(inputCls, 'pl-8 pr-8')} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search an app or area (e.g. DMS, SFA, VPN, laptop)" aria-label="Search applications" />
        {q && <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-faint hover:text-ink"><X size={13} /></button>}
      </div>

      {term ? (
        <div role="radiogroup" aria-label="Application">
          {hits.length ? <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-3">{hits.map((a) => chip(a, true))}</div>
            : <p className="text-2xs text-muted">Nothing matches &quot;{q}&quot;{notSure ? ' - choose "Not sure" below and describe the issue.' : '.'}</p>}
        </div>
      ) : (
        <>
          {recent.length > 0 && (
            <div>
              <div className="mb-1 text-[10.5px] font-bold uppercase tracking-wide text-faint">Recent</div>
              <div className="flex flex-wrap gap-1.5">
                {recent.map((a) => (
                  <button key={a.id} type="button" onClick={() => pick(a)} className={cx('rounded-full border px-2.5 py-1 text-[11.5px] font-semibold transition', value === a.id ? 'border-accent bg-accent/10 text-accent' : 'border-line hover:border-accent/50')}>
                    {a.code} · {shortName(a.name)}
                  </button>
                ))}
              </div>
            </div>
          )}
          {multi && (
            <div>
              <div className="mb-1 text-[10.5px] font-bold uppercase tracking-wide text-faint">1. Area</div>
              <div role="radiogroup" aria-label="Area" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
                {desks.map((d) => {
                  const Icon = DESK_ICON[d.key] ?? AppWindow;
                  const on = desk === d.id;
                  return (
                    <button key={d.id} type="button" role="radio" aria-checked={on} onClick={() => setDesk(d.id)} data-testid={`desk-${d.key}`}
                      className={cx('flex min-h-[64px] flex-col items-start gap-1 rounded-xl border p-2.5 text-left transition', on ? 'border-accent bg-accent/10 ring-2 ring-accent/20' : 'border-line bg-panel hover:border-accent/50 hover:bg-sunken')}>
                      <span className="flex w-full items-center gap-1.5"><Icon size={15} className="shrink-0 text-accent" /><span className="min-w-0 flex-1 truncate text-[12.5px] font-bold">{d.name}</span>{on && <Check size={13} className="text-accent" />}</span>
                      {DESK_HINT[d.key] && <span className="line-clamp-2 text-[10.5px] leading-snug text-muted">{DESK_HINT[d.key]}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {desk && (
            <div>
              {multi && <div className="mb-1 text-[10.5px] font-bold uppercase tracking-wide text-faint">2. App in {deskOf(desk)?.name}</div>}
              <div role="radiogroup" aria-label="Application" className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-3">{deskApps.map((a) => chip(a))}</div>
            </div>
          )}
        </>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {(inherit || notSure) && (
          <button type="button" aria-pressed={value === null} onClick={() => { setNoneChosen(true); onChange(null); setQ(''); setOpen(false); }}
            className={cx('text-2xs font-bold', value === null ? 'text-accent' : 'text-muted hover:text-ink')}>
            {inherit ? 'Same as the parent ticket' : notSure}
          </button>
        )}
        {(chosen || noneChosen) && <button type="button" onClick={() => setOpen(false)} className="text-2xs font-bold text-muted hover:text-ink">Done</button>}
      </div>
    </div>
  );
}

/** New ticket (agents): the applications that can be picked now, recently used first. */
export default function ApplicationPicker({ value, onChange, allowInherit = false }: { value: number | null; onChange: (id: number | null) => void; allowInherit?: boolean }) {
  const { meta, prefs } = useSamadhan();
  const apps = useMemo(() => availableApps(meta), [meta]);
  const desks = useMemo(() => [...new Set(apps.map((a) => a.workspaceId))].map((id) => workspaceById(meta, id))
    .filter((w): w is NonNullable<typeof w> => !!w).sort((a, b) => a.position - b.position)
    .map((w) => ({ id: w.id, key: w.key, name: w.name, tone: wsTone(w) })), [apps, meta]);
  const recent = (prefs.recentApps ?? []).map((id) => apps.find((a) => a.id === id)).filter((a): a is Application => !!a).slice(0, 6);
  return <DeskAppChooser desks={desks} apps={apps} value={value} onChange={onChange} recent={recent} inherit={allowInherit} />;
}
