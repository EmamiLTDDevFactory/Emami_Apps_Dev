'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { cx, inputBase } from './ui';

export interface MultiOption { value: string; label: string }

/** Dropdown with checkboxes: pick any number of options. Nothing picked means "all". */
export default function MultiSelect({ label, allLabel, options, value, onChange, className }: {
  label: string; allLabel: string; options: MultiOption[]; value: string[]; onChange: (v: string[]) => void; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const shown = useMemo(() => options.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase())), [options, q]);
  const toggle = (v: string) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  const summary = !value.length ? allLabel : value.length === 1 ? (options.find((o) => o.value === value[0])?.label ?? value[0]) : `${value.length} selected`;

  return (
    <div ref={box} className={cx('relative', className)}>
      <button type="button" aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className={cx('flex h-9 w-full min-w-[9rem] items-center justify-between gap-2 pr-2', inputBase, value.length > 0 && 'border-accent/50 text-accent')}>
        <span className="truncate">{summary}</span>
        <ChevronDown size={14} className="shrink-0 text-faint" />
      </button>
      {open && (
        <div className="absolute left-0 z-30 mt-1 w-64 rounded-xl border border-line bg-panel p-2 shadow-pop">
          {options.length > 8 && (
            <label className="relative mb-1 block">
              <Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-faint" />
              <input autoFocus className={cx(inputBase, 'h-8 w-full pl-7 text-xs')} placeholder={`Find ${label.toLowerCase()}`} value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
          )}
          <div className="mb-1 flex items-center justify-between px-1 text-2xs text-muted">
            <button type="button" className="font-semibold hover:text-accent" onClick={() => onChange(shown.map((o) => o.value))}>Select {q ? 'shown' : 'all'}</button>
            <button type="button" className="font-semibold hover:text-accent" onClick={() => onChange([])} disabled={!value.length}>Clear</button>
          </div>
          <ul role="listbox" aria-multiselectable className="scroll-thin max-h-64 overflow-y-auto">
            {shown.map((o) => {
              const on = value.includes(o.value);
              return (
                <li key={o.value} role="option" aria-selected={on}>
                  <button type="button" onClick={() => toggle(o.value)} className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-xs hover:bg-sunken">
                    <span className={cx('grid h-4 w-4 shrink-0 place-items-center rounded border', on ? 'border-accent bg-accent text-white' : 'border-line bg-panel')}>{on && <Check size={11} />}</span>
                    <span className="truncate">{o.label}</span>
                  </button>
                </li>
              );
            })}
            {!shown.length && <li className="px-2 py-2 text-xs text-muted">No match</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
