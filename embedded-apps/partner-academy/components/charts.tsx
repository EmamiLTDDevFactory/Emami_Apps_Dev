'use client';
import { useState, type ReactNode } from 'react';

/** Small dependency-free SVG charts in the Emami Apps palette. */
export type Seg = { label: string; value: number; color: string };

export function Donut({ segs, size = 168, stroke = 22, center }: { segs: Seg[]; size?: number; stroke?: number; center?: ReactNode }) {
  const total = segs.reduce((a, s) => a + s.value, 0);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const [hover, setHover] = useState<number | null>(null);
  let acc = 0;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" role="img" aria-label={segs.map((s) => `${s.label} ${s.value}`).join(', ')}>
          <circle cx={size / 2} cy={size / 2} r={r} stroke="#EEF0F7" strokeWidth={stroke} fill="none" />
          {total > 0 && segs.map((s, i) => {
            const len = (s.value / total) * c;
            const el = (
              <circle key={s.label} cx={size / 2} cy={size / 2} r={r} stroke={s.color} strokeWidth={hover === i ? stroke + 4 : stroke} fill="none"
                strokeDasharray={`${Math.max(0, len - (segs.length > 1 ? 2 : 0))} ${c}`} strokeDashoffset={-acc} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
                style={{ transition: 'stroke-width .15s' }} />
            );
            acc += len;
            return el;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          {hover !== null && segs[hover] ? (
            <div><div className="font-display text-2xl font-extrabold tabular-nums">{segs[hover].value}</div><div className="text-[11px] font-bold text-sap-muted">{segs[hover].label}</div></div>
          ) : center}
        </div>
      </div>
      <ul className="min-w-[150px] flex-1 space-y-1.5">
        {segs.map((s, i) => (
          <li key={s.label} className={`flex items-center gap-2 rounded-lg px-2 py-1 text-[12.5px] ${hover === i ? 'bg-sap-head' : ''}`} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            <span className="flex-1 text-sap-ink">{s.label}</span>
            <span className="font-bold tabular-nums text-sap-ink">{s.value}</span>
            <span className="w-10 text-right tabular-nums text-sap-muted">{total ? Math.round((s.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Horizontal stacked bars: one row per group with done / in progress / not started / overdue parts. */
export function StackBars({ rows, keys, max }: { rows: { label: string; parts: number[]; sub?: string }[]; keys: { label: string; color: string }[]; max?: number }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.parts.reduce((a, b) => a + b, 0)));
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-sap-muted">
        {keys.map((k) => <span key={k.label} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: k.color }} />{k.label}</span>)}
      </div>
      {rows.map((r) => {
        const sum = r.parts.reduce((a, b) => a + b, 0);
        return (
          <div key={r.label} className="grid grid-cols-[minmax(90px,170px)_1fr_auto] items-center gap-3">
            <div className="min-w-0"><p className="truncate text-[12.5px] font-semibold text-sap-ink" title={r.label}>{r.label}</p>{r.sub && <p className="text-[10.5px] text-sap-muted">{r.sub}</p>}</div>
            <div className="flex h-3.5 overflow-hidden rounded-full bg-slate-100" title={keys.map((k, i) => `${k.label}: ${r.parts[i]}`).join(' · ')}>
              {r.parts.map((v, i) => v > 0 && <div key={keys[i].label} style={{ width: `${(v / top) * 100}%`, background: keys[i].color }} className="h-full transition-all duration-700" />)}
            </div>
            <span className="w-12 text-right text-[12px] font-bold tabular-nums text-sap-ink">{sum ? Math.round((r.parts[0] / sum) * 100) : 0}%</span>
          </div>
        );
      })}
    </div>
  );
}

/** Column chart with an optional line (e.g. weekly completions). */
export function Columns({ data, color = '#4F46E5', height = 160, unit = '' }: { data: { label: string; value: number }[]; color?: string; height?: number; unit?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div>
      <div className="relative flex items-end gap-1.5" style={{ height }}>
        {[0.25, 0.5, 0.75, 1].map((g) => <div key={g} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-200" style={{ bottom: `${g * 100}%` }} />)}
        {data.map((d, i) => (
          <div key={d.label} className="relative flex h-full flex-1 flex-col justify-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            {hover === i && <div className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-navy px-2 py-1 text-[11px] font-bold text-white shadow-pop">{d.value}{unit} · {d.label}</div>}
            <div className="w-full rounded-t-md transition-all duration-700" style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value ? 3 : 0, background: hover === i ? '#312E81' : `linear-gradient(180deg, ${color}, ${color}B3)` }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5">
        {data.map((d, i) => <div key={d.label} className="flex-1 truncate text-center text-[10px] text-sap-muted">{i % Math.ceil(data.length / 8) === 0 ? d.label : ''}</div>)}
      </div>
    </div>
  );
}
