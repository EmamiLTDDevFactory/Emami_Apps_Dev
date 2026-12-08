'use client';
/**
 * PO-line breakup drawer of the Freight analysis: every posting of one PO line (lib/freight/poBreakup.ts) with the actual / standard
 * subtotals and the variance. Loaded with next/dynamic only when NEXT_PUBLIC_FREIGHT_ALL_ITEMS is on. Works on the rows already
 * loaded, so opening it adds no SAP request.
 */
import { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, Truck } from 'lucide-react';
import { Button, Drawer, Pill, Stat, cx } from '../ui';
import type { FreightRow } from '@/lib/sap/fields';
import { exportTable } from '@/lib/client/export';
import { fmtNum, fmtPct, fmtSigned } from '@/lib/format';
import { breakupSheet, poLineBreakup, type PoLineKey } from '@/lib/freight/poBreakup';
import { fetchMigo, migoDocs, migoKey, usedMigoCols, type MigoRow } from '@/lib/freight/migo';
import { pairByQty, qtyKeyOf } from '@/lib/freight/docs';
import { modeText } from '@/lib/freight/mis';

const th = 'px-3 py-2 text-left text-2xs font-semibold tracking-wide text-muted';
const thN = `${th} text-right`;
const td = 'px-3 py-2 align-top';
const tdN = `${td} num whitespace-nowrap text-right`;
const inr = (v: Parameters<typeof fmtNum>[0]) => fmtNum(v, 4, 'INR');

export default function PoBreakupDrawer({ rows, target, text, onClose }: { rows: FreightRow[]; target: PoLineKey | null; text: string; onClose: () => void }) {
  const b = useMemo(() => (target ? poLineBreakup(rows, target) : null), [rows, target]);
  // MIGO details (MigoDtlSet) of the goods-receipt material documents of the line, read when the drawer opens
  const grDocs = useMemo(() => migoDocs((b?.items ?? []).filter((i) => i.isGr).map((i) => ({ doc: i.document, year: i.fiscalYear }))), [b]);
  const grSig = grDocs.map((d) => migoKey(d.doc, d.year)).join(',');
  const [migo, setMigo] = useState<{ sig: string; map: Map<string, MigoRow> | null; error: string; loading: boolean }>({ sig: '', map: null, error: '', loading: false });
  useEffect(() => {
    if (!grDocs.length) { setMigo({ sig: grSig, map: null, error: '', loading: false }); return; }
    const ac = new AbortController();
    setMigo({ sig: grSig, map: null, error: '', loading: true });
    fetchMigo(grDocs, ac.signal)
      .then((map) => { if (!ac.signal.aborted) setMigo({ sig: grSig, map, error: '', loading: false }); })
      .catch((e: unknown) => { if (!ac.signal.aborted) setMigo({ sig: grSig, map: null, error: e instanceof Error ? e.message : String(e), loading: false }); });
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grSig]);
  const migoMap = migo.sig === grSig ? migo.map : null;
  const migoRows = useMemo(() => grDocs.map((d) => ({ d, r: migoMap?.get(migoKey(d.doc, d.year)) })), [grDocs, migoMap]);
  const migoCols = useMemo(() => usedMigoCols(migoRows.flatMap((x) => (x.r ? [x.r] : []))), [migoRows]);
  const doExport = (fmt: 'xlsx' | 'csv') => {
    if (!b || !target) return;
    const sheet = breakupSheet(b, migoMap);
    void exportTable({
      fmt, name: `Freight PO line ${target.po} ${target.line}`, cols: sheet.cols, count: sheet.count,
      extraParams: [['Report', 'Every posting of one PO line, INR'], ['Plant', target.plant], ['Component', target.material], ['Purchase order', target.po], ['PO line', target.line], ['Postings', String(b.items.length)]],
    });
  };
  // MIGO and MIRO of the line on one row (paired by quantity; SAP has no link between a receipt and its invoice)
  const pairs = useMemo(() => {
    if (!b) return [];
    const m = (i: (typeof b.items)[number]) => ({ i, date: i.postingDate, qtyKey: qtyKeyOf(i.qty) });
    return pairByQty(b.items.filter((i) => i.side === 'standard').map(m), b.items.filter((i) => i.side === 'actual').map(m));
  }, [b]);
  const vtone = b?.variance?.gt('0.000001') ? 'bad' : b?.variance?.lt('-0.000001') ? 'good' : undefined;
  return (
    <Drawer open={!!target} onClose={onClose} width={1100} trapFocus title={target ? <div><div className="text-base font-semibold">PO {target.po} · line {target.line}</div><div className="text-xs text-muted"><span className="font-mono font-semibold text-accent">{target.material}</span> {text} · plant {target.plant}{target.cond ? ` · ${target.cond}` : ''}</div></div> : 'PO line breakup'}>
      {b && (
        <div className="flex flex-col gap-3 text-sm">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <Stat label="Actual / unit" value={b.actual.rate ? inr(b.actual.rate) : '—'} sub={`${b.actual.count} posting(s)`} />
            <Stat label="Standard / unit" value={b.standard.rate ? inr(b.standard.rate) : '—'} sub={`${b.standard.count} posting(s)`} />
            <Stat label="Variance INR / unit" value={b.variance ? fmtSigned(b.variance, 4) : '—'} tone={vtone} />
            <Stat label="Variance %" value={b.variancePct ? fmtPct(b.variancePct) : '—'} tone={vtone} />
            <Stat label="Postings" value={b.items.length} sub={b.unit || undefined} />
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => doExport('xlsx')} disabled={!b.items.length}><FileSpreadsheet size={14} /> Excel</Button>
            <Button size="sm" variant="ghost" onClick={() => doExport('csv')} disabled={!b.items.length}>CSV</Button>
            <span className="ml-auto text-xs text-faint">All postings of the line, whatever the Basis and Latest only choices. Standard Dr and Actual Cr are minus (quantity and value).</span>
          </div>
          <section className="overflow-x-auto rounded-2xl border border-line bg-panel shadow-card" aria-label="MIGO and MIRO of the PO line on one row">
            <div className="border-b border-line px-3 py-2 text-sm font-semibold">MIGO and MIRO of this PO line <span className="text-xs font-normal text-muted">· one row per receipt with its invoice (paired by quantity)</span></div>
            <table className="w-full text-sm">
              <thead className="bg-sunken/60">
                <tr><th className={cx(th, 'border-l border-line text-center')} colSpan={4}>MIGO (goods receipt)</th><th className={cx(th, 'border-l border-line text-center')} colSpan={4}>MIRO (invoice)</th><th className={cx(th, 'border-l border-line')} colSpan={2}>Freight</th></tr>
                <tr><th className={cx(th, 'border-l border-line')}>Document</th><th className={th}>Posted</th><th className={thN}>Quantity</th><th className={thN}>Amount INR</th>
                  <th className={cx(th, 'border-l border-line')}>Document</th><th className={th}>Posted</th><th className={thN}>Quantity</th><th className={thN}>Amount INR</th><th className={cx(th, 'border-l border-line')}>Vendor</th><th className={th}>Mode</th></tr>
              </thead>
              <tbody>
                {pairs.map((p, n) => {
                  const g = p.gr?.i, v = p.inv?.i;
                  return (
                    <tr key={n} className="border-t border-line/60">
                      <td className={cx(td, 'border-l border-line/60 font-mono')}>{g ? <>{g.document}<span className="text-2xs text-muted"> {g.fiscalYear}</span></> : '—'}</td><td className={cx(td, 'whitespace-nowrap')}>{g?.postingDate || '—'}</td>
                      <td className={tdN}>{g ? fmtNum(g.qty, 3) : '—'}</td><td className={tdN}>{g ? fmtNum(g.amount, 2, 'INR') : '—'}</td>
                      <td className={cx(td, 'border-l border-line/60 font-mono')}>{v ? <>{v.document}<span className="text-2xs text-muted"> {v.fiscalYear}</span></> : '—'}</td><td className={cx(td, 'whitespace-nowrap')}>{v?.postingDate || '—'}</td>
                      <td className={tdN}>{v ? fmtNum(v.qty, 3) : '—'}</td><td className={tdN}>{v ? fmtNum(v.amount, 2, 'INR') : '—'}</td>
                      <td className={cx(td, 'border-l border-line/60')}>{v && (v.vendor || v.vendorName) ? <><span className="font-mono font-semibold">{v.vendor}</span> <span className="text-muted">{v.vendorName}</span></> : '—'}</td>
                      <td className={td}>{v?.transporter ? <><span className="font-mono font-semibold">{v.transporter.toUpperCase()}</span> <span className="text-muted">{modeText(v.transporter.toUpperCase())}</span></> : '—'}</td>
                    </tr>
                  );
                })}
                {!pairs.length && <tr><td colSpan={10} className="px-3 py-4 text-center text-muted">No postings were returned for this PO line.</td></tr>}
              </tbody>
            </table>
          </section>
          <div className="overflow-x-auto rounded-2xl border border-line bg-panel shadow-card">
            <table className="w-full text-sm">
              <caption className="sr-only">Every posting of the purchase order line, with actual and standard subtotals</caption>
              <thead className="bg-sunken/60">
                <tr><th className={th}>Side</th><th className={th}>Posting type</th><th className={th}>Posting date</th><th className={th}>Document</th><th className={th}>Dr / Cr</th><th className={thN}>Quantity</th><th className={thN}>Amount INR</th><th className={thN}>Freight / unit INR</th><th className={th}>Max date</th><th className={th}>Vendor</th></tr>
              </thead>
              <tbody>
                {b.items.map((i) => (
                  <tr key={i.key} className={cx('border-t border-line/60 border-l-4', i.side === 'actual' ? 'border-l-accent' : 'border-l-warn')}>
                    <td className={cx(td, 'font-semibold')}>{i.side === 'actual' ? 'Actual' : 'Standard'}</td>
                    <td className={td}>{i.typeText}</td>
                    <td className={cx(td, 'whitespace-nowrap')}>{i.postingDate || '—'}</td>
                    <td className={cx(td, 'font-mono')}>{i.document || '—'}{i.fiscalYear ? <span className="text-2xs text-muted"> {i.fiscalYear}/{i.item}</span> : null}</td>
                    <td className={td}>{i.drCr || '—'}</td>
                    <td className={tdN}>{fmtNum(i.qty, 3)}</td>
                    <td className={tdN}>{fmtNum(i.amount, 2, 'INR')}</td>
                    <td className={tdN}>{i.rate ? inr(i.rate) : '—'}</td>
                    <td className={td}>{i.isMaxDate ? <Pill tone="accent">Max date</Pill> : ''}</td>
                    <td className={td}>{i.vendor || i.vendorName ? <><span className="font-mono font-semibold">{i.vendor}</span> <span className="text-muted">{i.vendorName}</span></> : '—'}</td>
                  </tr>
                ))}
                {!b.items.length && <tr><td colSpan={10} className="px-3 py-6 text-center text-muted">No postings were returned for this PO line.</td></tr>}
              </tbody>
              {b.items.length > 0 && (
                <tfoot className="bg-sunken/60 font-semibold">
                  <tr className="border-t-2 border-line"><td className={td} colSpan={5}>Actual total</td><td className={tdN}>{fmtNum(b.actual.qty, 3)}</td><td className={tdN}>{fmtNum(b.actual.amount, 2, 'INR')}</td><td className={tdN}>{b.actual.rate ? inr(b.actual.rate) : '—'}</td><td colSpan={2} /></tr>
                  <tr className="border-t border-line"><td className={td} colSpan={5}>Standard total</td><td className={tdN}>{fmtNum(b.standard.qty, 3)}</td><td className={tdN}>{fmtNum(b.standard.amount, 2, 'INR')}</td><td className={tdN}>{b.standard.rate ? inr(b.standard.rate) : '—'}</td><td colSpan={2} /></tr>
                  <tr className="border-t border-line"><td className={td} colSpan={7}>Variance (INR / unit{b.variancePct ? ` · ${fmtPct(b.variancePct)}` : ''})</td><td className={cx(tdN, vtone === 'bad' && 'text-bad', vtone === 'good' && 'text-good')}>{b.variance ? fmtSigned(b.variance, 4) : '—'}</td><td colSpan={2} /></tr>
                </tfoot>
              )}
            </table>
          </div>
          {grDocs.length > 0 && (
            <section className="rounded-2xl border border-line bg-panel shadow-card" aria-label="Goods receipt MIGO details">
              <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
                <Truck size={15} className="text-accent" aria-hidden />
                <span className="font-semibold">Goods receipt details (MIGO)</span>
                <span className="text-xs text-muted">{grDocs.length} material document(s) · MIGO_BADI_EXAMP2 by document + year</span>
                {migo.loading && migo.sig === grSig && <span className="ml-auto text-xs text-muted">Reading SAP…</span>}
              </div>
              {migo.error && migo.sig === grSig ? (
                <div className="px-3 py-3 text-sm text-bad">MIGO details could not be read: {migo.error}</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <caption className="sr-only">Gate entry, truck, LR, transporter and other MIGO details of each goods-receipt material document</caption>
                    <thead className="bg-sunken/60">
                      <tr><th className={th}>Material doc.</th><th className={th}>Year</th>{migoCols.map((c) => <th key={c.key} className={c.num ? thN : th}>{c.label}</th>)}</tr>
                    </thead>
                    <tbody>
                      {migoRows.map(({ d, r }) => (
                        <tr key={migoKey(d.doc, d.year)} className="border-t border-line/60">
                          <td className={cx(td, 'font-mono font-semibold')}>{d.doc}</td>
                          <td className={cx(td, 'font-mono')}>{d.year}</td>
                          {r ? migoCols.map((c) => <td key={c.key} className={cx(c.num ? tdN : td, c.key === 'rem' ? 'min-w-[14rem]' : 'whitespace-nowrap')}>{c.text(r) || '—'}</td>)
                            : <td className={cx(td, 'text-muted')} colSpan={Math.max(1, migoCols.length)}>{migo.loading && migo.sig === grSig ? '…' : 'No MIGO details saved for this document.'}</td>}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </Drawer>
  );
}
