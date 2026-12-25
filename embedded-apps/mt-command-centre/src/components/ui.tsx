'use client';
/**
 * UI kit: the hub look (copy of Samadhan / publicity-expenses src/components/ui.tsx - Button, Card, Pill, Avatar, Kpi,
 * Select, MultiSelect, Skeleton, Empty, Drawer, Tabs, Field, Notice, Modal, Spinner, Table) plus what this app needs on
 * top: navigation context, toasts, data hooks, the SAP value-help picker and a few list helpers. Older props of this
 * app (Button kind/icon/busy, Card onClick, Tabs key/count, Sheet) are kept as thin aliases so every screen renders in
 * the hub style.
 */
import { createContext, forwardRef, useCallback, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { AlertTriangle, Check, CheckCircle2, ChevronDown, ChevronRight, Info, Loader2, Search, X, type LucideIcon } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { nameFromEmail } from '@/lib/hub';
import type { VhValue } from '@/lib/types';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

// ---------------------------------------------------------------- navigation (one page, the URL keeps the screen)

export interface Route { to: string; query: Record<string, string> }
export const NavContext = createContext<{ route: Route; go: (to: string, query?: Record<string, string>) => void }>({ route: { to: '/', query: {} }, go: () => {} });
export const useNav = () => useContext(NavContext);

// ---------------------------------------------------------------- "check only" (admin switch)
// While on, buttons that post to SAP (Button posts) are disabled; checks and simulations keep working.
export const CheckOnlyContext = createContext(false);
export const useCheckOnly = () => useContext(CheckOnlyContext);
export const CHECK_ONLY_TEXT = 'Check only is on: SAP checks run, but nothing is posted. An admin can switch it off under Admin.';

// ---------------------------------------------------------------- toasts

type Toast = { id: number; kind: 'ok' | 'error' | 'info'; text: string };
const ToastContext = createContext<(kind: Toast['kind'], text: string) => void>(() => {});
export const useToast = () => useContext(ToastContext);
export function ToastHost({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((kind: Toast['kind'], text: string) => {
    const id = Date.now() + Math.random();
    setList((l) => [...l.slice(-2), { id, kind, text }]);
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), kind === 'error' ? 7000 : 4000);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} className={cx('pointer-events-auto flex max-w-md items-start gap-2 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-pop animate-slideUp',
            t.kind === 'ok' ? 'bg-good' : t.kind === 'error' ? 'bg-bad' : 'bg-plum')}>
            {t.kind === 'ok' ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> : t.kind === 'error' ? <AlertTriangle size={18} className="mt-0.5 shrink-0" /> : <Info size={18} className="mt-0.5 shrink-0" />}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// ---------------------------------------------------------------- data

/** Load once (and on deps change); reload() refetches; errors kept for the screen to show. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);
  const run = useCallback(async () => {
    const n = ++seq.current;
    setLoading(true);
    try {
      const d = await load();
      if (n === seq.current) { setData(d); setError(''); }
    } catch (e) {
      if (n === seq.current) setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (n === seq.current) setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { void run(); }, [run]);
  return { data, error, loading, reload: run, setData };
}

/** Run an action with busy state + toast on error. */
export function useAction() {
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const run = useCallback(async <T,>(name: string, fn: () => Promise<T>, ok?: string | ((r: T) => string)): Promise<T | undefined> => {
    setBusy(name);
    try {
      const r = await fn();
      if (ok) toast('ok', typeof ok === 'function' ? ok(r) : ok);
      return r;
    } catch (e) {
      toast('error', e instanceof ApiError || e instanceof Error ? e.message : String(e));
      return undefined;
    } finally {
      setBusy('');
    }
  }, [toast]);
  return { busy, run };
}

// ---------------------------------------------------------------- hub primitives

// Explicit class map: Tailwind purges dynamically built class names.
const BTN: Record<string, string> = {
  primary: 'bg-gradient-to-br from-accent to-accent-deep text-accent-ink border-transparent shadow-sm hover:shadow-md',
  secondary: 'bg-panel text-ink border-line hover:bg-sunken',
  ghost: 'bg-transparent text-ink border-transparent hover:bg-sunken',
  danger: 'bg-panel text-bad border-bad/40 hover:bg-bad/10',
  good: 'bg-good text-white border-transparent shadow-sm hover:brightness-110',
};
const SIZE: Record<string, string> = { sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-lg', md: 'h-9 px-3.5 text-sm gap-1.5 rounded-xl' };
type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'good';

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: BtnVariant; size?: 'sm' | 'md';
  /** Alias of variant (older screens). */ kind?: BtnVariant;
  busy?: boolean; icon?: ReactNode;
  /** The button posts a document in SAP: disabled while "check only" is on. */ posts?: boolean;
}>(function Button({ variant, kind, size = 'md', busy, icon, className, children, disabled, posts, ...p }, ref) {
  const v = variant || kind || 'secondary';
  const checkOnly = useContext(CheckOnlyContext);
  const blocked = !!posts && checkOnly;
  return (
    <button
      ref={ref}
      type="button"
      {...p}
      title={blocked ? CHECK_ONLY_TEXT : p.title}
      aria-disabled={blocked || undefined}
      disabled={disabled || busy || blocked}
      className={cx('inline-flex items-center justify-center border font-semibold whitespace-nowrap transition-all active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none', BTN[v], SIZE[size], className)}
    >
      {busy ? <Loader2 size={14} className="animate-spin" /> : icon}
      {children}
    </button>
  );
});

/** Card with optional header (title / sub / actions). onClick makes the whole card a button (list cards). */
export function Card({ title, sub, actions, children, className, bodyClass, onClick }: { title?: ReactNode; sub?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClass?: string; onClick?: () => void }) {
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cx('block w-full rounded-2xl border border-line bg-panel p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-cardHover', className)}>
        {children}
      </button>
    );
  }
  const head = title || actions;
  return (
    <section className={cx('rounded-2xl border border-line bg-panel shadow-card', !head && 'p-4', className)}>
      {head && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <div>
            <h3 className="text-sm font-bold">{title}</h3>
            {sub && <p className="text-2xs text-muted">{sub}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">{actions}</div>
        </header>
      )}
      {head ? <div className={cx('p-4', bodyClass)}>{children}</div> : children}
    </section>
  );
}

export function Pill({ children, tone = 'neutral', title }: { children: ReactNode; tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'accent'; title?: string }) {
  const t = { neutral: 'bg-sunken text-muted', good: 'bg-good/15 text-good', warn: 'bg-warn/15 text-warn', bad: 'bg-bad/15 text-bad', accent: 'bg-accent/15 text-accent' }[tone];
  return <span title={title} className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-px text-2xs font-semibold', t)}>{children}</span>;
}

/** Status badge (same look as Pill; tone names of this app). */
const TONES = { good: 'bg-good/15 text-good', warn: 'bg-warn/15 text-warn', bad: 'bg-bad/15 text-bad', info: 'bg-accent/15 text-accent', muted: 'bg-sunken text-muted' } as const;
export const Badge = ({ tone = 'muted', children, className }: { tone?: keyof typeof TONES; children: ReactNode; className?: string }) => (
  <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-px text-2xs font-semibold', TONES[tone], className)}>{children}</span>
);

// Initials avatar; hue picked from the email so a person keeps one colour everywhere.
const AVATAR = ['#4F3FD6', '#2a78d6', '#1f7a4d', '#b45309', '#c2185b', '#0e7490', '#7c3aed', '#be123c'];
export function Avatar({ email, name, size = 32 }: { email: string; name?: string | null; size?: number }) {
  const label = name || nameFromEmail(email);
  const initials = label.split(/\s+/).map((p) => p.replace(/^[^\p{L}\p{N}]+/u, '')).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  let h = 0;
  for (const ch of email) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-full font-bold text-white" style={{ width: size, height: size, fontSize: size * 0.38, background: AVATAR[h % AVATAR.length] }}>
      {initials || '?'}
    </span>
  );
}

/** KPI tile; clickable tiles drill down (chevron + lift on hover). */
export function Kpi({ label, value, sub, icon: Icon, tone = 'accent', onClick }: { label: string; value: ReactNode; sub?: ReactNode; icon: LucideIcon; tone?: 'accent' | 'good' | 'warn' | 'bad'; onClick?: () => void }) {
  const t = { accent: 'bg-accent/10 text-accent', good: 'bg-good/10 text-good', warn: 'bg-warn/10 text-warn', bad: 'bg-bad/10 text-bad' }[tone];
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      {...(onClick ? { type: 'button' as const, onClick } : {})}
      className={cx('group relative flex w-full items-start gap-3 rounded-2xl border border-line bg-panel p-4 text-left shadow-card transition', onClick && 'hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-cardHover')}
    >
      {onClick && <ChevronRight size={16} aria-hidden className="absolute right-3 top-3 text-faint transition group-hover:translate-x-0.5 group-hover:text-accent" />}
      <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', t)}><Icon size={19} /></span>
      <div className="min-w-0">
        <div className="text-2xs font-bold uppercase tracking-wide text-muted">{label}</div>
        <div className="num mt-0.5 text-2xl font-extrabold tracking-tight">{value}</div>
        {sub && <div className="num mt-0.5 truncate text-2xs text-muted">{sub}</div>}
      </div>
    </Tag>
  );
}

/** Compact number tile (older screens); same card look as Kpi without the icon. */
export const Stat = ({ label, value, sub, tone, onClick }: { label: string; value: ReactNode; sub?: string; tone?: 'good' | 'warn' | 'bad'; onClick?: () => void }) => {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag {...(onClick ? { type: 'button' as const, onClick } : {})}
      className={cx('group relative block w-full rounded-2xl border border-line bg-panel p-3 text-left shadow-card transition', onClick && 'hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-cardHover')}>
      {onClick && <ChevronRight size={14} aria-hidden className="absolute right-2.5 top-2.5 text-faint group-hover:text-accent" />}
      <p className="text-2xs font-bold uppercase tracking-wide text-muted">{label}</p>
      <p className={cx('num mt-0.5 text-xl font-extrabold tracking-tight', tone === 'good' && 'text-good', tone === 'warn' && 'text-warn', tone === 'bad' && 'text-bad')}>{value}</p>
      {sub && <p className="num truncate text-2xs text-muted">{sub}</p>}
    </Tag>
  );
};

export const inputBase = 'rounded-xl border border-line bg-panel px-3 text-sm text-ink placeholder:text-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15';
export const inputCls = `h-9 w-full ${inputBase}`;
export const textareaCls = `w-full py-2 ${inputBase}`;

export function Select({ value, onChange, options, label, className }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; label: string; className?: string }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={cx('h-9', inputBase, 'pr-8', className)}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

/** Dropdown with checkboxes: an empty pick means "any". */
export function MultiSelect({ label, values, onChange, options, className, align = 'left', anyLabel = 'Any' }: {
  label: string; values: string[]; onChange: (v: string[]) => void; options: { value: string; label: string }[]; className?: string; align?: 'left' | 'right'; anyLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);
  const picked = new Set(values);
  const shown = filter ? options.filter((o) => o.label.toLowerCase().includes(filter.toLowerCase())) : options;
  const labelOf = (v: string) => options.find((o) => o.value === v)?.label ?? v;
  const summary = values.length === 0 ? anyLabel : values.length === 1 ? labelOf(values[0]) : `${values.length} selected`;
  const toggle = (v: string) => onChange(picked.has(v) ? values.filter((x) => x !== v) : [...values, v]);
  return (
    <div ref={box} className={cx('relative', className)}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className={cx('flex h-9 w-full items-center gap-1.5 text-left', inputBase, values.length > 0 && 'border-accent/50 bg-accent/[0.04]')}>
        <span className="shrink-0 text-2xs font-bold uppercase tracking-wide text-muted">{label}</span>
        <span className={cx('min-w-0 flex-1 truncate text-[13px]', values.length ? 'font-semibold text-accent' : 'text-muted')}>{summary}</span>
        <ChevronDown size={14} className="shrink-0 text-faint" />
      </button>
      {open && (
        <div role="listbox" aria-multiselectable="true" aria-label={label} className={cx('absolute z-30 mt-1 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-panel p-1.5 shadow-pop', align === 'right' ? 'right-0' : 'left-0')}>
          {options.length > 8 && <input autoFocus value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Find…" aria-label={`Find ${label}`} className={cx(inputCls, 'mb-1 h-8 text-xs')} />}
          <ul className="scroll-thin max-h-64 overflow-y-auto">
            {shown.map((o) => (
              <li key={o.value}>
                <button type="button" role="option" aria-selected={picked.has(o.value)} onClick={() => toggle(o.value)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] hover:bg-sunken">
                  <span className={cx('grid h-4 w-4 shrink-0 place-items-center rounded border', picked.has(o.value) ? 'border-accent bg-accent text-white' : 'border-line bg-panel')}>{picked.has(o.value) && <Check size={11} strokeWidth={3} />}</span>
                  <span className="min-w-0 flex-1 truncate">{o.label}</span>
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="px-2 py-1.5 text-xs text-muted">No match</li>}
          </ul>
          {values.length > 0 && <button type="button" onClick={() => onChange([])} className="mt-1 w-full rounded-lg px-2 py-1 text-left text-2xs font-bold text-accent hover:bg-sunken">Clear ({values.length})</button>}
        </div>
      )}
    </div>
  );
}

export const Skeleton = ({ className }: { className?: string }) => <div className={cx('skeleton rounded-xl', className)} />;
export const ListSkeleton = ({ rows = 4 }: { rows?: number }) => <div className="space-y-3" aria-busy="true" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-16" />)}</div>;

export function Empty({ icon, title, text, action, children }: { icon?: ReactNode | LucideIcon; title: string; text?: string; action?: ReactNode; children?: ReactNode }) {
  const isComp = typeof icon === 'function' || (typeof icon === 'object' && icon !== null && 'render' in (icon as object));
  const Ico = isComp ? (icon as LucideIcon) : null;
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-panel px-6 py-12 text-center">
      {icon && <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sunken text-faint">{Ico ? <Ico size={22} /> : (icon as ReactNode)}</span>}
      <p className="font-semibold">{title}</p>
      {(text || children) && <div className="max-w-md text-sm text-muted">{text}{children}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export const ErrorBox = ({ text, retry }: { text: string; retry?: () => void }) => (
  <Notice tone="bad"><span>{text}</span>{retry && <button type="button" onClick={retry} className="ml-2 font-bold underline">Try again</button>}</Notice>
);

/** Inline banner for an error or a confirmation. */
export function Notice({ tone = 'bad', children, onClose }: { tone?: 'bad' | 'good' | 'warn' | 'info'; children: ReactNode; onClose?: () => void }) {
  const t = { bad: 'border-bad/30 bg-bad/10 text-bad', good: 'border-good/30 bg-good/10 text-good', warn: 'border-warn/30 bg-warn/10 text-warn', info: 'border-accent/30 bg-accent/5 text-ink' }[tone];
  return (
    <div role={tone === 'bad' ? 'alert' : 'status'} className={cx('flex items-start gap-2 rounded-xl border px-3 py-2 text-[13px] font-medium', t)}>
      <div className="min-w-0 flex-1">{children}</div>
      {onClose && <button type="button" onClick={onClose} aria-label="Dismiss" className="shrink-0 opacity-70 hover:opacity-100"><X size={14} /></button>}
    </div>
  );
}

/** Segmented tabs. Accepts {id,label} (hub) or {key,label,count} (older screens). */
type TabItem<T> = { id?: T; key?: T; label: ReactNode; count?: number };
export function Tabs<T extends string>({ tabs, value, onChange, label = 'Sections' }: { tabs: TabItem<T>[]; value: T; onChange: (t: T) => void; label?: string }) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-sunken p-1 ring-1 ring-inset ring-line">
      {tabs.map((t) => {
        const id = (t.id ?? t.key) as T;
        const on = value === id;
        return (
          <button key={id} role="tab" type="button" aria-selected={on} onClick={() => onChange(id)}
            className={cx('whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition', on ? 'bg-panel text-accent shadow-card ring-1 ring-line' : 'text-muted hover:text-ink')}>
            {t.label}{t.count !== undefined && <span className={cx('ml-1.5 rounded-md px-1.5 text-2xs', on ? 'bg-accent/10' : 'bg-panel text-muted')}>{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className={cx('flex h-9 items-center gap-2', inputBase)}>
      <Search size={15} className="shrink-0 text-faint" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} data-autofocus
        type="search" inputMode="search" autoComplete="off" spellCheck={false} className="w-full bg-transparent text-sm outline-none placeholder:text-faint [&::-webkit-search-cancel-button]:hidden" />
      {value && <button type="button" aria-label="Clear" onClick={() => onChange('')}><X size={14} className="text-faint" /></button>}
    </label>
  );
}

/** Side drawer (hub style) with Esc to close and focus moved in/back. */
export function Drawer({ open, onClose, title, children, width = 640, footer }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; width?: number; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // callers pass a fresh onClose on every render (e.g. () => setOpen(false)): keep it in a ref so the focus effect
  // runs only when the drawer opens / closes - otherwise every keystroke in a search box re-ran it and stole focus
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    // a picker's search box gets the cursor (type at once); other drawers focus the panel (Esc and screen readers)
    const first = ref.current?.querySelector<HTMLElement>('[data-drawer-body] input[data-autofocus]');
    (first || ref.current)?.focus();
    const onKey = (e: KeyboardEvent) => {
      const dialogs = document.querySelectorAll('[data-drawer]');
      if (e.key === 'Escape' && dialogs[dialogs.length - 1]?.contains(ref.current)) close.current();
    };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [open]);
  if (!open) return null;
  return (
    <div data-drawer className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : 'Details'}>
      <div className="absolute inset-0 bg-plum-deep/40 backdrop-blur-[2px]" onClick={onClose} />
      <div ref={ref} tabIndex={-1} className="relative flex h-full w-full animate-slideIn flex-col border-l border-line bg-bg shadow-2xl outline-none" style={{ maxWidth: width }}>
        <div className="flex items-start justify-between gap-3 border-b border-line bg-panel px-5 py-4">
          <div className="min-w-0 flex-1">{title}</div>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close"><X size={16} /></Button>
        </div>
        <div data-drawer-body className="scroll-thin flex-1 overflow-auto p-5">{children}</div>
        {footer && <div className="border-t border-line bg-panel px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

/** Older name of Drawer: title + subtitle + optional footer; wide = 980 px. */
export function Sheet({ open, onClose, title, subtitle, children, footer, wide }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  return (
    <Drawer open={open} onClose={onClose} width={wide ? 980 : 600} footer={footer}
      title={<div><h2 className="truncate text-base font-extrabold">{title}</h2>{subtitle && <p className="text-xs text-muted">{subtitle}</p>}</div>}>
      {children}
    </Drawer>
  );
}

/** Label + control + optional hint, used by every form. */
export function Field({ label, required, hint, children, className }: { label: ReactNode; required?: boolean; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1 block text-2xs font-bold uppercase tracking-wide text-muted">{label}{required && <span className="text-bad"> *</span>}</span>
      {children}
      {hint && <span className="mt-1 block text-2xs text-faint">{hint}</span>}
    </label>
  );
}

/** Centered dialog (Esc / backdrop closes). */
export function Modal({ open, onClose, title, children, width = 520 }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; width?: number }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-plum-deep/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative flex max-h-[90vh] w-full animate-slideUp flex-col rounded-2xl border border-line bg-panel shadow-pop" style={{ maxWidth: width }}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <h2 className="text-sm font-bold">{title}</h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close"><X size={16} /></Button>
        </div>
        <div className="scroll-thin overflow-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <span aria-hidden className={cx('inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent', className)} />;
}

/** Plain table shell with sticky header. */
export function Table({ head, children, className }: { head: ReactNode[]; children: ReactNode; className?: string }) {
  return (
    <div className={cx('scroll-thin overflow-x-auto', className)}>
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">
            {head.map((h, i) => <th key={i} className="whitespace-nowrap px-3 py-2 font-bold">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

/** Label / value line in a detail panel; clickable lines drill down. */
export const Row = ({ label, value, onClick }: { label: ReactNode; value?: ReactNode; onClick?: () => void }) => (
  <button type="button" onClick={onClick} disabled={!onClick} className="flex min-h-[40px] w-full items-center gap-3 border-b border-line py-2 text-left last:border-0 disabled:cursor-default">
    <span className="flex-1 text-[13px]">{label}</span>
    {value !== undefined && <span className="text-[13px] font-semibold">{value}</span>}
    {onClick && <ChevronRight size={14} className="text-faint" />}
  </button>
);

/** Page heading inside the main area: title, one-line purpose, actions on the right. */
export function PageHead({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
        {sub && <p className="text-[13px] text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- SAP value help picker (like F4)

/**
 * Pick one or more codes of a SAP field: searches the server (codes + SAP texts in the logon language), shows
 * "Name (code)", remembers names of picked values. ctx narrows (e.g. ship-tos of one sold-to).
 */
export function ValuePicker({ field, label, value, onChange, multi = true, ctx, placeholder, onName }: {
  field: string; label?: string; value: string[]; onChange: (v: string[]) => void; multi?: boolean; ctx?: Record<string, string>; placeholder?: string;
  /** the SAP name of a picked code (to show "Name (code)" elsewhere on the page) */
  onName?: (code: string, name: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [list, setList] = useState<VhValue[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [names, setNames] = useState<Record<string, string>>({});
  const ctxKey = JSON.stringify(ctx || {});

  useEffect(() => {
    if (!open && value.every((v) => names[v])) return;
    let live = true;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await api.vh(field, open ? q : '', ctx || {});
        if (!live) return;
        setList(r.values); setErr('');
        setNames((n) => ({ ...n, ...Object.fromEntries(r.values.map((v) => [v.code, v.text])) }));
      } catch (e) { if (live) setErr(e instanceof Error ? e.message : 'Could not load'); } finally { if (live) setLoading(false); }
    }, open ? 250 : 0);
    return () => { live = false; clearTimeout(t); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [field, q, open, ctxKey]);

  const toggle = (code: string) => {
    onName?.(code, names[code] || '');
    if (!multi) { onChange([code]); setOpen(false); return; }
    onChange(value.includes(code) ? value.filter((v) => v !== code) : [...value, code]);
  };

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)} className={cx('flex min-h-9 w-full flex-wrap items-center gap-1.5 py-1 text-left', inputBase)}>
        {value.length === 0 && <span className="text-faint">{placeholder || `Choose ${label?.toLowerCase() || ''}`}</span>}
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-md bg-accent/10 px-1.5 py-0.5 text-xs font-semibold text-accent">
            {names[v] && names[v] !== v ? `${names[v]} (${v})` : v}
            {multi && <span role="button" tabIndex={0} aria-label={`Remove ${v}`} onClick={(e) => { e.stopPropagation(); onChange(value.filter((x) => x !== v)); }} onKeyDown={() => {}}><X size={12} /></span>}
          </span>
        ))}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={label || 'Choose'} subtitle={`${label || 'Values'} from SAP - search by name or code`}
        footer={multi ? <Button variant="primary" className="w-full" onClick={() => setOpen(false)}>Done{value.length ? ` (${value.length} chosen)` : ''}</Button> : undefined}>
        <SearchBox value={q} onChange={setQ} placeholder="Type a name, city or code" />
        <div className="mt-3">
          {err && <ErrorBox text={err} />}
          {loading && !list.length && <ListSkeleton rows={3} />}
          {!loading && !err && !list.length && (
            <p className="py-6 text-center text-sm text-muted">Nothing found for &quot;{q}&quot;{/^\d{1,4}$/.test(q.trim()) ? <span className="block text-xs">Keep typing the number: from 5 digits the matching codes show.</span> : null}</p>
          )}
          {list.map((v) => (
            <button key={v.code} type="button" onClick={() => toggle(v.code)} className="flex min-h-[48px] w-full items-center gap-3 border-b border-line py-2 text-left">
              <span className={cx('flex h-5 w-5 shrink-0 items-center justify-center rounded-md border', value.includes(v.code) ? 'border-accent bg-accent text-white' : 'border-line')}>
                {value.includes(v.code) && <Check size={13} strokeWidth={3} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{v.text || v.code} <span className="font-normal text-faint">({v.code})</span></span>
                <span className="block truncate text-xs text-muted">{v.extra?.city ? `${v.extra.city}` : ''}{v.extra?.ean ? ` · EAN ${v.extra.ean}` : ''}</span>
              </span>
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}
