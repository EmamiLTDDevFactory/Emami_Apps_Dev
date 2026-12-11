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

// ------------------------------------------------------------ pro charts
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** 7 x 24 activity heatmap (rows Mon..Sun, columns hours 0..23). */
export function Heatmap({ data, color = [67, 56, 202] }: { data: number[][]; color?: [number, number, number] }) {
  const max = Math.max(1, ...data.flat());
  const [tip, setTip] = useState<{ d: number; h: number } | null>(null);
  const rgb = color.join(',');
  return (
    <div className="relative">
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: '36px repeat(24, minmax(0, 1fr))' }}>
        <span />
        {Array.from({ length: 24 }, (_, h) => <span key={h} className="text-center text-[9.5px] font-semibold text-sap-muted">{h % 3 === 0 ? `${String(h).padStart(2, '0')}` : ''}</span>)}
        {DAYS.map((day, d) => (
          <div key={day} className="contents">
            <span className="self-center text-[10.5px] font-bold text-sap-muted">{day}</span>
            {Array.from({ length: 24 }, (_, h) => {
              const v = data[d]?.[h] || 0;
              const a = v ? 0.12 + (v / max) * 0.88 : 0;
              return (
                <span key={h} onMouseEnter={() => setTip({ d, h })} onMouseLeave={() => setTip(null)}
                  className={`aspect-square rounded-[4px] transition-transform hover:scale-125 ${v ? '' : 'bg-slate-100'}`}
                  style={v ? { background: `rgba(${rgb},${a.toFixed(2)})` } : undefined} aria-label={`${day} ${h}:00, ${v} events`} />
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between text-[11px] text-sap-muted">
        <span>{tip ? <b className="text-sap-ink">{DAYS[tip.d]} {String(tip.h).padStart(2, '0')}:00–{String(tip.h + 1).padStart(2, '0')}:00 · {data[tip.d]?.[tip.h] || 0} learning events</b> : 'Hover a cell for details · times in IST'}</span>
        <span className="flex items-center gap-1">Less {[0.12, 0.35, 0.6, 0.85, 1].map((a) => <span key={a} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: `rgba(${rgb},${a})` }} />)} More</span>
      </div>
    </div>
  );
}

/** Area + line chart for one or two daily series. */
export function AreaLine({ labels, series, height = 200 }: { labels: string[]; series: { label: string; values: number[]; color: string; area?: boolean }[]; height?: number }) {
  const W = 640;
  const H = height;
  const pad = { l: 30, r: 8, t: 10, b: 22 };
  const n = labels.length;
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const nice = Math.ceil(max / 4) * 4 || 4;
  const x = (i: number) => pad.l + (n <= 1 ? 0 : (i / (n - 1)) * (W - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - v / nice) * (H - pad.t - pad.b);
  const [hover, setHover] = useState<number | null>(null);
  const path = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-4 text-[11.5px] font-semibold text-sap-muted">
        {series.map((s) => <span key={s.label} className="flex items-center gap-1.5"><span className="h-2 w-4 rounded-full" style={{ background: s.color }} />{s.label}</span>)}
      </div>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={series.map((s) => s.label).join(' and ')}
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
            const px = ((e.clientX - r.left) / r.width) * W;
            const i = Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (n - 1));
            setHover(Math.max(0, Math.min(n - 1, i)));
          }}>
          <defs>
            {series.map((s, si) => (
              <linearGradient key={s.label} id={`al-g${si}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={s.color} stopOpacity="0.28" /><stop offset="100%" stopColor={s.color} stopOpacity="0" /></linearGradient>
            ))}
          </defs>
          {[0, 0.25, 0.5, 0.75, 1].map((g) => (
            <g key={g}>
              <line x1={pad.l} x2={W - pad.r} y1={y(nice * g)} y2={y(nice * g)} stroke="#E8EBF5" strokeDasharray={g ? '3 4' : undefined} />
              <text x={pad.l - 6} y={y(nice * g) + 3} textAnchor="end" fontSize="9.5" fill="#8A91A8">{Math.round(nice * g)}</text>
            </g>
          ))}
          {series.map((s, si) => (
            <g key={s.label}>
              {s.area !== false && n > 1 && <path d={`${path(s.values)} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={`url(#al-g${si})`} />}
              <path d={path(s.values)} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
            </g>
          ))}
          {labels.map((l, i) => (i % Math.ceil(n / 7) === 0 || i === n - 1) && <text key={l + i} x={x(i)} y={H - 5} textAnchor="middle" fontSize="9.5" fill="#8A91A8">{l}</text>)}
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="#312E81" strokeOpacity="0.25" />
              {series.map((s) => <circle key={s.label} cx={x(hover)} cy={y(s.values[hover] || 0)} r="4" fill="#fff" stroke={s.color} strokeWidth="2.2" />)}
            </g>
          )}
        </svg>
        {hover !== null && (
          <div className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg bg-navy px-2.5 py-1.5 text-[11px] text-white shadow-pop" style={{ left: `${(x(hover) / W) * 100}%` }}>
            <p className="font-bold">{labels[hover]}</p>
            {series.map((s) => <p key={s.label}><span className="mr-1 inline-block h-1.5 w-1.5 rounded-full" style={{ background: s.color }} />{s.label}: <b>{s.values[hover] || 0}</b></p>)}
          </div>
        )}
      </div>
    </div>
  );
}

/** Funnel: each stage as a centred bar narrowing with its share of the first stage. */
export function Funnel({ stages }: { stages: { label: string; value: number; color: string; hint?: string }[] }) {
  const top = Math.max(1, stages[0]?.value || 0);
  return (
    <div className="space-y-2">
      {stages.map((s, i) => {
        const w = Math.max(8, (s.value / top) * 100);
        const prev = i ? stages[i - 1].value : null;
        return (
          <div key={s.label}>
            <div className="flex items-center gap-3">
              <div className="relative h-10 flex-1">
                <div className="absolute inset-y-0 left-1/2 flex -translate-x-1/2 items-center justify-center rounded-xl text-[13px] font-extrabold text-white shadow-sm transition-all duration-700"
                  style={{ width: `${w}%`, background: `linear-gradient(90deg, ${s.color}, ${s.color}CC)` }} title={s.hint}>
                  <span className="tabular-nums">{s.value}</span>
                </div>
              </div>
              <div className="w-36 shrink-0">
                <p className="text-[12.5px] font-bold text-sap-ink">{s.label}</p>
                <p className="text-[11px] text-sap-muted">{Math.round((s.value / top) * 100)}% of assigned{prev !== null && prev > 0 ? ` · ${Math.round((s.value / prev) * 100)}% step` : ''}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Horizontal bars with value labels; optional per-row colour and a flag. */
export function HBar({ rows, max, unit = '', color = '#4F46E5' }: { rows: { label: string; value: number; color?: string; sub?: ReactNode; flag?: ReactNode }[]; max?: number; unit?: string; color?: string }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-2.5">
      {rows.map((r, i) => (
        <div key={`${r.label}${i}`} className="grid grid-cols-[minmax(110px,220px)_1fr_auto] items-center gap-3">
          <div className="min-w-0"><p className="truncate text-[12.5px] font-semibold text-sap-ink" title={r.label}>{r.label}</p>{r.sub && <div className="text-[10.5px] text-sap-muted">{r.sub}</div>}</div>
          <div className="h-3 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(r.value ? 2 : 0, (r.value / top) * 100)}%`, background: r.color || `linear-gradient(90deg, ${color}, ${color}B3)` }} />
          </div>
          <span className="flex min-w-[56px] items-center justify-end gap-1.5 text-[12px] font-bold tabular-nums text-sap-ink">{r.flag}{r.value}{unit}</span>
        </div>
      ))}
    </div>
  );
}

/** Tiny trend line for KPI cards. */
export function Sparkline({ values, color = '#4F46E5', width = 96, height = 28 }: { values: number[]; color?: string; width?: number; height?: number }) {
  if (values.length < 2) return null;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${((i / (values.length - 1)) * width).toFixed(1)},${(height - 2 - (v / max) * (height - 4)).toFixed(1)}`);
  return (
    <svg width={width} height={height} aria-hidden="true" className="overflow-visible">
      <polyline points={`0,${height} ${pts.join(' ')} ${width},${height}`} fill={color} fillOpacity="0.12" stroke="none" />
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
