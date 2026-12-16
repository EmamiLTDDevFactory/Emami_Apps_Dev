'use client';
/**
 * Freight analysis > MIGO / MIRO: pick MIGO or MIRO and a posting-date range. Every PO line item whose chosen document was posted in that range is one
 * line with its MIGO and its MIRO side by side (paired by quantity, see lib/freight/docs.ts). The dashboard follows the selection; a click on a row of
 * a dashboard table narrows the list to it (drill down), and a click on a line opens the PO line with every posting.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Button, Card, Empty, Field, Stat, cx, inputCls } from '../ui';
import type { FreightRow } from '@/lib/sap/fields';
import type { Component, DateRange } from '@/lib/freight/analysis';
import { docPairs, summarise, type DocKind, type DocPair, type Group } from '@/lib/freight/docs';
import { categoryOf, type MatGroup, type MisCategory } from '@/lib/freight/mis';
import { fetchMatGroups } from '@/lib/freight/misReport';
import type { PoLineKey } from '@/lib/freight/poBreakup';
import { fmtNum } from '@/lib/format';
import { MIGO_COLS, fetchMigoMany, migoKey, type MigoDoc, type MigoRow } from '@/lib/freight/migo';

const LR_NO = MIGO_COLS.find((c) => c.key === 'lr')!, LR_DT = MIGO_COLS.find((c) => c.key === 'lrdt')!;

const th = 'sticky top-0 whitespace-nowrap bg-sunken px-2 py-1.5 text-left text-[10px] font-bold uppercase tracking-wide text-muted';
const thN = `${th} text-right`;
const td = 'whitespace-nowrap px-2 py-1';
const tdN = `${td} num text-right`;
const SHOW = 500;
const lakh = (v: number) => fmtNum(v / 100000, 2);
type Dim = 'mode' | 'category' | 'vendor' | 'plant';
const DIM_LABEL: Record<Dim, string> = { mode: 'Mode', category: 'Category', vendor: 'Vendor', plant: 'Plant' };

function Breakdown({ title, dim, rows, total, picked, onPick }: { title: string; dim: Dim; rows: Group[]; total: number; picked?: string; onPick: (d: Dim, key: string) => void }) {
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.value)));
  return (
    <Card title={<span className="text-sm">{title}</span>} bodyClass="p-0">
      <div className="max-h-72 overflow-auto">
        <table className="w-full text-xs leading-tight">
          <thead><tr><th className={th}>{DIM_LABEL[dim]}</th><th className={thN}>Docs</th><th className={thN}>Value (INR lakh)</th><th className={thN}>Share</th><th className={th} /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className={cx('cursor-pointer border-t border-line/60 hover:bg-sunken/60', picked === r.key && 'bg-accent/10')} onClick={() => onPick(dim, r.key)} title="Show only these lines">
                <td className={cx(td, 'max-w-[16rem] truncate')}>{r.label}</td><td className={tdN}>{r.docs}</td><td className={tdN}>{lakh(r.value)}</td>
                <td className={tdN}>{total ? `${fmtNum((r.value / total) * 100, 1)} %` : '—'}</td>
                <td className="w-28 px-2"><div className="h-2 rounded bg-accent/70" style={{ width: `${Math.max(2, (Math.abs(r.value) / max) * 100)}%` }} /></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="px-2 py-3 text-center text-muted">Nothing in this selection</td></tr>}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

const docCell = (s?: { document: string; fiscalYear: string }) => (s ? <><span className="font-mono font-semibold">{s.document}</span> <span className="text-muted">{s.fiscalYear}</span></> : '—');

export default function FreightDocs({ rows, components, plant, loaded, onOpenLine }: { rows: FreightRow[]; components: Component[]; plant: string; loaded: DateRange; onOpenLine?: (k: PoLineKey) => void }) {
  const lastPosting = useMemo(() => rows.reduce((m, r) => { const d = String(r.Cpudt ?? '').slice(0, 10); return d > m ? d : m; }, ''), [rows]);
  const [kind, setKind] = useState<DocKind>('MIGO');
  const [from, setFrom] = useState(''), [to, setTo] = useState('');
  const [pick, setPick] = useState<Partial<Record<Dim, string>>>({});
  useEffect(() => {
    if (from || to || !lastPosting) return;
    const e = new Date(`${lastPosting}T00:00:00Z`); e.setUTCDate(e.getUTCDate() - 30);
    setFrom(e.toISOString().slice(0, 10)); setTo(lastPosting);
  }, [lastPosting, from, to]);

  const all = useMemo(() => (from && to ? docPairs(rows, components, plant, kind, from, to) : []), [rows, components, plant, kind, from, to]);

  const [groups, setGroups] = useState<Map<string, MatGroup>>(new Map());
  const materials = useMemo(() => Array.from(new Set(all.map((r) => r.material))).sort(), [all]);
  useEffect(() => {
    if (!materials.length) return;
    const ac = new AbortController();
    fetchMatGroups(materials, ac.signal).then((g) => { if (!ac.signal.aborted) setGroups(g); }).catch(() => undefined);
    return () => ac.abort();
  }, [materials]);
  const overrides = useMemo<Record<string, MisCategory>>(() => { try { return JSON.parse(localStorage.getItem('freight-mis:category-map') ?? '{}'); } catch { return {}; } }, []);
  const catOf = (m: string) => categoryOf(groups.get(m)?.matkl ?? '', overrides);

  // drill down: the dashboard tables narrow the list; the dashboard itself keeps showing the whole selection so another group can be picked
  const list = useMemo(() => all.filter((p) => (pick.mode === undefined || p.mode === pick.mode) && (pick.vendor === undefined || p.vendor === pick.vendor) && (pick.plant === undefined || p.plant === pick.plant) && (pick.category === undefined || catOf(p.material) === pick.category)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [all, pick, groups, overrides]);
  const sum = useMemo(() => summarise(all, kind, catOf), [all, kind, groups, overrides]); // eslint-disable-line react-hooks/exhaustive-deps
  const shownSum = useMemo(() => summarise(list, kind, catOf), [list, kind, groups, overrides]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = (d: Dim, key: string) => setPick((p) => { const n = { ...p }; if (n[d] === key) delete n[d]; else n[d] = key; return n; });
  const picked = Object.entries(pick) as [Dim, string][];

  const outside = from && to && (to < loaded.from || from > loaded.to);
  const csv = async () => {
    setBusy(true);
    try { await loadLr(docsOf(list)); } catch { /* the CSV still downloads, LR columns stay empty for lines SAP did not answer */ }
    setBusy(false);
    const cols: [string, (r: DocPair) => string | number][] = [
      ['Plant', (r) => r.plant], ['Component', (r) => r.material], ['Description', (r) => r.text], ['Purchase order', (r) => r.po], ['PO line', (r) => r.line], ['Unit', (r) => r.uom],
      ['MIGO document', (r) => r.migo?.document ?? ''], ['MIGO year', (r) => r.migo?.fiscalYear ?? ''], ['MIGO posting date', (r) => r.migo?.date ?? ''], ['MIGO quantity', (r) => r.migo?.qty ?? ''], ['MIGO value (INR)', (r) => r.migo?.value ?? ''],
      ['MIRO document', (r) => r.miro?.document ?? ''], ['MIRO year', (r) => r.miro?.fiscalYear ?? ''], ['MIRO posting date', (r) => r.miro?.date ?? ''], ['MIRO quantity', (r) => r.miro?.qty ?? ''], ['MIRO value (INR)', (r) => r.miro?.value ?? ''],
      ['Freight vendor', (r) => `${r.vendor} ${r.vendorName}`.trim()], ['Mode of transport', (r) => r.mode], ['Mode text', (r) => r.modeText], ['Reference', (r) => r.miro?.reference ?? ''],
      ['LR no.', (r) => { const m = r.migo ? migoRef.current.get(migoKey(r.migo.document, r.migo.fiscalYear)) : undefined; return m ? LR_NO.text(m) : ''; }], ['LR date', (r) => { const m = r.migo ? migoRef.current.get(migoKey(r.migo.document, r.migo.fiscalYear)) : undefined; return m ? LR_DT.text(m) : ''; }],
    ];
    const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const body = [cols.map((c) => q(c[0])).join(','), ...list.map((r) => cols.map((c) => q(c[1](r))).join(','))].join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([`﻿${body}`], { type: 'text/csv;charset=utf-8' })); a.download = `freight-migo-miro-${kind.toLowerCase()}-${from}-${to}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  const shown = list.slice(0, SHOW);

  // LR no. and LR date come from the MIGO details (MigoDtlSet) of the goods receipt of each line: read for the lines on screen, progressively
  const [migo, setMigo] = useState<Map<string, MigoRow>>(new Map());
  const asked = useRef<Set<string>>(new Set());
  const migoRef = useRef<Map<string, MigoRow>>(new Map()); // same data as `migo`, readable right after an await (the CSV)
  const docsOf = (l: DocPair[]): MigoDoc[] => l.flatMap((r) => (r.migo ? [{ doc: r.migo.document, year: r.migo.fiscalYear }] : []));
  const loadLr = async (docs: MigoDoc[], signal?: AbortSignal) => {
    const missing = docs.filter((d) => !asked.current.has(migoKey(d.doc, d.year)));
    if (!missing.length) return;
    await fetchMigoMany(missing, { signal, onPart: (part, a) => {
      if (signal?.aborted) return;
      for (const d of a) asked.current.add(migoKey(d.doc, d.year));
      for (const [k, v] of part) migoRef.current.set(k, v);
      if (part.size) setMigo((m) => { const n = new Map(m); for (const [k, v] of part) n.set(k, v); return n; });
    } });
  };
  useEffect(() => {
    const ac = new AbortController();
    loadLr(docsOf(shown), ac.signal).catch(() => undefined);
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list]);
  const lrOf = (r: DocPair) => { const m = r.migo ? migo.get(migoKey(r.migo.document, r.migo.fiscalYear)) : undefined; return { no: m ? LR_NO.text(m) : '', dt: m ? LR_DT.text(m) : '' }; };
  const [busy, setBusy] = useState(false);

  return (
    <div className="space-y-3">
      <Card title={<span className="text-sm">Selection</span>}>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Posting date of">{(id) => <select id={id} className={cx(inputCls, 'w-36')} value={kind} onChange={(e) => setKind(e.target.value as DocKind)}><option value="MIGO">MIGO (goods receipt)</option><option value="MIRO">MIRO (invoice)</option></select>}</Field>
          <Field label="From">{(id) => <input id={id} type="date" className={cx(inputCls, 'w-40')} value={from} onChange={(e) => setFrom(e.target.value)} />}</Field>
          <Field label="To">{(id) => <input id={id} type="date" className={cx(inputCls, 'w-40')} value={to} onChange={(e) => setTo(e.target.value)} />}</Field>
          <Button size="sm" onClick={() => void csv()} disabled={!list.length || busy}><Download size={14} /> {busy ? 'Reading LR…' : 'CSV'}</Button>
        </div>
        <p className="mt-2 text-xs text-muted">Lists the PO line items whose {kind === 'MIGO' ? 'goods receipt (MIGO)' : 'invoice (MIRO)'} was posted in this period, with the MIGO and the MIRO of the line side by side (paired by quantity). PO dates loaded: {loaded.from} to {loaded.to}; a PO outside that range is not in the data.{plant ? ` Plant ${plant} only.` : ''}</p>
        {outside && <p className="mt-1 text-xs text-warn">The posting dates chosen lie outside the loaded PO date range, so few or no lines can match.</p>}
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label={kind === 'MIGO' ? 'MIGO documents' : 'MIRO documents'} value={fmtNum(sum.documents, 0)} sub={`${all.length} PO line item(s)`} />
        <Stat label="Value (INR lakh)" value={lakh(sum.value)} sub={`INR ${fmtNum(sum.value, 0)}`} />
        <Stat label="Quantity" value={fmtNum(sum.qty, 0)} sub="base units, net of reversals" />
        <Stat label="Freight vendors" value={fmtNum(sum.vendors, 0)} sub="from the MIRO of each PO line" />
        <Stat label="Plants" value={fmtNum(sum.plants, 0)} />
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Breakdown title="Mode of transport (MIRO)" dim="mode" rows={sum.byMode} total={sum.value} picked={pick.mode} onPick={toggle} />
        <Breakdown title="Category (material group)" dim="category" rows={sum.byCategory} total={sum.value} picked={pick.category} onPick={toggle} />
        <Breakdown title="Freight vendor (top 15)" dim="vendor" rows={sum.byVendor.slice(0, 15)} total={sum.value} picked={pick.vendor} onPick={toggle} />
        <Breakdown title="Plant wise" dim="plant" rows={sum.byPlant} total={sum.value} picked={pick.plant} onPick={toggle} />
      </div>

      <Card title={<span className="text-sm">PO line items ({list.length}) - MIGO and MIRO on one line</span>} bodyClass="p-0">
        {picked.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2 text-xs">
            <span className="text-muted">Showing only</span>
            {picked.map(([d, k]) => <button key={d} type="button" className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 font-semibold text-accent" onClick={() => toggle(d, k)}>{DIM_LABEL[d]}: {d === 'mode' ? (k || 'not given') : k || 'not found'} <X size={12} /></button>)}
            <span className="ml-auto text-muted">{fmtNum(shownSum.value / 100000, 2)} lakh · {shownSum.documents} document(s)</span>
          </div>
        )}
        {!list.length ? <Empty title="No PO line items in this selection">Change the posting dates, the document type or the narrowing above.</Empty> : (
          <div className="max-h-[36rem] overflow-auto">
            <table className="w-full text-xs leading-tight">
              <thead>
                <tr>
                  <th className={th} rowSpan={2}>Plant</th><th className={th} rowSpan={2}>Component</th><th className={th} rowSpan={2}>PO</th><th className={th} rowSpan={2}>Line</th>
                  <th className={cx(th, 'border-l border-line text-center')} colSpan={6}>MIGO (goods receipt)</th>
                  <th className={cx(th, 'border-l border-line text-center')} colSpan={4}>MIRO (invoice)</th>
                  <th className={cx(th, 'border-l border-line')} rowSpan={2}>Freight vendor</th><th className={th} rowSpan={2}>Mode</th>
                </tr>
                <tr>
                  <th className={cx(th, 'top-[26px] border-l border-line')}>Document</th><th className={cx(th, 'top-[26px]')}>Posted</th><th className={cx(thN, 'top-[26px]')}>Qty</th><th className={cx(thN, 'top-[26px]')}>Value</th><th className={cx(th, 'top-[26px]')}>LR no.</th><th className={cx(th, 'top-[26px]')}>LR date</th>
                  <th className={cx(th, 'top-[26px] border-l border-line')}>Document</th><th className={cx(th, 'top-[26px]')}>Posted</th><th className={cx(thN, 'top-[26px]')}>Qty</th><th className={cx(thN, 'top-[26px]')}>Value</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.key} className={cx('border-t border-line/60', onOpenLine && 'cursor-pointer hover:bg-sunken/60')} title={onOpenLine ? 'Open the PO line with every posting' : undefined}
                    onClick={() => onOpenLine?.({ plant: r.plant, material: r.material, po: r.po, line: r.line, cond: r.cond })}>
                    <td className={cx(td, 'font-mono')}>{r.plant}</td>
                    <td className={cx(td, 'max-w-[16rem] truncate')} title={`${r.material} ${r.text}`}><span className="font-mono font-semibold text-accent">{r.material}</span> <span className="text-muted">{r.text}</span></td>
                    <td className={cx(td, 'font-mono font-semibold')}>{r.po || '—'}</td><td className={cx(td, 'font-mono')}>{r.line || '—'}</td>
                    <td className={cx(td, 'border-l border-line/60')}>{docCell(r.migo)}</td><td className={td}>{r.migo?.date || '—'}</td><td className={tdN}>{r.migo ? fmtNum(r.migo.qty, 3) : '—'}</td><td className={tdN}>{r.migo ? fmtNum(r.migo.value, 2) : '—'}</td><td className={td}>{lrOf(r).no || '—'}</td><td className={td}>{lrOf(r).dt || '—'}</td>
                    <td className={cx(td, 'border-l border-line/60')}>{docCell(r.miro)}</td><td className={td}>{r.miro?.date || '—'}</td><td className={tdN}>{r.miro ? fmtNum(r.miro.qty, 3) : '—'}</td><td className={tdN}>{r.miro ? fmtNum(r.miro.value, 2) : '—'}</td>
                    <td className={cx(td, 'max-w-[14rem] truncate border-l border-line/60')} title={`${r.vendor} ${r.vendorName}`.trim()}>{r.vendor || r.vendorName ? <><span className="font-mono font-semibold">{r.vendor}</span> {r.vendorName}</> : '—'}</td>
                    <td className={td} title={r.modeText}>{r.mode ? <><span className="font-mono font-semibold">{r.mode}</span> <span className="text-muted">{r.modeText}</span></> : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {list.length > SHOW && <p className="px-3 py-2 text-xs text-muted">Showing the first {SHOW} of {list.length}; the CSV has all of them.</p>}
          </div>
        )}
      </Card>
    </div>
  );
}
