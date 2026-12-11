'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import * as I from './icons';
import { COURSE_STATUS, MODULE_STATUS, initials } from '@/lib/format';
import type { CourseStatus, ModuleStatus, Tone } from '@/lib/types';

// ------------------------------------------------------------ buttons & inputs
const VARIANT = { primary: 'btn-primary', secondary: 'btn-secondary', danger: 'btn-danger', success: 'btn-success', ghost: 'btn-ghost', accent: 'btn-accent' } as const;
export function Button({ variant = 'secondary', size, className = '', busy, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANT; size?: 'sm' | 'lg'; busy?: boolean }) {
  return (
    <button type="button" className={`btn ${VARIANT[variant]} ${size ? `btn-${size}` : ''} ${className}`} disabled={busy || rest.disabled} {...rest}>
      {busy && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Field({ label, children, hint, error, required, className = '' }: { label: string; children: ReactNode; hint?: ReactNode; error?: string; required?: boolean; className?: string }) {
  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className="text-[11px] font-bold uppercase tracking-wide text-sap-muted">{label}{required && <span className="text-rose-500"> *</span>}</span>
      {children}
      {error ? <span className="text-[11.5px] font-semibold text-rose-600">{error}</span> : hint ? <span className="text-[11.5px] text-sap-muted">{hint}</span> : null}
    </label>
  );
}

export function Select({ value, onChange, options, className = '', disabled, label, placeholder }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className?: string; disabled?: boolean; label?: string; placeholder?: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={`field ${className}`} disabled={disabled} aria-label={label}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export function Toggle({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode; disabled?: boolean }) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 ${disabled ? 'opacity-60' : ''}`}>
      <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition ${checked ? 'bg-plum' : 'bg-slate-300'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? 'left-[18px]' : 'left-0.5'}`} />
      </button>
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-sap-ink">{label}</span>
        {hint && <span className="block text-[12px] text-sap-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function SearchBox({ value, onChange, placeholder = 'Search', className = 'w-64' }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sap-muted"><I.Search size={15} /></span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="field pl-8" />
      {value && <button type="button" aria-label="Clear search" onClick={() => onChange('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-sap-muted hover:text-sap-ink"><I.X size={14} /></button>}
    </div>
  );
}

// ------------------------------------------------------------ display
export function StatusChip({ status }: { status: CourseStatus }) {
  const s = COURSE_STATUS[status] || COURSE_STATUS.not_started;
  return <span className={`chip ${s.cls}`}>{s.label}</span>;
}
export function ModuleChip({ status }: { status: ModuleStatus }) {
  const s = MODULE_STATUS[status] || MODULE_STATUS.not_attempted;
  return <span className={`chip ${s.cls}`}>{s.label}</span>;
}
export function Chip({ children, tone = 'slate', className = '' }: { children: ReactNode; tone?: 'slate' | 'indigo' | 'green' | 'red' | 'amber' | 'sky' | 'violet'; className?: string }) {
  const t = { slate: 'bg-slate-100 text-slate-600', indigo: 'bg-plum-soft text-plum', green: 'bg-emerald-50 text-emerald-700', red: 'bg-rose-50 text-rose-700', amber: 'bg-amber-50 text-amber-700', sky: 'bg-sky-50 text-sky-700', violet: 'bg-violet-50 text-violet-700' }[tone];
  return <span className={`chip ${t} ${className}`}>{children}</span>;
}

export function Progress({ value, className = '', tone = 'plum', thin }: { value: number; className?: string; tone?: 'plum' | 'green' | 'red' | 'orange'; thin?: boolean }) {
  const bg = { plum: 'from-[#4F46E5] to-[#7C3AED]', green: 'from-emerald-500 to-teal-500', red: 'from-rose-500 to-red-500', orange: 'from-orange-400 to-amber-500' }[tone];
  return (
    <div className={`${thin ? 'h-1.5' : 'h-2'} w-full overflow-hidden rounded-full bg-slate-100 ${className}`} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full bg-gradient-to-r ${bg} transition-all duration-700`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Ring({ value, size = 88, stroke = 9, label, sub, color = '#4F46E5', track = '#EEF0F7' }: { value: number; size?: number; stroke?: number; label?: ReactNode; sub?: ReactNode; color?: string; track?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (v / 100) * c} style={{ transition: 'stroke-dashoffset 0.9s cubic-bezier(.16,1,.3,1)' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center leading-tight">
        <div>
          <div className="font-display text-lg font-extrabold tabular-nums">{label ?? `${Math.round(v)}%`}</div>
          {sub && <div className="text-[10px] font-bold uppercase tracking-wide opacity-70">{sub}</div>}
        </div>
      </div>
    </div>
  );
}

export function Avatar({ name, size = 32, className = '' }: { name: string; size?: number; className?: string }) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return (
    <span className={`inline-grid shrink-0 place-items-center rounded-full font-bold text-white ${className}`} style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, hsl(${h} 65% 52%), hsl(${(h + 40) % 360} 70% 45%))` }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

const KPI_TONE = { plum: 'from-indigo-500 to-violet-500', green: 'from-emerald-500 to-teal-500', red: 'from-rose-500 to-red-500', amber: 'from-amber-400 to-orange-500', sky: 'from-sky-400 to-blue-500', slate: 'from-slate-400 to-slate-500' } as const;
export function Kpi({ label, value, sub, tone = 'plum', icon, onClick }: { label: string; value: ReactNode; sub?: ReactNode; tone?: keyof typeof KPI_TONE; icon?: ReactNode; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick} className={`glass group relative overflow-hidden rounded-2xl p-4 text-left ${onClick ? 'card-hover' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-sap-muted">{label}</p>
        {icon && <span className={`grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br ${KPI_TONE[tone]} text-white shadow-sm`}>{icon}</span>}
      </div>
      <p className="mt-1 font-display text-[28px] font-extrabold leading-none tabular-nums text-sap-ink">{value}</p>
      {sub && <p className="mt-1.5 text-[11.5px] text-sap-muted">{sub}</p>}
    </Tag>
  );
}

export function Card({ title, sub, right, children, className = '', pad = true }: { title?: ReactNode; sub?: ReactNode; right?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`glass rounded-2xl ${className}`}>
      {(title || right) && (
        <div className="flex flex-wrap items-start gap-2 border-b border-sap-line/70 px-4 py-3">
          <div className="min-w-0 flex-1">
            {title && <h3 className="font-display text-[14px] font-bold text-sap-ink">{title}</h3>}
            {sub && <p className="text-[12px] text-sap-muted">{sub}</p>}
          </div>
          {right}
        </div>
      )}
      <div className={pad ? 'p-4' : ''}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, sub, right }: { title: string; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-xl font-extrabold tracking-tight text-sap-ink">{title}</h2>
        {sub && <p className="mt-0.5 text-[13px] text-sap-muted">{sub}</p>}
      </div>
      {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { id: T; label: ReactNode; count?: number }[] }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl bg-white p-1 ring-1 ring-sap-line" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-bold transition ${value === t.id ? 'bg-gradient-to-r from-[#3B4FD8] to-plum text-white shadow-glow' : 'text-sap-muted hover:bg-sap-head hover:text-sap-ink'}`}>
          {t.label}
          {t.count !== undefined && <span className={`rounded-full px-1.5 text-[10.5px] tabular-nums ${value === t.id ? 'bg-white/25' : 'bg-sap-head'}`}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Empty({ icon, title, sub, action }: { icon?: ReactNode; title: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-plum-soft text-plum">{icon ?? <I.Sparkles size={24} />}</span>
      <p className="mt-1 font-display text-[15px] font-bold text-sap-ink">{title}</p>
      {sub && <p className="max-w-md text-[13px] text-sap-muted">{sub}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = 'h-24' }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

export function Banner({ tone = 'info', children, action }: { tone?: 'info' | 'warn' | 'error' | 'ok'; children: ReactNode; action?: ReactNode }) {
  const t = { info: 'border-sky-200 bg-sky-50 text-sky-900', warn: 'border-amber-200 bg-amber-50 text-amber-900', error: 'border-rose-200 bg-rose-50 text-rose-900', ok: 'border-emerald-200 bg-emerald-50 text-emerald-900' }[tone];
  const Icon = tone === 'ok' ? I.CheckCircle : tone === 'info' ? I.Info : I.Alert;
  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-2.5 text-[13px] ${t}`} role={tone === 'error' ? 'alert' : 'status'}>
      <span className="mt-0.5 shrink-0"><Icon size={16} /></span>
      <div className="min-w-0 flex-1">{children}</div>
      {action}
    </div>
  );
}

// ------------------------------------------------------------ overlays
function useEscape(onClose: () => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
}

export function Modal({ title, sub, onClose, children, footer, width = 'max-w-xl' }: { title: ReactNode; sub?: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; width?: string }) {
  useEscape(onClose);
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-brand-deep/45 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" className={`pop-in flex max-h-[100dvh] w-full ${width} flex-col overflow-hidden bg-white shadow-pop sm:max-h-[92vh] sm:rounded-2xl`}>
        <div className="flex items-start gap-3 border-b border-sap-line px-5 py-4">
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[16px] font-extrabold text-sap-ink">{title}</h3>
            {sub && <p className="mt-0.5 text-[12.5px] text-sap-muted">{sub}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-sap-muted hover:bg-sap-head hover:text-sap-ink"><I.X size={18} /></button>
        </div>
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-sap-line bg-sap-row px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function Drawer({ title, sub, onClose, children, footer, width = 'max-w-2xl' }: { title: ReactNode; sub?: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; width?: string }) {
  useEscape(onClose);
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end bg-brand-deep/40 backdrop-blur-[2px]" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" className={`slide-in flex h-full w-full ${width} flex-col bg-white shadow-pop`}>
        <div className="flex items-start gap-3 border-b border-sap-line px-5 py-4">
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[17px] font-extrabold text-sap-ink">{title}</h3>
            {sub && <div className="mt-0.5 text-[12.5px] text-sap-muted">{sub}</div>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-sap-muted hover:bg-sap-head hover:text-sap-ink"><I.X size={18} /></button>
        </div>
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-sap-line bg-sap-row px-5 py-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

// ------------------------------------------------------------ toasts & confirm
type ToastItem = { id: number; text: string; tone: Tone };
type ConfirmOpts = { title: string; body?: ReactNode; ok?: string; danger?: boolean };
const Ctx = createContext<{ toast: (text: string, tone?: Tone) => void; confirm: (o: ConfirmOpts) => Promise<boolean> }>({ toast: () => {}, confirm: async () => false });
export const useUi = () => useContext(Ctx);

export function UiProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [ask, setAsk] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const seq = useRef(0);
  const toast = useCallback((text: string, tone: Tone = 'ok') => {
    seq.current += 1;
    const id = seq.current;
    setToasts((t) => [...t, { id, text, tone }].slice(-4));
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === 'error' ? 7000 : 4000);
  }, []);
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setAsk({ ...o, resolve })), []);
  const close = (v: boolean) => { ask?.resolve(v); setAsk(null); };
  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-3 sm:bottom-4 sm:left-auto sm:right-4 sm:top-auto sm:items-end">
        {toasts.map((t) => (
          <div key={t.id} role="status" className={`pop-in pointer-events-auto flex max-w-sm items-start gap-2 rounded-xl px-4 py-3 text-[13px] font-semibold text-white shadow-pop ${t.tone === 'error' ? 'bg-rose-600' : t.tone === 'info' ? 'bg-navy' : 'bg-emerald-600'}`}>
            <span className="mt-0.5 shrink-0">{t.tone === 'error' ? <I.Alert size={15} /> : t.tone === 'info' ? <I.Info size={15} /> : <I.CheckCircle size={15} />}</span>
            <span>{t.text}</span>
          </div>
        ))}
      </div>
      {ask && (
        <Modal title={ask.title} onClose={() => close(false)} width="max-w-md"
          footer={<><Button onClick={() => close(false)}>Cancel</Button><Button variant={ask.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{ask.ok || 'Confirm'}</Button></>}>
          <div className="text-[13.5px] leading-relaxed text-sap-ink">{ask.body}</div>
        </Modal>
      )}
    </Ctx.Provider>
  );
}

/** Small async-load hook: { data, error, loading, reload }. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    setLoading(true);
    fn().then((d) => { if (live) { setData(d); setError(''); } }).catch((e) => { if (live) setError(e instanceof Error ? e.message : String(e)); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { data, error, loading, reload: () => setN((x) => x + 1), setData };
}
