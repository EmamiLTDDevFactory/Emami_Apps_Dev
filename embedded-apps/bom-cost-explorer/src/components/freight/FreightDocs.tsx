'use client';
/**
 * Freight analysis > MIGO / MIRO: pick a posting-date range and MIGO (goods receipt) or MIRO (invoice); the dashboard (documents, value, quantity,
 * mode of transport, material category, freight vendors, plants) and the document list follow that selection. Figures come from the postings
 * already loaded by the screen (lib/freight/docs.ts); nothing is asked of SAP again.
 */
import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Card, Empty, Field, Stat, cx, inputCls } from '../ui';
import type { FreightRow } from '@/lib/sap/fields';
import type { Component, DateRange } from '@/lib/freight/analysis';
import { docRows, summarise, type DocKind, type DocRow, type Group } from '@/lib/freight/docs';
import { categoryOf, type MatGroup, type MisCategory } from '@/lib/freight/mis';
import { fetchMatGroups } from '@/lib/freight/misReport';
import { fmtNum } from '@/lib/format';

const th = 'sticky top-0 whitespace-nowrap bg-sunken px-2 py-1.5 text-left text-[10px] font-bold uppercase tracking-wide text-muted';
const thN = `${th} text-right`;
const td = 'whitespace-nowrap px-2 py-1';
const tdN = `${td} num text-right`;
const SHOW = 500;
const lakh = (v: number) => fmtNum(v / 100000, 2);

function Breakdown({ title, rows, total }: { title: string; rows: Group[]; total: number }) {
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.value)));
  return (
    <Card title={<span className="text-sm">{title}</span>} bodyClass="p-0">
      <div className="max-h-72 overflow-auto">
        <table className="w-full text-xs leading-tight">
          <thead><tr><th className={th}>{title.split(' ')[0]}</th><th className={thN}>Docs</th><th className={thN}>Value (INR lakh)</th><th className={thN}>Share</th><th className={th} /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-t border-line/60">
                <td className={cx(td, 'max-w-[16rem] truncate')} title={r.label}>{r.label}</td><td className={tdN}>{r.docs}</td><td className={tdN}>{lakh(r.value)}</td>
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

export default function FreightDocs({ rows, components, plant, loaded }: { rows: FreightRow[]; components: Component[]; plant: string; loaded: DateRange }) {
  // default: the last 31 days with a posting in the loaded data (or the loaded range's end)
  const lastPosting = useMemo(() => rows.reduce((m, r) => { const d = String(r.Cpudt ?? '').slice(0, 10); return d > m ? d : m; }, ''), [rows]);
  const [kind, setKind] = useState<DocKind>('MIGO');
  const [from, setFrom] = useState(''), [to, setTo] = useState('');
  useEffect(() => {
    if (from || to || !lastPosting) return;
    const e = new Date(`${lastPosting}T00:00:00Z`); e.setUTCDate(e.getUTCDate() - 30);
    setFrom(e.toISOString().slice(0, 10)); setTo(lastPosting);
  }, [lastPosting, from, to]);

  const list = useMemo(() => (from && to ? docRows(rows, components, plant, kind, from, to) : []), [rows, components, plant, kind, from, to]);

  // material groups for the category split (same source and mapping as the MIS tab)
  const [groups, setGroups] = useState<Map<string, MatGroup>>(new Map());
  const materials = useMemo(() => Array.from(new Set(list.map((r) => r.material))).sort(), [list]);
  useEffect(() => {
    if (!materials.length) return;
    const ac = new AbortController();
    fetchMatGroups(materials, ac.signal).then((g) => { if (!ac.signal.aborted) setGroups(g); }).catch(() => undefined);
    return () => ac.abort();
  }, [materials]);
  const overrides = useMemo<Record<string, MisCategory>>(() => { try { return JSON.parse(localStorage.getItem('freight-mis:category-map') ?? '{}'); } catch { return {}; } }, []);
  const sum = useMemo(() => summarise(list, (m) => categoryOf(groups.get(m)?.matkl ?? '', overrides)), [list, groups, overrides]);

  const outside = from && to && (to < loaded.from || from > loaded.to);
  const csv = () => {
    const cols: [string, (r: DocRow) => string | number][] = [
      ['Plant', (r) => r.plant], ['Component', (r) => r.material], ['Description', (r) => r.text], ['Purchase order', (r) => r.po], ['Line', (r) => r.line],
      [kind === 'MIGO' ? 'MIGO document' : 'MIRO document', (r) => r.document], ['Year', (r) => r.fiscalYear], ['Posting date', (r) => r.postingDate], ['Dr/Cr', (r) => r.drCr],
      ['Quantity', (r) => r.qty], ['Unit', (r) => r.uom], ['Value (INR)', (r) => r.value], ['Freight vendor', (r) => `${r.vendor} ${r.vendorName}`.trim()],
      ['Mode of transport', (r) => r.mode], ['Mode text', (r) => r.modeText], ['Reference', (r) => r.reference], [kind === 'MIGO' ? 'MIRO document(s)' : 'MIGO document(s)', (r) => r.linked.join(' ')],
    ];
    const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const body = [cols.map((c) => q(c[0])).join(','), ...list.map((r) => cols.map((c) => q(c[1](r))).join(','))].join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([`﻿${body}`], { type: 'text/csv;charset=utf-8' })); a.download = `freight-${kind.toLowerCase()}-${from}-${to}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  const shown = list.slice(0, SHOW);

  return (
    <div className="space-y-3">
      <Card title={<span className="text-sm">Selection</span>}>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Document">{(id) => <select id={id} className={cx(inputCls, 'w-36')} value={kind} onChange={(e) => setKind(e.target.value as DocKind)}><option value="MIGO">MIGO (goods receipt)</option><option value="MIRO">MIRO (invoice)</option></select>}</Field>
          <Field label="Posting date from">{(id) => <input id={id} type="date" className={cx(inputCls, 'w-40')} value={from} onChange={(e) => setFrom(e.target.value)} />}</Field>
          <Field label="Posting date to">{(id) => <input id={id} type="date" className={cx(inputCls, 'w-40')} value={to} onChange={(e) => setTo(e.target.value)} />}</Field>
          <button className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold hover:bg-sunken disabled:opacity-50" onClick={csv} disabled={!list.length}><Download size={14} />CSV</button>
        </div>
        <p className="mt-2 text-xs text-muted">Shows the {kind === 'MIGO' ? 'goods receipts (MIGO)' : 'invoices (MIRO)'} posted in this period for the PO lines loaded above (PO dates {loaded.from} to {loaded.to}). A posting on a PO outside that range is not in the data; widen the PO date range and run again to include it.{plant ? ` Plant ${plant} only.` : ''}</p>
        {outside && <p className="mt-1 text-xs text-warn">The posting dates chosen lie outside the loaded PO date range, so few or no documents can match.</p>}
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label={kind === 'MIGO' ? 'MIGO documents' : 'MIRO documents'} value={fmtNum(sum.documents, 0)} sub={`${list.length} line posting(s)`} />
        <Stat label="Value (INR lakh)" value={lakh(sum.value)} sub={`INR ${fmtNum(sum.value, 0)}`} />
        <Stat label="Quantity" value={fmtNum(sum.qty, 0)} sub="base units, net of reversals" />
        <Stat label="Freight vendors" value={fmtNum(sum.vendors, 0)} sub="from the MIRO of each PO line" />
        <Stat label="Plants" value={fmtNum(sum.plants, 0)} />
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Breakdown title="Mode of transport (MIRO)" rows={sum.byMode} total={sum.value} />
        <Breakdown title="Category (material group)" rows={sum.byCategory} total={sum.value} />
        <Breakdown title="Freight vendor (top 15)" rows={sum.byVendor.slice(0, 15)} total={sum.value} />
        <Breakdown title="Plant wise" rows={sum.byPlant} total={sum.value} />
      </div>

      <Card title={<span className="text-sm">{kind === 'MIGO' ? 'MIGO documents' : 'MIRO documents'} ({list.length})</span>} bodyClass="p-0">
        {!list.length ? <Empty title="No documents posted in this period">Change the posting dates or the document type.</Empty> : (
          <div className="max-h-[34rem] overflow-auto">
            <table className="w-full text-xs leading-tight">
              <thead>
                <tr>
                  <th className={th}>Plant</th><th className={th}>Component</th><th className={th}>Purchase order</th><th className={th}>Line</th>
                  <th className={th}>{kind === 'MIGO' ? 'MIGO document' : 'MIRO document'}</th><th className={th}>Posting date</th><th className={th}>Dr / Cr</th>
                  <th className={thN}>Quantity</th><th className={thN}>Value (INR)</th><th className={th}>Freight vendor</th><th className={th}>Mode of transport</th>
                  <th className={th}>Reference</th><th className={th}>{kind === 'MIGO' ? 'MIRO document(s)' : 'MIGO document(s)'}</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.key} className="border-t border-line/60">
                    <td className={cx(td, 'font-mono')}>{r.plant}</td>
                    <td className={cx(td, 'max-w-[18rem] truncate')} title={`${r.material} ${r.text}`}><span className="font-mono font-semibold text-accent">{r.material}</span> <span className="text-muted">{r.text}</span></td>
                    <td className={cx(td, 'font-mono font-semibold')}>{r.po || '—'}</td><td className={cx(td, 'font-mono')}>{r.line || '—'}</td>
                    <td className={cx(td, 'font-mono font-semibold')}>{r.document || '—'} <span className="text-muted">{r.fiscalYear}</span></td>
                    <td className={td}>{r.postingDate}</td><td className={td}>{r.drCr || '—'}</td>
                    <td className={tdN}>{fmtNum(r.qty, 3)} <span className="text-muted">{r.uom}</span></td><td className={tdN}>{fmtNum(r.value, 2)}</td>
                    <td className={cx(td, 'max-w-[14rem] truncate')} title={`${r.vendor} ${r.vendorName}`.trim()}>{r.vendor || r.vendorName ? <><span className="font-mono font-semibold">{r.vendor}</span> {r.vendorName}</> : '—'}</td>
                    <td className={td} title={r.modeText}>{r.mode ? <><span className="font-mono font-semibold">{r.mode}</span> <span className="text-muted">{r.modeText}</span></> : '—'}</td>
                    <td className={td}>{r.reference || '—'}</td>
                    <td className={cx(td, 'font-mono')}>{r.linked.length ? `${r.linked[0]}${r.linked.length > 1 ? ` +${r.linked.length - 1}` : ''}` : '—'}</td>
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
