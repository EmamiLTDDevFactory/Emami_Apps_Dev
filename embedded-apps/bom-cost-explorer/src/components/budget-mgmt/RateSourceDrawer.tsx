'use client';
/**
 * Budget > Raw Material > click a price row (CONT / INFO / BASE) or "Source & freight details": everything behind the material's budget rate, like
 * Production Plan > breakup > component.
 *  1. The budget's rate sources (BudRateSrcDtlSet) with the full calculation: SAP price per pricing unit, per condition unit, factor to INR per base unit,
 *     INR per unit, each freight condition, landed; which one the rule takes and why. BASE: its purchase-order lines (BasePrcDetSet).
 *     A material only consumed (261, no purchase) shows its moving average price only.
 *  2. Every price record SAP holds for the material in the chosen plants (RateRowSet, Mode R, look-back = history window to today), same steps.
 *  3. Freight: the condition types of the country over the history window (FrtDtlSet) and, per plant, every PO freight line (FreightRowSet, as Freight analysis).
 * Read only.
 */
import { Fragment, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, FileSpreadsheet, RefreshCw } from 'lucide-react';
import { Button, Drawer, Pill, Spinner, Stat, cx } from '../ui';
import { SourceChip, errorText } from './shared';
import type { BudRateSrcDtlRow, FrtDtlRow, BasePrcRow } from '@/lib/budgetMgmt/types';
import { fetchBasePrcDet, fetchFrtDtl } from '@/lib/budgetMgmt/api';
import { basePrcBreakup, freightText, frtBreakup, showDate, srcCode, stripZeros } from '@/lib/budgetMgmt/rules';
import { lookbackDays, plantsOf, recordCalc, srcCalc, type SrcCalc } from '@/lib/budgetMgmt/sourceDetail';
import { fetchPagedSet } from '@/lib/sap/service';
import { defaultQuery } from '@/lib/query/schema';
import type { RateRow } from '@/lib/sap/fields';
import { fetchCompFreight, type CompFreight } from '@/lib/plan/freightDetail';
import { DEFAULT_RULE, poLinesSheet } from '@/lib/freight/analysis';
import { exportTable } from '@/lib/client/export';
import { fmtDate, fmtNum, fmtPct, fmtQty, fmtSigned } from '@/lib/format';

const th = 'px-2.5 py-1.5 text-left text-2xs font-bold uppercase tracking-wide text-muted';
const thN = `${th} text-right`;
const td = 'px-2.5 py-1.5 align-top';
const tdN = `${td} num whitespace-nowrap text-right`;
const n3 = (v: Parameters<typeof fmtNum>[0]) => fmtNum(v, 3);
const n4 = (v: Parameters<typeof fmtNum>[0]) => fmtNum(v, 4);
const LABEL: Record<string, string> = { CONTRACT: 'Contract', INFOREC: 'Info record', BASE: 'Avg base price', BASEPRICE: 'Avg base price', MBEW: 'Moving average price' };

export interface RateSourceTarget {
  matnr: string; maktx: string; land1: string; bukrs: string; mtart: string; uom: string;
  /** history window, YYYY-MM-DD */
  histFrom: string; histTo: string;
  rows: BudRateSrcDtlRow[];
  /** the price row clicked (RateSrc), '' = none */
  focus: string;
  pick: BudRateSrcDtlRow | null;
  rule: string;
  /** a material only consumed (261, no purchase in the window): its moving average price */
  map: number | null;
}

export default function RateSourceDrawer({ target, onClose, onOpenBase }: { target: RateSourceTarget | null; onClose: () => void; onOpenBase?: () => void }) {
  return (
    <Drawer open={!!target} onClose={onClose} width={1320} title={target ? <div><div className="text-base font-bold">Rate source &amp; freight · <span className="font-mono">{stripZeros(target.matnr)}</span> {target.maktx}</div><div className="text-xs text-muted">Country {target.land1} · company code {target.bukrs || '—'} · history {showDate(target.histFrom.replace(/-/g, ''))} – {showDate(target.histTo.replace(/-/g, ''))}</div></div> : 'Rate source'}>
      {target && <Body key={`${target.matnr}|${target.land1}|${target.focus}`} t={target} onOpenBase={onOpenBase} />}
    </Drawer>
  );
}

type Load<T> = { status: 'loading' } | { status: 'done'; data: T } | { status: 'error'; error: string } | { status: 'idle' };

function Body({ t, onOpenBase }: { t: RateSourceTarget; onOpenBase?: () => void }) {
  const calcs = useMemo(() => t.rows.map(srcCalc), [t.rows]);
  const focusCalc = calcs.find((c) => c.row.RateSrc === t.focus) ?? calcs.find((c) => c.row === t.pick) ?? calcs[0] ?? null;

  // purchase-order lines of the avg base price: the plants offered below come from them
  const [base, setBase] = useState<Load<BasePrcRow[]>>(t.map !== null ? { status: 'idle' } : { status: 'loading' });
  useEffect(() => {
    if (t.map !== null) return;
    let live = true;
    fetchBasePrcDet(t.matnr, t.bukrs, t.land1).then((r) => live && setBase({ status: 'done', data: r }), (x) => live && setBase({ status: 'error', error: errorText(x) }));
    return () => { live = false; };
  }, [t.matnr, t.bukrs, t.land1, t.map]);
  const bp = useMemo(() => (base.status === 'done' ? basePrcBreakup(base.data) : null), [base]);
  const poPlants = useMemo(() => (base.status === 'done' ? plantsOf(base.data) : []), [base]);
  const [extra, setExtra] = useState('');
  const [plants, setPlants] = useState<string[]>([]);
  useEffect(() => { if (poPlants.length && !plants.length) setPlants(poPlants.slice(0, 3)); }, [poPlants]); // eslint-disable-line react-hooks/exhaustive-deps
  const offered = Array.from(new Set([...poPlants, ...plants]));

  // freight condition types of the material in the country over the history window
  const [frt, setFrt] = useState<Load<FrtDtlRow[]>>(t.map !== null ? { status: 'idle' } : { status: 'loading' });
  useEffect(() => {
    if (t.map !== null) return;
    let live = true;
    fetchFrtDtl(t.matnr, t.land1, t.histFrom, t.histTo).then((r) => live && setFrt({ status: 'done', data: r }), (x) => live && setFrt({ status: 'error', error: errorText(x) }));
    return () => { live = false; };
  }, [t.matnr, t.land1, t.histFrom, t.histTo, t.map]);
  const fb = useMemo(() => (frt.status === 'done' ? frtBreakup(frt.data) : null), [frt]);

  return (
    <div className="flex flex-col gap-6 text-sm">
      {/* ---------- 1. the budget's rate sources ---------- */}
      <section className="flex flex-col gap-3">
        <h3 className="text-xs font-bold uppercase tracking-wide text-muted">1 · Rate sources of the budget and how each is calculated</h3>
        {t.map !== null ? <MapCard t={t} /> : (
          <>
            <p className="rounded-lg border border-line bg-sunken/40 px-3 py-2 text-xs"><span className="font-bold">Rate taken: </span>{t.pick ? <>{LABEL[srcCode(t.pick.RateSrc)] ?? t.pick.RateSrc} ₹ {n3(t.pick.RatePc)} / {t.uom || 'unit'} — </> : 'none — '}<span className="text-muted">{t.rule}</span></p>
            {!calcs.length && <p className="text-xs text-muted">SAP has no Contract, Info record or avg base price for this material.</p>}
            {calcs.length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-line bg-panel shadow-card">
                <table className="w-full text-sm">
                  <thead className="bg-sunken/60"><tr>
                    <th className={th}>Source</th><th className={th}>Vendor</th><th className={th}>Cond</th><th className={th}>Valid</th><th className={thN}>SAP price</th><th className={thN}>Per cond. unit</th>
                    <th className={thN} title="RatePc ÷ price per condition unit: FX to INR and the unit conversion as SAP applied them">× factor</th><th className={thN}>INR / {t.uom || 'unit'}</th><th className={th}>Freight line items</th><th className={thN}>Freight</th><th className={thN}>Landed</th>
                  </tr></thead>
                  <tbody>{calcs.map((c, i) => {
                    const taken = c.row === t.pick; const focus = c === focusCalc;
                    return (
                      <tr key={i} className={cx('border-t border-line/60', focus && 'bg-accent/[0.07]')}>
                        <td className={td}><SourceChip src={c.row.RateSrc} />{taken && <div><Pill tone="good">Rate taken</Pill></div>}</td>
                        <td className={td}>{c.row.Vendor ? <><span className="font-mono">{stripZeros(c.row.Vendor)}</span> <span className="text-muted">{c.row.Vendname}</span></> : '—'}</td>
                        <td className={cx(td, 'font-mono')}>{c.row.CondType || '—'}</td>
                        <td className={cx(td, 'whitespace-nowrap')}>{c.row.ValidFrom ? `${showDate(c.row.ValidFrom)} – ${showDate(c.row.ValidTo)}` : '—'}</td>
                        <td className={tdN}>{fmtNum(c.row.Rate, 2)} {c.row.Currency} / {fmtNum(c.pricingUnit, 0)} {c.row.CondUnit}</td>
                        <td className={tdN}>{n4(c.perCondUnit)} {c.row.Currency}</td>
                        <td className={tdN}>{c.factor ? n4(c.factor) : '—'}</td>
                        <td className={cx(tdN, 'font-extrabold text-accent')}>{n3(c.rateInr)}</td>
                        <td className={cx(td, 'num')}>{c.freight.length ? freightText(c.freight) : '—'}</td>
                        <td className={tdN}>{n3(c.freightTotal)}</td>
                        <td className={cx(tdN, 'font-extrabold')}>{n3(c.landed)}</td>
                      </tr>
                    );
                  })}</tbody>
                </table>
              </div>
            )}
            {focusCalc && <Steps c={focusCalc} uom={t.uom} bp={bp} baseState={base} onOpenBase={onOpenBase} />}
          </>
        )}
      </section>

      {t.map === null && <Records t={t} plants={plants} setPlants={setPlants} offered={offered} extra={extra} setExtra={setExtra} freightTotal={fb?.total ?? (focusCalc ? focusCalc.freightTotal.toNumber() : 0)} />}

      {/* ---------- 3. freight ---------- */}
      {t.map === null && (
        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-bold uppercase tracking-wide text-muted">3 · Freight · condition types of {t.land1} over the history window (FrtDtlSet)</h3>
          {frt.status === 'loading' && <p className="flex items-center gap-2 text-muted"><Spinner className="h-4 w-4" /> Reading the freight conditions…</p>}
          {frt.status === 'error' && <Err text={frt.error} />}
          {fb && !fb.lines.length && <p className="text-xs text-muted">SAP has no freight conditions for this material in the history window.</p>}
          {fb && fb.lines.length > 0 && (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Stat label={`Freight total (${fb.currency || 'INR'} / ${t.uom || 'unit'})`} value={n3(fb.total)} sub={`sum of ${fb.lines.length} condition type${fb.lines.length === 1 ? '' : 's'}`} />
                {calcs.slice(0, 3).map((c, i) => <Stat key={i} label={`Landed · ${LABEL[c.code] ?? c.row.RateSrc}`} value={n3(c.rateInr.plus(fb.total))} sub={`${n3(c.rateInr)} + ${n3(fb.total)}`} />)}
              </div>
              <div className="overflow-x-auto rounded-2xl border border-line bg-panel shadow-card">
                <table className="w-full text-sm">
                  <thead className="bg-sunken/60"><tr><th className={th}>Cond type</th><th className={thN}>Total amount</th><th className={thN}>Total quantity</th><th className={thN}>Rate / unit</th><th className={th}>Curr</th><th className={thN}>Plants</th><th className={thN}>POs</th><th className={thN}>Share</th></tr></thead>
                  <tbody>{fb.lines.map((l, i) => <tr key={i} className="border-t border-line/60"><td className={cx(td, 'font-mono')}>{l.cond || '—'}</td><td className={tdN}>{fmtNum(l.totalAmt, 2)}</td><td className={tdN}>{fmtNum(l.totalQty, 3)}</td><td className={cx(tdN, 'font-bold')}>{n3(l.avgRate)}</td><td className={td}>{l.curr}</td><td className={tdN}>{l.plants}</td><td className={tdN}>{l.pos}</td><td className={tdN}>{fmtNum(l.share * 100, 1)}%</td></tr>)}</tbody>
                  <tfoot className="bg-sunken/60 font-extrabold"><tr><td className={td} colSpan={3}>Freight total</td><td className={cx(tdN, 'text-accent')}>{n3(fb.total)}</td><td className={td}>{fb.currency}</td><td className={td} colSpan={2} /><td className={tdN}>100%</td></tr></tfoot>
                </table>
              </div>
              <p className="text-2xs text-faint">Each condition type&apos;s rate = its total amount ÷ total quantity over the history window; freight total = the sum of the rates; landed = INR per unit + freight total. The budget rows carry the same condition lines (FrtCond1-4).{fb.sapTotal !== null && !fb.agrees && ' SAP\'s own total row differs from the sum of the lines; the SAP figure is shown.'}</p>
            </>
          )}
          <PoFreight t={t} plants={plants} />
        </section>
      )}
    </div>
  );
}

function Err({ text }: { text: string }) {
  return <p role="alert" className="flex items-start gap-2 rounded-lg border border-bad/40 bg-bad/[0.06] px-3 py-2 text-xs"><AlertTriangle size={14} className="mt-0.5 shrink-0 text-bad" />{text}</p>;
}

function MapCard({ t }: { t: RateSourceTarget }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={`Moving average price (₹ / ${t.uom || 'unit'})`} value={n3(t.map)} sub="MBEW, weighted by each plant's consumption" />
        <Stat label="Procured quantity" value="nil" sub="no purchase in the history window" />
        <Stat label="Last purchase price" value="—" sub="not used for this material" />
        <Stat label="Rate taken" value={n3(t.map)} sub="moving average price, no freight added" />
      </div>
      <ol className="list-decimal space-y-0.5 pl-5 text-xs text-muted">
        <li>{stripZeros(t.matnr)} was not bought (movement 101 / 123) in the history window but was consumed in process orders (movement 261, less 262).</li>
        <li>For each plant that consumed it, SAP takes the moving average price of the material (MBEW price ÷ price unit).</li>
        <li>The country rate is the average of those plant prices weighted by each plant&apos;s consumed quantity: ₹ {n3(t.map)} per {t.uom || 'unit'}.</li>
        <li>That price already contains the delivery costs, so no freight is added, and no Info record, Contract or avg base price is used.</li>
      </ol>
    </div>
  );
}

function Steps({ c, uom, bp, baseState, onOpenBase }: { c: SrcCalc; uom: string; bp: ReturnType<typeof basePrcBreakup> | null; baseState: Load<BasePrcRow[]>; onOpenBase?: () => void }) {
  const u = uom || 'unit';
  const isBase = c.code === 'BASE' || c.code === 'BASEPRICE';
  return (
    <div className="rounded-2xl border border-line bg-panel p-3 shadow-card">
      <p className="mb-1 text-xs font-bold">How {LABEL[c.code] ?? c.row.RateSrc} becomes {n3(c.landed)} landed</p>
      <ol className="list-decimal space-y-0.5 pl-5 text-xs">
        {isBase ? (
          <li>Avg base price = Σ base value (INR, at each PO&apos;s exchange rate) ÷ Σ quantity over the purchase-order lines of {c.row.ValidFrom ? `${showDate(c.row.ValidFrom)} – ${showDate(c.row.ValidTo)}` : 'the period'} (material + country)
            {baseState.status === 'loading' && <span className="text-muted"> · reading the PO lines…</span>}
            {baseState.status === 'error' && <span className="text-bad"> · PO lines could not be read: {baseState.error}</span>}
            {bp && <>: {fmtNum(bp.totalValue, 2)} ÷ {fmtQty(String(bp.totalQty))} {bp.uom} = <b>₹ {bp.avg === null ? '—' : n3(bp.avg)}</b> over {bp.lines.length} PO line{bp.lines.length === 1 ? '' : 's'} from {bp.byVendor.length} vendor{bp.byVendor.length === 1 ? '' : 's'}.</>}
            {onOpenBase && <Button size="sm" variant="ghost" onClick={onOpenBase}><BarChart3 size={13} /> PO lines &amp; chart</Button>}</li>
        ) : (
          <>
            <li>SAP price: {fmtNum(c.row.Rate, 2)} {c.row.Currency} per {fmtNum(c.pricingUnit, 0)} {c.row.CondUnit} ({c.row.CondType}{c.row.Vendor ? `, vendor ${stripZeros(c.row.Vendor)} ${c.row.Vendname}` : ''}), the latest {c.code === 'CONTRACT' ? 'contract' : 'Info record'} of the company code, valid {showDate(c.row.ValidFrom)} – {showDate(c.row.ValidTo)}.</li>
            <li>÷ {fmtNum(c.pricingUnit, 0)} = {n4(c.perCondUnit)} {c.row.Currency} per {c.row.CondUnit || 'condition unit'}.</li>
            <li>× {c.factor ? n4(c.factor) : '—'} ({c.row.Currency === 'INR' ? 'unit conversion' : `${c.row.Currency} → INR${c.row.CondUnit && c.row.CondUnit !== uom ? ' and unit conversion' : ''}`}) = <b>₹ {n3(c.rateInr)} per {u}</b>.</li>
          </>
        )}
        <li>+ freight {c.freight.length ? <>({freightText(c.freight)})</> : ''} = ₹ {n3(c.freightTotal)} per {u}{!c.freightAgrees && <span className="text-warn"> (the lines do not add up to SAP&apos;s total; SAP&apos;s total is used)</span>}.</li>
        <li>= <b>landed ₹ {n3(c.landed)} per {u}</b>.</li>
      </ol>
    </div>
  );
}

function Records({ t, plants, setPlants, offered, extra, setExtra, freightTotal }: { t: RateSourceTarget; plants: string[]; setPlants: (p: string[]) => void; offered: string[]; extra: string; setExtra: (v: string) => void; freightTotal: number }) {
  const [load, setLoad] = useState<Load<RateRow[]>>({ status: 'idle' });
  const [attempt, setAttempt] = useState(0);
  const lookback = lookbackDays(t.histFrom);
  useEffect(() => {
    if (!plants.length) { setLoad({ status: 'idle' }); return; }
    const c = new AbortController();
    setLoad({ status: 'loading' });
    const q = { ...defaultQuery('R'), materials: [stripZeros(t.matnr)], plants, lookback };
    fetchPagedSet<RateRow>(q as never, { signal: c.signal })
      .then((r) => { if (!c.signal.aborted) setLoad({ status: 'done', data: r.rows }); })
      .catch((e: Error) => { if (!c.signal.aborted) setLoad({ status: 'error', error: e.message || 'SAP did not answer.' }); });
    return () => c.abort();
  }, [t.matnr, plants, lookback, attempt]);
  const rows = useMemo(() => (load.status === 'done' ? recordCalc(load.data, freightTotal) : []), [load, freightTotal]);
  const inBudget = (r: (typeof rows)[number]) => t.rows.some((b) => srcCode(b.RateSrc) === srcCode(r.source) && stripZeros(b.Vendor) === r.vendor && (!r.validFrom || b.ValidFrom === r.validFrom.replace(/-/g, '')));
  const toggle = (p: string) => setPlants(plants.includes(p) ? plants.filter((x) => x !== p) : [...plants, p]);
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wide text-muted">2 · Every price record in SAP (RateRowSet) · last {lookback} days</h3>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted">Plants</span>
          {offered.map((p) => <button key={p} type="button" aria-pressed={plants.includes(p)} onClick={() => toggle(p)} className={cx('rounded-full px-2.5 py-0.5 font-mono text-xs ring-1', plants.includes(p) ? 'bg-accent text-white ring-accent' : 'bg-panel ring-line')}>{p}</button>)}
          <form className="flex items-center gap-1" onSubmit={(e) => { e.preventDefault(); const p = extra.trim().toUpperCase(); if (p && !plants.includes(p)) setPlants([...plants, p]); setExtra(''); }}>
            <input aria-label="Add a plant" className="h-7 w-20 rounded-lg border border-line bg-panel px-2 font-mono text-xs" placeholder="plant" maxLength={4} value={extra} onChange={(e) => setExtra(e.target.value)} />
            <Button size="sm" type="submit" disabled={!extra.trim()}>Add</Button>
          </form>
          <Button size="sm" variant="ghost" onClick={() => setAttempt((a) => a + 1)} title="Read again from SAP" disabled={!plants.length}><RefreshCw size={13} /></Button>
        </div>
      </div>
      {!plants.length && <p className="text-xs text-muted">{offered.length ? 'Pick one or more plants.' : 'No purchase-order plant is known for this material; type a plant to read its price records.'}</p>}
      {load.status === 'loading' && <p className="flex items-center gap-2 text-muted"><Spinner className="h-4 w-4" /> Reading every price record of {plants.join(', ')}…</p>}
      {load.status === 'error' && <Err text={load.error} />}
      {load.status === 'done' && (
        <div className="overflow-x-auto rounded-2xl border border-line bg-panel shadow-card">
          <table className="w-full text-sm">
            <thead className="bg-sunken/60"><tr>
              <th className={th}>Source</th><th className={th}>Plant</th><th className={th}>Vendor</th><th className={th}>Document</th><th className={th}>Cond</th><th className={th}>Valid</th>
              <th className={thN}>SAP price</th><th className={thN}>Per cond. unit</th><th className={thN}>× conv.</th><th className={thN}>Per base unit</th><th className={thN}>× FX → INR</th><th className={thN}>INR / unit</th><th className={thN}>Freight</th><th className={thN}>Landed</th>
            </tr></thead>
            <tbody>
              {rows.map((r) => {
                const hit = inBudget(r);
                return (
                  <Fragment key={r.key}>
                    <tr className={cx('border-t border-line/60', hit && 'bg-accent/[0.07] font-semibold')}>
                      <td className={td}><SourceChip src={r.source} />{hit && <div><Pill tone="accent">In the budget</Pill></div>}</td>
                      <td className={cx(td, 'font-mono')}>{r.plant || '—'}</td>
                      <td className={td}>{r.vendor || r.vendorName ? <><span className="font-mono">{r.vendor}</span> <span className="text-muted">{r.vendorName}</span></> : '—'}</td>
                      <td className={cx(td, 'font-mono')}>{r.doc || '—'}</td><td className={cx(td, 'font-mono')}>{r.cond || '—'}</td>
                      <td className={cx(td, 'whitespace-nowrap')}>{r.validFrom ? `${fmtDate(r.validFrom)} – ${fmtDate(r.validTo)}` : '—'}</td>
                      <td className={tdN}>{fmtNum(r.rate, 2)} {r.currency} / {fmtNum(r.pricingUnit, 0)} {r.condUnit}</td>
                      <td className={tdN}>{n4(r.perCondUnit)}</td><td className={tdN}>{r.convFactor ? n4(r.convFactor) : '—'}</td>
                      <td className={tdN}>{n4(r.perUnit)} {r.currency}{r.baseUom ? ` / ${r.baseUom}` : ''}</td><td className={tdN}>{n4(r.fxInr)}</td>
                      <td className={cx(tdN, 'font-extrabold text-accent')}>{n3(r.perUnitInr)}</td>
                      <td className={tdN} title={r.freightIncluded ? 'Already included in this price' : undefined}>{r.freightIncluded ? 'incl.' : n3(r.freightInr)}</td>
                      <td className={cx(tdN, 'font-extrabold')}>{n3(r.landedInr)}</td>
                    </tr>
                  </Fragment>
                );
              })}
              {!rows.length && <tr><td colSpan={14} className="px-3 py-6 text-center text-muted">SAP returned no price records for {stripZeros(t.matnr)} in {plants.join(', ')} over the last {lookback} days.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-2xs text-faint">Per base unit = price ÷ pricing unit × the condition-unit conversion; INR = per base unit × FX (SAP&apos;s own figures); freight = the material&apos;s freight total in the country (section 3), not added to consumption or the moving average price, which include it. Highlighted rows are the records the budget rows above came from.</p>
    </section>
  );
}

function PoFreight({ t, plants }: { t: RateSourceTarget; plants: string[] }) {
  const [plant, setPlant] = useState('');
  useEffect(() => { if (!plant || !plants.includes(plant)) setPlant(plants[0] ?? ''); }, [plants]); // eslint-disable-line react-hooks/exhaustive-deps
  const range = useMemo(() => ({ from: t.histFrom, to: t.histTo }), [t.histFrom, t.histTo]);
  const [load, setLoad] = useState<Load<CompFreight>>({ status: 'idle' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!plant) { setLoad({ status: 'idle' }); return; }
    const c = new AbortController();
    setLoad({ status: 'loading' });
    fetchCompFreight({ material: t.matnr, plant, text: t.maktx, mtart: t.mtart }, range, { signal: c.signal })
      .then((data) => { if (!c.signal.aborted) setLoad({ status: 'done', data }); })
      .catch((e: Error) => { if (!c.signal.aborted) setLoad({ status: 'error', error: e.message || 'SAP did not answer.' }); });
    return () => c.abort();
  }, [t.matnr, t.maktx, t.mtart, plant, range, attempt]);
  const data = load.status === 'done' ? load.data : null;
  const s = data?.summary ?? null;
  const vtone = s?.variance?.gt('0.000001') ? 'bad' : s?.variance?.lt('-0.000001') ? 'good' : undefined;
  const doExport = () => {
    if (!data) return;
    const sheet = poLinesSheet(data.lines, DEFAULT_RULE);
    void exportTable({ fmt: 'xlsx', name: `Budget freight ${stripZeros(t.matnr)} ${plant}`, cols: sheet.cols, count: sheet.count, extraParams: [['Report', 'Budget rate: every PO freight line of the material in the plant (as Freight analysis)'], ['Material', `${stripZeros(t.matnr)} ${t.maktx}`], ['Plant', plant], ['PO dates', `${range.from} to ${range.to}`]] });
  };
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-xs font-bold uppercase tracking-wide text-muted">Every PO freight line · plant {plant || '—'} · {range.from} → {range.to}</h4>
        <div className="flex flex-wrap items-center gap-2">
          {plants.length > 1 && plants.map((p) => <button key={p} type="button" aria-pressed={plant === p} onClick={() => setPlant(p)} className={cx('rounded-full px-2.5 py-0.5 font-mono text-xs ring-1', plant === p ? 'bg-accent text-white ring-accent' : 'bg-panel ring-line')}>{p}</button>)}
          <Button size="sm" variant="ghost" onClick={() => setAttempt((a) => a + 1)} disabled={!plant} title="Read again from SAP"><RefreshCw size={13} /></Button>
          <Button size="sm" onClick={doExport} disabled={!data?.lines.length}><FileSpreadsheet size={14} /> Excel</Button>
        </div>
      </div>
      {!plant && <p className="text-xs text-muted">Pick a plant in section 2 to read its PO freight lines.</p>}
      {load.status === 'loading' && <p className="flex items-center gap-2 text-muted"><Spinner className="h-4 w-4" /> Reading every PO freight line of plant {plant}…</p>}
      {load.status === 'error' && <Err text={load.error} />}
      {data && (
        <>
          {data.messages.map((m) => <p key={m.message} className="rounded-lg border border-warn/40 bg-warn/[0.07] px-3 py-2 text-xs">{m.message}</p>)}
          {data.truncated && <p className="text-xs text-warn">Only the first 50,000 postings were read.</p>}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            <Stat label="Actual / unit (weighted)" value={s?.actual ? <>₹ {n4(s.actual)}</> : '—'} sub={s ? `${fmtQty(s.actualQty)} ${s.unit} delivered` : 'no delivery'} />
            <Stat label="Standard / unit (weighted)" value={s?.standard ? <>₹ {n4(s.standard)}</> : '—'} sub={s ? `${fmtQty(s.standardQty)} ${s.unit}` : '—'} />
            <Stat label="Variance / unit" value={s?.variance ? fmtSigned(s.variance, 4) : '—'} tone={vtone} sub="actual − standard" />
            <Stat label="Variance %" value={s?.variancePct ? fmtPct(s.variancePct) : '—'} tone={vtone} />
            <Stat label="PO lines" value={data.lines.length} sub={s?.lastPo ? `latest PO ${fmtDate(s.lastPo)}` : `${range.from} → ${range.to}`} />
          </div>
          <div className="overflow-x-auto rounded-2xl border border-line bg-panel shadow-card">
            <table className="w-full text-sm">
              <thead className="bg-sunken/60"><tr>
                <th className={th}>Purchase order</th><th className={th}>Line</th><th className={th}>PO date</th><th className={th}>Condition</th><th className={th}>Vendor</th><th className={th}>Origin</th><th className={th}>Transport</th>
                <th className={thN}>Std qty</th><th className={thN}>Std value</th><th className={thN}>Actual qty</th><th className={thN}>Actual value</th><th className={thN}>Std / unit</th><th className={thN}>Actual / unit</th><th className={thN}>Var / unit</th><th className={thN}>Var %</th>
              </tr></thead>
              <tbody>
                {data.lines.map((r) => {
                  const vt = r.variance?.gt('0.000001') ? 'text-bad' : r.variance?.lt('-0.000001') ? 'text-good' : '';
                  return (
                    <tr key={r.key} className="border-t border-line/60">
                      <td className={cx(td, 'font-mono')}>{r.po || '—'}</td><td className={cx(td, 'font-mono')}>{r.line}</td><td className={cx(td, 'whitespace-nowrap')}>{fmtDate(r.poDate)}</td><td className={cx(td, 'font-mono')}>{r.cond || '—'}</td>
                      <td className={td}>{r.vendor || r.vendorName ? <><span className="font-mono">{r.vendor}</span> <span className="text-muted">{r.vendorName}</span></> : '—'}</td>
                      <td className={td}>{r.placeOfSupply || '—'}</td><td className={td}>{r.transportMode || '—'}</td>
                      <td className={tdN}>{fmtQty(r.standardQty)}</td><td className={tdN}>{fmtNum(r.standardAmount, 2, 'INR')}</td><td className={tdN}>{fmtQty(r.actualQty)}</td><td className={tdN}>{fmtNum(r.actualAmount, 2, 'INR')}</td>
                      <td className={tdN}>{r.standard ? n4(r.standard) : '—'}</td><td className={tdN}>{r.actual ? n4(r.actual) : '—'}</td>
                      <td className={cx(tdN, vt)}>{r.variance ? fmtSigned(r.variance, 4) : '—'}</td><td className={cx(tdN, vt)}>{r.variancePct ? fmtPct(r.variancePct) : '—'}</td>
                    </tr>
                  );
                })}
                {!data.lines.length && <tr><td colSpan={15} className="px-3 py-6 text-center text-muted">SAP returned no purchase-order freight lines for {stripZeros(t.matnr)} in plant {plant} between {range.from} and {range.to}.</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="text-2xs text-faint">Same request and figures as the Freight analysis screen: INR = document amount × FX rate; per unit = value ÷ delivered quantity (base unit).</p>
        </>
      )}
    </div>
  );
}
