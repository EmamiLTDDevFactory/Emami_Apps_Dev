'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, Bug, ChevronDown, HelpCircle, History, KeyRound, PlusCircle, Search, Settings2, ShoppingBag, SlidersHorizontal, Star, Wrench, type LucideIcon } from 'lucide-react';
import { availableWorkspaces, multiDesk } from '@/lib/workspaces';
import { useSamadhan, type Screen } from '@/lib/context';
import type { Availability } from '@/lib/types';
import { Avatar, cx } from './ui';

/*
   The top navigation (2026-12-01), the way large service desks lay it out (ServiceNow / Freshdesk):
     row 1 - brand, search, bell, "+ New" (by record type) and the person's menu (status, preferences);
     row 2 - the service desks as a horizontal menu (All / Secondary Sales / SAP / Infra & IT / ...);
     row 3 - the sections for the chosen desk: every screen as a button in one row (2026-12-06: Control and Govern are
             small group labels, no longer drop-down menus - nothing to hunt for), the row scrolls sideways when narrow.
   Every screen gets the full width (no sidebar); on a phone each row scrolls sideways.
*/

export type NavGroup = 'Operate' | 'Control' | 'Govern';
export type NavItem = { id: Screen; label: string; hint: string; icon: LucideIcon; desks?: boolean; desk?: string; group: NavGroup };

/** "+ New" by record type (ITIL practices): each opens New ticket with the type chosen. */
export const NEW_TYPES: { key: string; label: string; hint: string; icon: LucideIcon }[] = [
  { key: 'INCIDENT', label: 'Incident', hint: 'Something is broken or not working', icon: Wrench },
  { key: 'SERVICE_REQUEST', label: 'Service request', hint: 'A device, software, setup or report', icon: ShoppingBag },
  { key: 'ACCESS_REQUEST', label: 'Access request', hint: 'A login, role, password or unlock', icon: KeyRound },
  { key: 'PROBLEM', label: 'Problem', hint: 'Root cause of repeated incidents', icon: Bug },
  { key: 'CHANGE', label: 'Change request (RFC)', hint: 'Configuration, enhancement, transport', icon: Settings2 },
  { key: 'QUERY', label: 'Query', hint: 'How do I ... ?', icon: HelpCircle },
];

/** Closes a drop-down on a click outside it or Escape. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open, close]);
  return ref;
}

function Menu({ label, icon: Icon, active, children, align = 'left', testId, primary = false }: {
  label: string; icon?: LucideIcon; active?: boolean; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; testId?: string; primary?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const ref = useDismiss(open, close);
  return (
    <div ref={ref} className="relative shrink-0" data-testid={testId}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className={cx('flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-semibold transition',
          primary ? 'bg-gradient-to-br from-accent to-accent-deep text-white shadow-sm hover:opacity-95'
            : active ? 'bg-accent/10 text-accent' : 'text-muted hover:bg-sunken hover:text-ink')}>
        {Icon && <Icon size={14} />}{label}<ChevronDown size={13} className={cx('transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div role="menu" className={cx('absolute top-full z-50 mt-1 w-72 overflow-hidden rounded-xl border border-line bg-panel p-1 shadow-card', align === 'right' ? 'right-0' : 'left-0')}>
          {children(close)}
        </div>
      )}
    </div>
  );
}

function MenuItem({ icon: Icon, label, hint, onClick, current }: { icon: LucideIcon; label: string; hint: string; onClick: () => void; current?: boolean }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} aria-current={current ? 'page' : undefined}
      className={cx('flex w-full items-start gap-3 rounded-lg px-2.5 py-2 text-left transition', current ? 'bg-accent/10 text-accent' : 'hover:bg-sunken')}>
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-sunken text-accent"><Icon size={14} /></span>
      <span className="min-w-0"><span className="block text-[13px] font-bold">{label}</span><span className="block text-[11px] text-muted">{hint}</span></span>
    </button>
  );
}

/** Row 1 "+ New": the record type first, then the form. */
export function NewMenu() {
  const { newTicket } = useSamadhan();
  return (
    <Menu label="New" icon={PlusCircle} align="right" primary testId="new-menu">
      {(close) => (
        <>
          <div className="px-2.5 pb-1 pt-1.5 text-[10.5px] font-bold uppercase tracking-wider text-faint">What would you like to log?</div>
          {NEW_TYPES.map((t) => <MenuItem key={t.key} icon={t.icon} label={t.label} hint={t.hint} onClick={() => { close(); newTicket({ recordClass: t.key }); }} />)}
        </>
      )}
    </Menu>
  );
}

/** Row 1 person menu: name, role, availability (round robin) and My preferences. */
export function PersonMenu({ statuses, availBusy, onAvailability, onPreferences }: {
  statuses: Record<string, string>; availBusy: boolean; onAvailability: (v: Availability) => void; onPreferences: () => void;
}) {
  const { me } = useSamadhan();
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const DOT: Record<string, string> = { AVAILABLE: 'bg-good', UNAVAILABLE: 'bg-bad', TRAINING: 'bg-accent' };
  return (
    <div ref={ref} className="relative shrink-0">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label="My account" onClick={() => setOpen((o) => !o)} className="relative flex items-center gap-1 rounded-full p-0.5 hover:bg-sunken">
        <Avatar email={me.email} name={me.name} />
        <span aria-hidden className={cx('absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-panel', DOT[me.availability] ?? 'bg-warn')} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-1 w-64 rounded-xl border border-line bg-panel p-3 shadow-card">
          <div className="truncate text-[13px] font-bold">{me.name}</div>
          <div className="truncate text-2xs text-muted">{me.email} · {me.role}</div>
          <label className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-bg px-2.5 py-1.5">
            <span aria-hidden className={cx('h-2 w-2 shrink-0 rounded-full', DOT[me.availability] ?? 'bg-warn')} />
            <span className="sr-only">My status</span>
            <select value={me.availability} disabled={availBusy} onChange={(e) => onAvailability(e.target.value as Availability)} className="min-w-0 flex-1 bg-transparent text-xs font-semibold focus:outline-none">
              {Object.entries(statuses).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </label>
          <p className="mt-1.5 text-[11px] leading-snug text-faint">Only agents who are Available get tickets automatically.</p>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onPreferences(); }} className="mt-2 flex w-full items-center gap-2 rounded-lg px-1.5 py-1.5 text-xs font-semibold text-muted hover:bg-sunken hover:text-ink"><SlidersHorizontal size={13} /> My preferences</button>
        </div>
      )}
    </div>
  );
}

/** Row 2: the service desks as a horizontal menu (only while the multi-desk mode is on). */
export function DeskBar() {
  const { meta, scope, workspace, setWorkspace } = useSamadhan();
  if (!multiDesk(meta)) return null;
  const inScope = (key: string) => !Array.isArray(scope.workspaces) || !scope.workspaces.length || scope.workspaces.includes(key);
  const list = availableWorkspaces(meta).filter((w) => inScope(w.key));
  if (list.length < 2) return null;
  return (
    <div className="scroll-thin overflow-x-auto bg-plum">
      <div className="mx-auto flex max-w-7xl items-stretch gap-0.5 px-2 lg:px-4" role="radiogroup" aria-label="Service desk" data-testid="workspace-switcher">
        {[{ key: '', name: 'All service desks', shortCode: 'All' }, ...list].map((w) => {
          const on = workspace === w.key;
          return (
            <button key={w.key || 'all'} type="button" role="radio" aria-checked={on} aria-label={w.key ? w.name : 'All service desks'} title={w.name} onClick={() => setWorkspace(w.key)}
              className={cx('relative whitespace-nowrap px-3.5 py-2.5 text-[13px] font-semibold transition', on ? 'text-white' : 'text-white/65 hover:text-white')}>
              {w.key ? w.name : 'All desks'}
              {on && <span aria-hidden className="absolute inset-x-2 bottom-0 h-[3px] rounded-t bg-gradient-to-r from-accent to-accent-deep" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * "Go to" (2026-12-03): type to find any screen, star screens (a starred Control / Govern screen also shows in the row),
 * and jump back to the last tickets opened. Shortcut G.
 */
function GoTo({ items, active, favs, onToggleFav, onOpen, recent, onOpenTicket }: {
  items: NavItem[]; active: Screen; favs: string[]; onToggleFav: (s: Screen) => void; onOpen: (n: NavItem) => void;
  recent: { id: number; s: string }[]; onOpenTicket: (id: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  // The row scrolls sideways (overflow), so the panel is placed against the window under the button.
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const close = () => { setOpen(false); setQ(''); };
  const ref = useDismiss(open, close);
  useEffect(() => {
    if (!open) return;
    const r = ref.current?.getBoundingClientRect();
    if (r) setPos({ top: r.bottom + 4, right: Math.max(8, window.innerWidth - r.right) });
  }, [open, ref]);
  useEffect(() => {
    const onKey = () => setOpen(true);
    window.addEventListener('samadhan:goto', onKey);
    return () => window.removeEventListener('samadhan:goto', onKey);
  }, []);
  const term = q.trim().toLowerCase();
  const screens = items.filter((n) => !term || `${n.label} ${n.hint} ${n.group}`.toLowerCase().includes(term))
    .sort((a, b) => Number(favs.includes(b.id)) - Number(favs.includes(a.id)));
  const tickets = recent.filter((r) => !term || `${r.id} ${r.s}`.toLowerCase().includes(term));
  const first = () => { if (screens[0]) { close(); onOpen(screens[0]); } else if (tickets[0]) { close(); onOpenTicket(tickets[0].id); } };
  return (
    <div ref={ref} className="relative ml-auto shrink-0" data-testid="goto-menu">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))} title="Find a screen or a recent ticket (G)"
        className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-line px-2.5 py-1.5 text-[13px] font-semibold text-muted transition hover:bg-sunken hover:text-ink">
        <Search size={14} /><span className="hidden sm:inline">Go to</span><kbd className="hidden rounded border border-line bg-sunken px-1 text-[10px] md:inline">G</kbd>
      </button>
      {open && (
        <div role="menu" style={pos ? { top: pos.top, right: pos.right } : undefined}
          className="fixed left-2 z-50 max-h-[75vh] overflow-y-auto rounded-xl border border-line bg-panel p-1.5 shadow-card sm:left-auto sm:w-80">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') first(); }}
            placeholder="Find a screen or a recent ticket…" aria-label="Find a screen or a recent ticket" className="mb-1 h-9 w-full rounded-lg border border-line bg-bg px-2.5 text-[13px] focus:border-accent focus:outline-none" />
          {screens.length > 0 && <div className="px-2 pb-0.5 pt-1 text-[10.5px] font-bold uppercase tracking-wider text-faint">Screens</div>}
          {screens.map((n) => {
            const fav = favs.includes(n.id);
            return (
              <div key={n.id} className={cx('flex items-center rounded-lg', active === n.id ? 'bg-accent/10 text-accent' : 'hover:bg-sunken')}>
                <button type="button" role="menuitem" onClick={() => { close(); onOpen(n); }} className="flex min-w-0 flex-1 items-center gap-2.5 px-2 py-1.5 text-left">
                  <n.icon size={14} className="shrink-0 text-accent" />
                  <span className="min-w-0"><span className="block truncate text-[13px] font-semibold">{n.label}</span><span className="block truncate text-[11px] text-muted">{n.hint}</span></span>
                </button>
                <button type="button" onClick={() => onToggleFav(n.id)} aria-pressed={fav} aria-label={fav ? `Remove ${n.label} from favourites` : `Add ${n.label} to favourites`} title={fav ? 'Remove from favourites' : 'Add to favourites (shows in the top row)'}
                  className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-lg', fav ? 'text-warn' : 'text-faint hover:text-warn')}>
                  <Star size={14} fill={fav ? 'currentColor' : 'none'} />
                </button>
              </div>
            );
          })}
          {tickets.length > 0 && <div className="mt-1 border-t border-line px-2 pb-0.5 pt-2 text-[10.5px] font-bold uppercase tracking-wider text-faint">Recently viewed tickets</div>}
          {tickets.map((r) => (
            <button key={r.id} type="button" role="menuitem" onClick={() => { close(); onOpenTicket(r.id); }} className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left hover:bg-sunken" data-testid="recent-ticket">
              <History size={14} className="shrink-0 text-muted" />
              <span className="num shrink-0 text-2xs font-bold text-muted">#{r.id}</span>
              <span className="min-w-0 truncate text-[13px]">{r.s || 'Ticket'}</span>
            </button>
          ))}
          {!screens.length && !tickets.length && <p className="px-2 py-2 text-2xs text-muted">Nothing matches. Search ticket contents with the search box at the top.</p>}
        </div>
      )}
    </div>
  );
}

/** Row 3: the sections. All screens in one row, grouped Operate | Control | Govern (2026-12-06: no drop-downs). */
export function SectionBar({ items, active, onOpen, onBack, favs = [], onToggleFav, recent = [], onOpenTicket, badges = {} }: {
  items: NavItem[]; active: Screen; onOpen: (n: NavItem) => void; onBack: () => void; badges?: Partial<Record<Screen, number>>;
  favs?: string[]; onToggleFav?: (s: Screen) => void; recent?: { id: number; s: string }[]; onOpenTicket?: (id: number) => void;
}) {
  const operate = items.filter((n) => n.group === 'Operate');
  const groups = (['Control', 'Govern'] as const).map((g) => ({ g, list: items.filter((n) => n.group === g) })).filter((x) => x.list.length);
  const btn = (n: NavItem) => (
    <button key={n.id} type="button" title={n.hint} aria-current={active === n.id ? 'page' : undefined} onClick={() => onOpen(n)}
      className={cx('flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-semibold transition', active === n.id ? 'bg-accent/10 text-accent' : 'text-muted hover:bg-sunken hover:text-ink')}>
      <n.icon size={14} />{n.label}
      {(badges[n.id] ?? 0) > 0 && <span className={cx('num rounded-full px-1.5 text-[10px] font-bold leading-4 text-white', n.id === 'approvals' ? 'bg-warn' : 'bg-accent')} title={n.id === 'approvals' ? 'Waiting for your decision' : 'Open tickets assigned to you'}>{(badges[n.id] ?? 0) > 99 ? '99+' : badges[n.id]}</span>}
    </button>
  );
  return (
    <div className="border-b border-line bg-panel">
      <nav aria-label="Sections" className="scroll-thin mx-auto flex max-w-7xl items-center gap-0.5 overflow-x-auto px-2 py-1.5 lg:px-4">
        <button type="button" onClick={onBack} aria-label="Back" title="Back" className="mr-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink"><ArrowLeft size={16} /></button>
        <span className="sr-only">Operate</span>
        {operate.map(btn)}
        {groups.map(({ g, list }) => (
          <div key={g} role="group" aria-label={g} className="flex shrink-0 items-center gap-0.5" data-testid={`menu-${g.toLowerCase()}`}>
            <span aria-hidden className="ml-1.5 mr-1 h-5 w-px shrink-0 bg-line" />
            <span className="mr-0.5 shrink-0 text-[10px] font-bold uppercase tracking-wider text-faint">{g}</span>
            {list.map(btn)}
          </div>
        ))}
        {onToggleFav && onOpenTicket && <GoTo items={items} active={active} favs={favs} onToggleFav={onToggleFav} onOpen={onOpen} recent={recent} onOpenTicket={onOpenTicket} />}
      </nav>
    </div>
  );
}
