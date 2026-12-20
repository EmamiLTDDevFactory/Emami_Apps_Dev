'use client';
/**
 * Small UI kit, consumer-app style: big tap targets (44 px), one obvious primary action, bottom sheets on phones /
 * side panels on desktop, toasts that say what happened in plain words, skeletons instead of spinners, empty states
 * that say what to do next.
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, ChevronRight, Loader2, Search, X, AlertTriangle, Info } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import type { VhValue } from '@/lib/types';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

// ---------------------------------------------------------------- navigation (one page, URL keeps the screen)

export interface Route { to: string; query: Record<string, string> }
export const NavContext = createContext<{ route: Route; go: (to: string, query?: Record<string, string>) => void }>({ route: { to: '/', query: {} }, go: () => {} });
export const useNav = () => useContext(NavContext);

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
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[70] flex flex-col items-center gap-2 px-4 md:bottom-6" aria-live="polite">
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

// ---------------------------------------------------------------- primitives

type BtnKind = 'primary' | 'secondary' | 'ghost' | 'danger' | 'good';
export function Button({ kind = 'secondary', busy, icon, children, className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: BtnKind; busy?: boolean; icon?: ReactNode }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || busy}
      className={cx('inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50',
        kind === 'primary' && 'bg-accent text-accent-ink shadow-card hover:bg-accent-deep',
        kind === 'good' && 'bg-good text-white shadow-card hover:brightness-110',
        kind === 'danger' && 'bg-bad text-white hover:brightness-110',
        kind === 'secondary' && 'border border-line bg-panel text-ink hover:border-accent/40 hover:bg-sunken',
        kind === 'ghost' && 'text-accent hover:bg-sunken',
        className)}
    >
      {busy ? <Loader2 size={16} className="animate-spin" /> : icon}
      {children}
    </button>
  );
}

export const Card = ({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) => (
  onClick
    ? <button type="button" onClick={onClick} className={cx('block w-full rounded-2xl border border-line bg-panel p-4 text-left shadow-card transition hover:shadow-cardHover active:scale-[0.995]', className)}>{children}</button>
    : <div className={cx('rounded-2xl border border-line bg-panel p-4 shadow-card', className)}>{children}</div>
);

const TONES = { good: 'bg-good/10 text-good', warn: 'bg-warn/10 text-warn', bad: 'bg-bad/10 text-bad', info: 'bg-accent/10 text-accent', muted: 'bg-sunken text-muted' } as const;
export const Badge = ({ tone = 'muted', children, className }: { tone?: keyof typeof TONES; children: ReactNode; className?: string }) => (
  <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-2xs font-semibold', TONES[tone], className)}>{children}</span>
);

export const Skeleton = ({ className }: { className?: string }) => <div className={cx('skeleton rounded-xl', className)} />;
export const ListSkeleton = ({ rows = 4 }: { rows?: number }) => <div className="space-y-3">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="h-20" />)}</div>;

export function Empty({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-panel px-6 py-10 text-center">
      {icon && <div className="mb-3 rounded-full bg-sunken p-3 text-accent">{icon}</div>}
      <p className="font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const ErrorBox = ({ text, retry }: { text: string; retry?: () => void }) => (
  <div className="flex items-start gap-3 rounded-2xl border border-bad/30 bg-bad/5 p-4 text-sm">
    <AlertTriangle size={18} className="mt-0.5 shrink-0 text-bad" />
    <div className="flex-1"><p className="font-medium text-bad">{text}</p>{retry && <button type="button" onClick={retry} className="mt-1 font-semibold text-accent">Try again</button>}</div>
  </div>
);

/** Segmented tabs (scroll sideways on phones). */
export function Tabs<K extends string>({ tabs, value, onChange }: { tabs: { key: K; label: string; count?: number }[]; value: K; onChange: (k: K) => void }) {
  return (
    <div className="scroll-thin -mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist">
      {tabs.map((t) => (
        <button key={t.key} type="button" role="tab" aria-selected={value === t.key} onClick={() => onChange(t.key)}
          className={cx('min-h-[40px] shrink-0 rounded-full px-4 text-sm font-semibold transition', value === t.key ? 'bg-plum text-white' : 'border border-line bg-panel text-ink hover:bg-sunken')}>
          {t.label}{t.count !== undefined && <span className={cx('ml-1.5 rounded-full px-1.5 text-2xs', value === t.key ? 'bg-white/20' : 'bg-sunken text-muted')}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-panel px-3 focus-within:border-accent">
      <Search size={18} className="text-faint" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full bg-transparent text-sm outline-none placeholder:text-faint" />
      {value && <button type="button" aria-label="Clear" onClick={() => onChange('')}><X size={16} className="text-faint" /></button>}
    </label>
  );
}

/** Bottom sheet on phones, right panel on desktop. */
export function Sheet({ open, onClose, title, subtitle, children, footer, wide }: { open: boolean; onClose: () => void; title: string; subtitle?: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-stretch md:justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Close" className="absolute inset-0 bg-plum-deep/40" onClick={onClose} />
      <div className={cx('relative flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-bg shadow-pop animate-slideUp md:max-h-none md:rounded-none md:animate-slideIn', wide ? 'md:w-[min(980px,92vw)]' : 'md:w-[min(560px,92vw)]')}>
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-line md:hidden" />
        <div className="flex items-start gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0 flex-1"><h2 className="truncate text-lg font-bold">{title}</h2>{subtitle && <p className="text-sm text-muted">{subtitle}</p>}</div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-sunken"><X size={20} /></button>
        </div>
        <div className="scroll-thin flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="border-t border-line bg-panel px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>
  );
}

export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <label className="block">
    <span className="mb-1 block text-sm font-semibold">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
  </label>
);
export const inputCls = 'min-h-[44px] w-full rounded-xl border border-line bg-panel px-3 text-sm outline-none focus:border-accent';

export const Row = ({ label, value, onClick }: { label: ReactNode; value?: ReactNode; onClick?: () => void }) => (
  <button type="button" onClick={onClick} disabled={!onClick} className="flex min-h-[48px] w-full items-center gap-3 border-b border-line py-2 text-left last:border-0 disabled:cursor-default">
    <span className="flex-1 text-sm">{label}</span>
    {value !== undefined && <span className="text-sm font-semibold">{value}</span>}
    {onClick && <ChevronRight size={16} className="text-faint" />}
  </button>
);

// ---------------------------------------------------------------- SAP value help picker (like S/4 F4)

/**
 * Pick one or more codes of a SAP field: searches the server (codes + SAP texts in the logon language), shows the
 * code AND the name, remembers names of picked values. ctx narrows (e.g. ship-tos of one sold-to).
 */
export function ValuePicker({ field, label, value, onChange, multi = true, ctx, placeholder }: {
  field: string; label?: string; value: string[]; onChange: (v: string[]) => void; multi?: boolean; ctx?: Record<string, string>; placeholder?: string;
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
    if (!multi) { onChange([code]); setOpen(false); return; }
    onChange(value.includes(code) ? value.filter((v) => v !== code) : [...value, code]);
  };

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)} className={cx(inputCls, 'flex flex-wrap items-center gap-1.5 py-1.5 text-left')}>
        {value.length === 0 && <span className="text-faint">{placeholder || `Choose ${label?.toLowerCase() || ''}`}</span>}
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-lg bg-accent/10 px-2 py-1 text-xs font-semibold text-accent">
            {names[v] ? `${names[v]} · ${v}` : v}
            {multi && <span role="button" tabIndex={0} aria-label={`Remove ${v}`} onClick={(e) => { e.stopPropagation(); onChange(value.filter((x) => x !== v)); }} onKeyDown={() => {}}><X size={12} /></span>}
          </span>
        ))}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={label || 'Choose'} subtitle="Live from SAP - search by name or code"
        footer={multi ? <Button kind="primary" className="w-full" onClick={() => setOpen(false)}>Done{value.length ? ` (${value.length} chosen)` : ''}</Button> : undefined}>
        <SearchBox value={q} onChange={setQ} placeholder="Type a name, city or code" />
        <div className="mt-3">
          {err && <ErrorBox text={err} />}
          {loading && !list.length && <ListSkeleton rows={3} />}
          {!loading && !err && !list.length && <p className="py-6 text-center text-sm text-muted">Nothing found for &quot;{q}&quot;</p>}
          {list.map((v) => (
            <button key={v.code} type="button" onClick={() => toggle(v.code)} className="flex min-h-[52px] w-full items-center gap-3 border-b border-line py-2 text-left">
              <span className={cx('flex h-5 w-5 shrink-0 items-center justify-center rounded-md border', value.includes(v.code) ? 'border-accent bg-accent text-white' : 'border-line')}>
                {value.includes(v.code) && <CheckCircle2 size={14} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{v.text || v.code}</span>
                <span className="block truncate text-xs text-muted">{v.code}{v.extra?.city ? ` · ${v.extra.city}` : ''}{v.extra?.ean ? ` · EAN ${v.extra.ean}` : ''}</span>
              </span>
            </button>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

/** Number tile for the home screen. */
export const Stat = ({ label, value, sub, tone, onClick }: { label: string; value: ReactNode; sub?: string; tone?: 'good' | 'warn' | 'bad'; onClick?: () => void }) => (
  <Card onClick={onClick} className="p-3">
    <p className="text-xs font-medium text-muted">{label}</p>
    <p className={cx('num mt-1 text-xl font-bold', tone === 'good' && 'text-good', tone === 'warn' && 'text-warn', tone === 'bad' && 'text-bad')}>{value}</p>
    {sub && <p className="text-2xs text-faint">{sub}</p>}
  </Card>
);
