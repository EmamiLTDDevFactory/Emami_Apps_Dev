'use client';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, SlidersHorizontal, BarChart3, Truck, ChevronDown, ChevronRight, Search } from 'lucide-react';
import { Wand2 } from 'lucide-react';
import BasePriceBreakup from './BasePriceBreakup';
import FreightBreakup from './FreightBreakup';
import FrtPlants from './FrtPlants';
import RateSourceDrawer, { type RateSourceTarget } from './RateSourceDrawer';
import { ListTree } from 'lucide-react';
import { HIST_COLS, clearHistLayout, readHistLayout, writeHistLayout } from '@/lib/budgetMgmt/columns';
import { exportTable, type XCol } from '@/lib/client/export';
import { Button, Field, Spinner, cx, inputCls } from '../ui';
import { CatBadge, ErrorBox, Panel, StatTile, bandClass, FilterRow, SegmentBadge, SegmentChips, type SegmentFilter, NO_RECORDS, OkBox, SkeletonRows, SourceChip, errorText, td, th } from './shared';
import { fetchBasePrcDet, fetchFrtPlants, fetchHistory, fetchRateSrcDtl, fetchRates, postGenerate, postSaveDraft, chunkDraftItems, SAVEDRAFT_ENABLED } from '@/lib/budgetMgmt/api';
import { COUNTRIES, MATERIAL_TYPES, type BudHistRow, type BudRateRow, type BudRateSrcDtlRow, LAST_PRICE_MODES, type LastPriceMode, type HistoryFilter } from '@/lib/budgetMgmt/types';
import { overallFrt, padMatnr, basePrcBreakup, basePrcInWindow, withWindowBase, frtBreakup, csvList, CATBASIS_KEY, BASIS_KEY, LASTP_KEY, landedRate, rowMatches, type ColFilters, freightText, RATE_BASES, avgBasePrice, lastPrice, type RateBasis, defaultHistWindow, filterHistory, groupHistory, historyBreakup, projectedValue, readBPriority, showDate, sortByCountryTotal, stripZeros, validateHistory, type Errors } from '@/lib/budgetMgmt/rules';
import { fmtNum } from '@/lib/format';

/** Rupees as lakhs (1 lakh = 100,000). */
const lakh = (v: number) => v / 100000;
const plantKey = (g: string, r: BudHistRow) => `${g}|${r.Bukrs}|${r.Werks}`;
/** (29.11.2026) A material not bought in the window but consumed (261): moving average price only, no last purchase price / avg base price. */
const MAP_RULE = 'No purchase in the history window, consumed (261): moving average price (MBEW), nil procured quantity, no freight added';

export default function HistoryTab({ segment, setSegment, gjahr, email, onGenerated }: { segment: SegmentFilter; setSegment: (v: SegmentFilter) => void; gjahr: string; email: string; onGenerated: (g: { land1: string; gjahr: string; message: string }) => void }) {
  const [f, setF] = useState<HistoryFilter>(() => { const w = defaultHistWindow(gjahr); return { land1: 'IN', gjahr, histFrom: w.from, histTo: w.to, catAFrom: '8,000,000', catBFrom: '4,000,000', mtart: [] }; });
  const [errs, setErrs] = useState<Errors<keyof HistoryFilter>>({});
  const [rows, setRows] = useState<BudHistRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState('');
  const [q, setQ] = useState('');
  const [cats, setCats] = useState<string[]>([]);
  // Freight and landed rate exist only on saved rates (Generate Draft Rates): read once per load and matched by material.
  const [saved, setSaved] = useState<Record<string, BudRateRow[]>>({});
  /** The history window the loaded rows were read with (the delivery charges are asked for the same one, even if the From / To boxes are edited afterwards). */
  const [win, setWin] = useState({ from: '', to: '' });

  // The shared fiscal year pre-fills this tab (and moves the history window with it).
  useEffect(() => { const w = defaultHistWindow(gjahr); setF((x) => ({ ...x, gjahr, histFrom: w.from, histTo: w.to })); }, [gjahr]);
  const set = <K extends keyof HistoryFilter>(k: K, v: HistoryFilter[K]) => setF((x) => ({ ...x, [k]: v }));

  async function load() {
    const e = validateHistory(f);
    setErrs(e);
    if (Object.keys(e).length) return;
    setLoading(true); setError(''); setOpen(''); setPicked([]); setPasteMsg(''); setRows(null); setSaved({});
    setWin({ from: f.histFrom, to: f.histTo });
    try { setRows(await fetchHistory(f)); } catch (x) { setError(errorText(x)); }
    setLoading(false);
    try { const rr = await fetchRates({ gjahr: f.gjahr, land1: f.land1, status: '' }); const m: Record<string, BudRateRow[]> = {}; for (const r of rr) (m[r.Matnr] ??= []).push(r); setSaved(m); } catch { /* freight and landed stay blank */ }
  }

  const [genBusy, setGenBusy] = useState(false);
  const [genErr, setGenErr] = useState('');
  // Materials ticked in the table (single or several): Generate Draft Rates can run for just those.
  const [picked, setPicked] = useState<string[]>([]);
  const [pasteList, setPasteList] = useState('');
  const [pasteMsg, setPasteMsg] = useState('');
  async function generate(only: string[] = []) {
    if (!email) return setGenErr('Your sign-in email is not available yet - please retry in a moment');
    // The derived rate and delivery charges saved on the drafts are the ones this screen shows: they need every price read first.
    const targets = only.length ? groups.filter((g) => only.includes(g.Matnr)) : groups;
    const pending = !SAVEDRAFT_ENABLED ? 0 : targets.filter((g) => !(dKey(g) in dtl) || !(dKey(g) in frt)).length;
    if (pending > 0) return setGenErr(`Prices are still being read (${pending} of ${targets.length} materials to go): the draft rates take the derived rate and delivery charges shown here, please wait for "Reading prices" to finish.`);
    const what = only.length ? `${only.length} selected material${only.length === 1 ? '' : 's'}` : 'every material of this history';
    if (!window.confirm(`Generate draft rates for ${what} (${f.land1} ${f.gjahr})? SAP classifies each material (A / B / C) and saves a draft row for each; the derived rate and delivery charges shown on this screen are then saved on them.`)) return;
    setGenBusy(true); setGenErr('');
    try {
      const r = await postGenerate(f, email, only);
      const items = !SAVEDRAFT_ENABLED ? [] : targets.map((g) => {
        const dd = dtl[dKey(g)]; const rows2 = Array.isArray(dd) ? dd : null;
        const bu = rows2 && !g.MapOnly ? historyBreakup(g.Matcat, rows2, prio, effOf(g).mode) : null;
        const derived = g.MapOnly ? g.AvgRate : bu ? bu.derived : null;
        const fx = frt[dKey(g)]; const total = !g.MapOnly && fx && 'total' in fx ? fx.total : null;
        if (!derived || derived <= 0) return null;
        return `${padMatnr(g.Matnr)}~${derived}~${g.MapOnly ? 'CMAP' : (bu?.pick?.RateSrc ?? '').trim()}~${total == null ? '' : total}`;
      }).filter((x): x is string => !!x);
      let saved = 0; let failed = 0;
      const chunks = chunkDraftItems(items); let next = 0;
      const worker = async () => { while (next < chunks.length) { const c = chunks[next++]; try { saved += (await postSaveDraft(f.land1, f.gjahr, c, email)).RowsActed; } catch { failed += c.length; } } };
      await Promise.all([worker(), worker(), worker()]);
      onGenerated({ land1: f.land1, gjahr: f.gjahr, message: `${r.RowsActed} draft rates generated${r.Message ? ` — ${r.Message}` : ''}; derived rate and delivery charges of this screen saved for ${saved} material${saved === 1 ? '' : 's'}${failed ? `, ${failed} could not be saved` : ''}`.replace('; derived rate and delivery charges of this screen saved for 0 materials', '') });
    }
    catch (x) { setGenErr(errorText(x)); }
    setGenBusy(false);
  }

  const [prio] = useState<string[]>(readBPriority);
  const [frtPl, setFrtPl] = useState<{ matnr: string; land1: string; histFrom: string; histTo: string; overall: number | null; title: string } | null>(null);
  const [frtBk, setFrtBk] = useState<{ matnr: string; land1: string; histFrom: string; histTo: string; finalBasic: number | null; title: string } | null>(null);
  const [breakup, setBreakup] = useState<{ matnr: string; bukrs: string; land1: string; title: string; from: string; to: string } | null>(null);
  const [srcDrawer, setSrcDrawer] = useState<RateSourceTarget | null>(null);

  // Rate basis of the projection: Avg base price or Last purchase price (Info record / Contract), globally and per material (BudRateSrcDtlSet).
  const [basis, setBasisState] = useState<RateBasis>('LAST');
  const [lpMode, setLpModeState] = useState<LastPriceMode>('IR_C');
  const [rowSel, setRowSel] = useState<Record<string, { basis: RateBasis; mode: LastPriceMode }>>({});
  const [dtl, setDtl] = useState<Record<string, BudRateSrcDtlRow[] | { error: string }>>({});
  // Delivery charges per material + country (FrtDtlSet: the freight total of the breakup dialog).
  const [frt, setFrt] = useState<Record<string, { total: number; n: number } | { error: string }>>({});
  useEffect(() => { try { const b = localStorage.getItem(BASIS_KEY); if (RATE_BASES.some((x) => x.v === b)) setBasisState(b as RateBasis); const m = localStorage.getItem(LASTP_KEY); if (LAST_PRICE_MODES.some((x) => x.v === m)) setLpModeState(m as LastPriceMode); } catch { /* defaults */ } }, []);
  const setBasis = (v: RateBasis) => { setBasisState(v); try { localStorage.setItem(BASIS_KEY, v); } catch { /* not kept */ } };
  const setLpMode = (v: LastPriceMode) => { setLpModeState(v); try { localStorage.setItem(LASTP_KEY, v); } catch { /* not kept */ } };
  // Category-wise global rate basis: A, B and C can each have their own ('' = the global one). Order of precedence: the material's own choice, its category's, the global one.
  const [catSel, setCatSelState] = useState<Record<string, string>>({});
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(CATBASIS_KEY) ?? 'null'); if (v && typeof v === 'object') setCatSelState(v); } catch { /* none */ } }, []);
  const setCatSel = (cat: string, v: string) => setCatSelState((x) => { const n = { ...x, [cat]: v }; try { localStorage.setItem(CATBASIS_KEY, JSON.stringify(n)); } catch { /* not kept */ } return n; });
  const effOf = (g: { key: string; Matcat: string }): { basis: RateBasis; mode: LastPriceMode } => {
    const own = rowSel[g.key]; if (own) return { basis: own.basis, mode: own.mode };
    const c = catSel[g.Matcat] ?? '';
    if (c === 'AVG') return { basis: 'AVG', mode: lpMode };
    if (c.startsWith('L|') && LAST_PRICE_MODES.some((m) => m.v === c.slice(2))) return { basis: 'LAST', mode: c.slice(2) as LastPriceMode };
    return { basis, mode: lpMode };
  };
  const groups = useMemo(() => sortByCountryTotal(groupHistory(rows ?? [])), [rows]);
  const dKey = (g: (typeof groups)[number]) => `${g.Matnr}|${g.plants[0]?.Bukrs || '1000'}|${g.Land1 || f.land1}`;
  const [retry, setRetry] = useState(0);
  /** weighted average base price on the INVOICE (MIRO) lines inside the window, per material (the MIGO one is in dtl) */
  const [miro, setMiro] = useState<Record<string, number | null | { error: string }>>({});
  useEffect(() => {
    setDtl({}); setFrt({}); setRowSel({}); setMiro({});
    if (!groups.length) return;
    let live = true; let next = 0;
    const worker = async () => { while (live && next < groups.length) { const g = groups[next++];
      if (g.MapOnly) { if (live) { setDtl((x) => ({ ...x, [dKey(g)]: [] })); setFrt((x) => ({ ...x, [dKey(g)]: { total: 0, n: 0 } })); } continue; }
      try { const bk = g.plants[0]?.Bukrs ?? '', ld = g.Land1 || f.land1; let list = await fetchRateSrcDtl(g.Matnr, bk, ld); if (list.some((r) => r.RateSrc.trim().toUpperCase() === 'BASE')) list = withWindowBase(list, await fetchBasePrcDet(g.Matnr, bk, ld), win.from, win.to); if (live) setDtl((x) => ({ ...x, [dKey(g)]: list })); } catch (x) { if (live) setDtl((y) => ({ ...y, [dKey(g)]: { error: errorText(x) } })); }
      try { const bk2 = g.plants[0]?.Bukrs ?? '', ld2 = g.Land1 || f.land1; const mv = basePrcBreakup(basePrcInWindow(await fetchBasePrcDet(g.Matnr, bk2, ld2, {}, 'MIRO'), win.from, win.to)).avg; if (live) setMiro((x) => ({ ...x, [dKey(g)]: mv })); } catch (x) { if (live) setMiro((y) => ({ ...y, [dKey(g)]: { error: errorText(x) } })); }
      try { const b = overallFrt(await fetchFrtPlants(g.Matnr, g.Land1 || f.land1, win.from, win.to)); if (live) setFrt((x) => ({ ...x, [dKey(g)]: { total: b.total, n: b.n } })); } catch (x) { if (live) setFrt((y) => ({ ...y, [dKey(g)]: { error: errorText(x) } })); } } };
    for (let i = 0; i < 3; i++) void worker();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groups, retry]);
  const dtlError = Object.values(dtl).find((v): v is { error: string } => !Array.isArray(v));

  const dtlFailed = Object.values(dtl).filter((v) => !Array.isArray(v)).length;
  const dtlDone = Object.keys(dtl).length;
  const searched = useMemo(() => filterHistory(groups, q, cats).filter((g) => segment === 'ALL' || g.Segment === segment), [groups, q, cats, segment]);
  const segCounts = useMemo(() => ({ ALL: groups.length, 'Raw Material': groups.filter((g) => g.Segment === 'Raw Material').length, Perfume: groups.filter((g) => g.Segment === 'Perfume').length }), [groups]);
  // Column filters: one expression per column, on the same values the table shows.
  const [colF, setColF] = useState<ColFilters>({});
  const filtering = Object.values(colF).some((v) => v.trim());
  /** The values of one material's row, as the table shows them: the column filters and the Excel download read these. */
  const rowVals = (g: (typeof groups)[number]): Record<string, string | number | null | undefined> => {
    const dd = dtl[dKey(g)]; const rows2 = Array.isArray(dd) ? dd : null;
    const sel = rowSel[g.key]; const { basis: effBasis, mode: effMode } = effOf(g);
    const mp = !!g.MapOnly;
    const ab = rows2 && !mp ? avgBasePrice(rows2) : null; const lp = rows2 && !mp ? lastPrice(rows2, effMode) : null;
    const rate = mp ? g.AvgRate : effBasis === 'AVG' ? (ab ? ab.RatePc : null) : (lp ? lp.row.RatePc : null);
    const bu = rows2 && !mp ? historyBreakup(g.Matcat, rows2, prio, effMode) : null;
    const sv = saved[g.Matnr] ?? [];
    const spread = (f: (r: BudRateRow) => number) => (sv.length ? Math.max(...sv.map(f)) : null);
    return {
      material: stripZeros(g.Matnr), description: g.Maktx, uom: g.BaseUom, netQty: g.NetQty, netValue: lakh(g.NetValue), curr: g.Currency, avgRate: g.AvgRate, ctryValue: g.CtryValue,
      avgBaseMiro: (() => { const m = miro[dKey(g)]; return typeof m === 'number' ? m : null; })(), avgBase: ab ? ab.RatePc : null, lastPrice: lp ? lp.row.RatePc : null, lastSrc: lp ? lp.row.RateSrc : '', basis: mp ? 'Moving average price' : sel ? (sel.basis === 'AVG' ? 'Avg base price' : `Last ${sel.mode}`) : 'Global',
      projRate: rate, projValue: rate == null ? null : lakh(projectedValue(g.NetQty, rate)), cat: g.Matcat, segment: g.Segment, derived: mp ? g.AvgRate : bu ? bu.derived : null, freight: sv.length ? spread((r) => r.FrtTotal) : mp ? null : bu?.pick ? bu.pick.FrtTotal : null, landed: sv.length ? spread((r) => r.LandedRate) : mp ? g.AvgRate : bu?.pick ? landedRate(bu.pick.RatePc, bu.pick.FrtTotal, true) : null,
      frtTotal: mp ? null : ((x) => (x && 'total' in x ? x.total : null))(frt[dKey(g)]),
      rule: mp ? MAP_RULE : bu ? `${bu.rule} ${bu.steps.map((x) => x.k).join(' ')}` : '',
    };
  };
  const shown = filtering ? searched.filter((g) => rowMatches(rowVals(g), colF)) : searched;
  // Hidden columns (CSS on the column position), the saved layout and the Excel download.
  const [hidden, setHidden] = useState<string[]>([]);
  const [colMenu, setColMenu] = useState(false);
  const [layoutMsg, setLayoutMsg] = useState('');
  useEffect(() => { const h = readHistLayout(); if (h) setHidden(h); }, []);
  const toggleCol = (k: string) => { setLayoutMsg(''); setHidden((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k])); };
  const saveLayout = () => setLayoutMsg(writeHistLayout(hidden) ? 'Layout saved' : 'Could not save the layout in this browser');
  const resetLayout = () => { clearHistLayout(); setHidden([]); setLayoutMsg('Layout reset'); };
  const hideCss = HIST_COLS.filter((c) => hidden.includes(c.key)).map((c) => `#bm-hist-table thead tr > :nth-child(${c.idx}), #bm-hist-table tr.bm-row > :nth-child(${c.idx})`).join(',');
  const exportXlsx = () => {
    const list = shown.map((g) => rowVals(g));
    const X = (header: string, key: string, dp?: number, width?: number): XCol => ({ header, width, dp, get: (i) => { const v = list[i][key]; return v === undefined || v === null ? null : dp !== undefined ? Number(v) : String(v); } });
    const all: Record<string, XCol> = {
      description: X('Description', 'description', undefined, 32), uom: X('UOM', 'uom'), netQty: X('Net Qty', 'netQty', 3), netValue: X('Net Value (Lakhs)', 'netValue', 3), curr: X('Curr', 'curr'),
      avgRate: X('Avg Rate', 'avgRate', 3), ctryValue: X('Country Total', 'ctryValue', 2), avgBase: X('Avg Base Price (MIGO)', 'avgBase', 3), avgBaseMiro: X('Avg Base Price (MIRO)', 'avgBaseMiro', 3), lastPrice: X('Last Price', 'lastPrice', 3), basis: X('Rate basis', 'basis'),
      projRate: X('Proj Rate', 'projRate', 3), projValue: X('Proj Value (Lakhs)', 'projValue', 3), cat: X('Cat', 'cat'), segment: X('Segment', 'segment'), derived: X('Derived Rate', 'derived', 3),
      freight: X('Freight', 'freight', 3), landed: X('Landed Rate', 'landed', 3), frtTotal: X('Delivery Charges', 'frtTotal', 3), rule: X('Rule & breakup', 'rule', undefined, 50),
    };
    const cols = [X('Material', 'material', undefined, 14), ...HIST_COLS.filter((c) => !hidden.includes(c.key)).map((c) => all[c.key])];
    void exportTable({ fmt: 'xlsx', name: `Budget history ${f.land1} ${f.gjahr}`, cols, count: list.length, extraParams: [['Country', f.land1], ['Year', f.gjahr], ['History window', `${win.from} to ${win.to}`], ['Segment', segment], ['Delivery Charges', 'Freight total of the freight breakup (FrtDtlSet), per unit']] });
  };
  /** Rate source & freight details drawer of a material, focused on the price row clicked ('' = the rate taken). */
  const openSrc = (g: (typeof groups)[number], focus: string) => {
    const dd = dtl[dKey(g)]; const list = Array.isArray(dd) ? dd : [];
    const bu = g.MapOnly ? null : historyBreakup(g.Matcat, list, prio, effOf(g).mode);
    setSrcDrawer({
      matnr: g.Matnr, maktx: g.Maktx, land1: g.Land1 || f.land1, bukrs: g.plants[0]?.Bukrs || '1000', mtart: g.Mtart, uom: g.BaseUom, histFrom: win.from, histTo: win.to,
      rows: g.MapOnly ? [] : list, focus, pick: bu?.pick ?? null, rule: g.MapOnly ? MAP_RULE : bu?.rule ?? '', map: g.MapOnly ? g.AvgRate : null,
    });
  };
  const counts = useMemo(() => { const c = { A: 0, B: 0, C: 0 }; for (const g of groups) if (g.Matcat in c) c[g.Matcat as 'A']++; return c; }, [groups]);
  const num = (k: keyof HistoryFilter) => (v: string) => set(k, v);

  return (
    <div className="flex flex-col gap-3">
      <Panel title="Filters" tone="accent">
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7" onSubmit={(e) => { e.preventDefault(); void load(); }}>
          <Field label="Country" error={errs.land1}>{(id) => <select id={id} className={cx(inputCls, errs.land1 && 'border-bad')} value={f.land1} onChange={(e) => set('land1', e.target.value)}>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</select>}</Field>
          <Field label="Year" error={errs.gjahr}>{(id) => <input id={id} className={cx(inputCls, errs.gjahr && 'border-bad')} inputMode="numeric" maxLength={4} value={f.gjahr} onChange={(e) => set('gjahr', e.target.value)} />}</Field>
          <Field label="From" error={errs.histFrom}>{(id) => <input id={id} type="date" className={cx(inputCls, errs.histFrom && 'border-bad')} value={f.histFrom} onChange={(e) => set('histFrom', e.target.value)} />}</Field>
          <Field label="To" error={errs.histTo}>{(id) => <input id={id} type="date" className={cx(inputCls, errs.histTo && 'border-bad')} value={f.histTo} onChange={(e) => set('histTo', e.target.value)} />}</Field>
          <Field label="Cat A ≥" error={errs.catAFrom}>{(id) => <input id={id} className={cx(inputCls, errs.catAFrom && 'border-bad')} inputMode="decimal" value={f.catAFrom} onChange={(e) => num('catAFrom')(e.target.value)} />}</Field>
          <Field label="Cat B ≥" error={errs.catBFrom}>{(id) => <input id={id} className={cx(inputCls, errs.catBFrom && 'border-bad')} inputMode="decimal" value={f.catBFrom} onChange={(e) => num('catBFrom')(e.target.value)} />}</Field>
          <fieldset className="sm:col-span-2 lg:col-span-4 xl:col-span-7">
            <legend className="mb-1 text-xs font-semibold">Material type <span className="font-normal text-muted">(none ticked = all types)</span></legend>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {MATERIAL_TYPES.map((t) => (
                <label key={t} className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={(f.mtart ?? []).includes(t)} onChange={(e) => set('mtart', e.target.checked ? [...(f.mtart ?? []), t] : (f.mtart ?? []).filter((x) => x !== t))} />{t}</label>
              ))}
            </div>
          </fieldset>
          <div className="flex items-end"><Button type="submit" variant="primary" disabled={loading}>{loading ? <Spinner /> : <Search size={14} />} Load History</Button></div>
        </form>
      </Panel>

      {error && <ErrorBox>{error}</ErrorBox>}
      {genErr && <ErrorBox>{genErr}</ErrorBox>}
      {rows && rows.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-sunken px-3 py-2">
          <Button variant="primary" onClick={() => void generate()} disabled={genBusy}>{genBusy ? <Spinner /> : <Wand2 size={14} />} Generate Draft Rates (all)</Button>
          <Button onClick={() => void generate(picked)} disabled={genBusy || !picked.length}>{genBusy ? <Spinner /> : <Wand2 size={14} />} Generate for selected ({picked.length})</Button>
          <span className="text-xs text-muted">Saves a draft rate (status D) for every material of this history, or only for the ticked materials; you edit and submit them in Rates & Edit.</span>
          <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); const want = csvList(pasteList); const have = new Map(groups.map((g) => [stripZeros(g.Matnr).toUpperCase(), g.Matnr])); const hit = want.map((w) => have.get(stripZeros(w).toUpperCase())).filter((x): x is string => !!x); const miss = want.filter((w) => !have.has(stripZeros(w).toUpperCase())); setPicked(Array.from(new Set([...picked, ...hit]))); setPasteMsg(`${hit.length} selected${miss.length ? `, not in this history: ${miss.join(', ')}` : ''}`); }}>
            <input aria-label="Select materials by number" className={`${inputCls} w-80`} placeholder="Paste material numbers to select" value={pasteList} onChange={(e) => setPasteList(e.target.value)} />
            <Button type="submit" size="sm" disabled={!pasteList.trim()}>Select</Button>
            {pasteMsg && <span className="text-xs text-muted">{pasteMsg}</span>}
          </form>
        </div>
      )}
      {rows && rows.length > 0 && (
        <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-panel px-3 py-2 shadow-card">
          <Field label="Projected rate basis (global)">{(id) => <select id={id} className={inputCls} value={basis} onChange={(e) => setBasis(e.target.value as RateBasis)}>{RATE_BASES.map((b) => <option key={b.v} value={b.v}>{b.label}</option>)}</select>}</Field>
          <Field label="Last purchase price from">{(id) => <select id={id} className={inputCls} value={lpMode} onChange={(e) => setLpMode(e.target.value as LastPriceMode)}>{LAST_PRICE_MODES.map((m) => <option key={m.v} value={m.v}>{m.label}</option>)}</select>}</Field>
          <fieldset className="pb-0.5"><legend className="mb-1 text-xs font-semibold">By category <span className="font-normal text-muted">(overrides the global basis)</span></legend>
            <div className="flex gap-2">{(['A', 'B', 'C'] as const).map((c) => (
              <label key={c} className="flex items-center gap-1 text-xs font-semibold"><CatBadge cat={c} />
                <select aria-label={`Rate basis of category ${c}`} className="h-9 rounded-xl border border-line bg-panel px-2 text-xs font-normal" value={catSel[c] ?? ''} onChange={(e) => setCatSel(c, e.target.value)}>
                  <option value="">Global</option><option value="AVG">Avg base price</option>{LAST_PRICE_MODES.map((m) => <option key={m.v} value={`L|${m.v}`}>Last: {m.label}</option>)}</select></label>
            ))}</div>
          </fieldset>
          <p className="max-w-xl pb-2 text-2xs text-muted">Proj Rate and Proj Value use this basis: SAP's weighted Avg base price (material + country) or the Last purchase price (latest Info record / Contract, in the order chosen; company code level). Each material can use its own basis in its Rate basis cell. The Last purchase price order is shared with Rates &amp; Edit.{dtlError && <span className="text-warn"> Avg base / last price could not be read: {dtlError.error}</span>}</p>
        </div>
      )}
      {rows && rows.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatTile label="Materials" value={groups.length} sub={`${rows.length} plant rows`} tone="accent" />
          <StatTile label="Category A" value={counts.A} sub="top value" tone="good" />
          <StatTile label="Category B" value={counts.B} sub="mid value" tone="warn" />
          <StatTile label="Category C" value={counts.C} sub="long tail" tone="bad" />
          <StatTile label="Raw Material" value={segCounts['Raw Material']} sub="excl. perfume" tone="accent" />
          <StatTile label="Perfume" value={segCounts.Perfume} sub="ROH · group 106" tone="sim" />
        </div>
      )}
      {rows && rows.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-panel px-3 py-2 shadow-card">
          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-2.5 top-2.5 text-faint" />
            <input aria-label="Filter by material" className={`${inputCls} w-72 pl-8`} placeholder="Material no. or description (comma for several)" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <SegmentChips value={segment} onChange={setSegment} counts={segCounts} />
          <div className="flex items-center gap-1.5" role="group" aria-label="Filter by category">
            <span className="text-xs font-semibold">Category</span>
            {(['A', 'B', 'C'] as const).map((c) => (
              <button key={c} type="button" aria-pressed={cats.includes(c)} onClick={() => setCats((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))}
                className={cx('rounded-full px-3 py-1 text-xs font-semibold ring-1', cats.includes(c) ? 'bg-accent text-white ring-accent' : 'bg-panel text-ink ring-line')}>{c} ({counts[c]})</button>
            ))}
          </div>
          <span className="text-xs text-muted">{shown.length} of {groups.length} materials</span>
          <div className="relative ml-auto flex items-center gap-2">
            {layoutMsg && <span className="text-xs text-muted" role="status">{layoutMsg}</span>}
            <Button size="sm" variant="ghost" onClick={() => setColMenu((v) => !v)} aria-expanded={colMenu}><SlidersHorizontal size={14} /> Columns{hidden.length ? ` (${hidden.length} hidden)` : ''}</Button>
            <Button size="sm" variant="ghost" onClick={exportXlsx}><FileSpreadsheet size={14} /> Excel</Button>
            {colMenu && (
              <div className="absolute right-0 top-9 z-30 w-64 rounded-xl border border-line bg-panel p-3 shadow-pop" role="dialog" aria-label="Columns">
                <p className="mb-1 text-xs font-semibold">Show columns</p>
                <div className="max-h-64 overflow-auto">{HIST_COLS.map((c) => <label key={c.key} className="flex items-center gap-2 py-0.5 text-xs"><input type="checkbox" checked={!hidden.includes(c.key)} onChange={() => toggleCol(c.key)} />{c.label}</label>)}</div>
                <div className="mt-2 flex flex-wrap gap-2 border-t border-line pt-2">
                  <Button size="sm" variant="primary" onClick={saveLayout}>Save layout</Button><Button size="sm" onClick={resetLayout}>Reset</Button><Button size="sm" variant="ghost" onClick={() => setColMenu(false)}>Close</Button>
                </div>
                <p className="mt-1 text-2xs text-muted">The saved layout is kept in this browser and applied every time this tab opens.</p>
              </div>
            )}
          </div>{filtering && <button type="button" className="text-xs font-semibold text-accent underline" onClick={() => setColF({})}>Clear column filters</button>}
          {dtlDone === groups.length && dtlFailed > 0 && <span className="text-xs font-semibold text-bad" title={dtlError?.error}>{dtlFailed} price reads failed: {dtlError?.error} <button type="button" className="underline" onClick={() => setRetry((n) => n + 1)}>Retry</button></span>}
          {dtlDone < groups.length && <span className="text-xs text-muted">Reading prices: {dtlDone} / {groups.length}</span>}
          {(q || cats.length > 0) && <button type="button" className="text-xs font-semibold text-accent underline" onClick={() => { setQ(''); setCats([]); }}>Clear filters</button>}
        </div>
      )}
      {rows && rows.length === 0 && !error && <Panel><p className="py-6 text-center text-sm text-muted">{NO_RECORDS}</p></Panel>}

      {(loading || (rows && rows.length > 0)) && (
        <Panel bodyClass="p-0">
          <div className="max-h-[65vh] overflow-auto">
            {hideCss && <style>{`${hideCss}{display:none}`}</style>}
            <table id="bm-hist-table" className="w-full border-collapse">
              <thead className="bm-thead sticky top-0 z-10">
                <tr><th className={th}><input type="checkbox" aria-label="Select all shown materials" checked={shown.length > 0 && shown.every((g) => picked.includes(g.Matnr))} onChange={(e) => setPicked(e.target.checked ? Array.from(new Set([...picked, ...shown.map((g) => g.Matnr)])) : picked.filter((m) => !shown.some((g) => g.Matnr === m)))} /></th><th className={th} /><th className={th}>Material</th><th className={th}>Description</th><th className={th}>UOM</th>
                  <th className={cx(th, 'text-right')}>Net Qty</th><th className={cx(th, 'text-right')}>Net Value (Lakhs)</th><th className={th}>Curr</th><th className={cx(th, 'text-right')}>Avg Rate</th><th className={cx(th, 'text-right')}>Country Total</th><th className={cx(th, 'text-right')} title="Weighted average on the goods receipts (MIGO) posted in the range: GR value / GR quantity">Avg Base Price (MIGO)</th><th className={cx(th, 'text-right')} title="Weighted average on the invoices (MIRO) posted in the range: invoiced amount / invoiced quantity, credit memos negative">Avg Base Price (MIRO)</th><th className={th}>Last Price</th><th className={th}>Rate basis</th><th className={cx(th, 'text-right')}>Proj Rate</th><th className={cx(th, 'text-right')}>Proj Value (Lakhs)</th><th className={th}>Cat</th><th className={th}>Segment</th><th className={cx(th, 'text-right')}>Derived Rate</th><th className={cx(th, 'text-right')}>Freight</th><th className={cx(th, 'text-right')}>Landed Rate</th><th className={cx(th, 'text-right')} title="Freight total of the material in the country over the history window (FrtDtlSet), the same figure as the Freight breakup dialog">Delivery Charges</th><th className={th}>Rule &amp; breakup</th></tr>
                <FilterRow filters={colF} setFilters={setColF} cols={[{ key: 'x00', off: true }, { key: 'x0', off: true }, ...['material', 'description', 'uom', 'netQty', 'netValue', 'curr', 'avgRate', 'ctryValue', 'avgBase', 'avgBaseMiro', 'lastPrice'].map((key) => ({ key })), { key: 'basis' }, ...['projRate', 'projValue', 'cat', 'segment', 'derived', 'freight', 'landed', 'frtTotal', 'rule'].map((key) => ({ key }))]} />
              </thead>
              {loading ? <SkeletonRows cols={22} /> : (
                <tbody>
                  {shown.map((g) => {
                    const isOpen = open === g.key;
                    return (
                      <Fragment key={g.key}>
                        <tr className="bm-row cursor-pointer border-b border-line/60" onClick={() => setOpen(isOpen ? '' : g.key)} aria-expanded={isOpen}>
                          <td className={td} onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${stripZeros(g.Matnr)}`} checked={picked.includes(g.Matnr)} onChange={(e) => setPicked(e.target.checked ? [...picked, g.Matnr] : picked.filter((m) => m !== g.Matnr))} /></td>
                          <td className={td}>{isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</td>
                          <td className={cx(td, 'num')}>{stripZeros(g.Matnr)}</td><td className={td}>{g.Maktx}</td><td className={td}>{g.BaseUom || '—'}</td>
                          <td className={cx(td, 'num text-right')}>{fmtNum(g.NetQty, 3)}</td><td className={cx(td, 'num text-right')}>{fmtNum(lakh(g.NetValue), 3)}</td><td className={td}>{g.Currency || '—'}</td>
                          <td className={cx(td, 'num text-right')} title={g.MapOnly ? 'Moving average price (MBEW): not bought in the history window, consumed (261)' : undefined}>{fmtNum(g.AvgRate, 3)}{g.MapOnly && <span className="ml-1 rounded bg-sim/15 px-1 text-[10px] font-semibold text-sim">MAP</span>}</td><td className={cx(td, 'num text-right')}>{fmtNum(g.CtryValue, 2)}</td>{(() => {
                            const dd = dtl[dKey(g)]; const rows2 = Array.isArray(dd) ? dd : null;
                            const sel = rowSel[g.key]; const { basis: effBasis, mode: effMode } = effOf(g);
                            const mp = !!g.MapOnly;
                            const ab = rows2 && !mp ? avgBasePrice(rows2) : null; const lp = rows2 && !mp ? lastPrice(rows2, effMode) : null;
                            const dash = !dd ? '…' : !rows2 ? 'n/a' : null;
                            const rate = mp ? g.AvgRate : effBasis === 'AVG' ? (ab ? ab.RatePc : null) : (lp ? lp.row.RatePc : null);
                            const val = effBasis === 'AVG' ? 'AVG' : `L|${effMode}`;
                            return <>
                              <td className={cx(td, 'num text-right')} title={!rows2 && dd ? (dd as { error: string }).error : ab ? `Weighted average base price, valid from ${showDate(ab.ValidFrom)}` : undefined}>{dash ?? (ab ? fmtNum(ab.RatePc, 3) : '—')}</td>
                              {(() => { const m = miro[dKey(g)]; return <td className={cx(td, 'num text-right')} title={m !== undefined && typeof m === 'object' && m ? m.error : 'Weighted average on the invoices (MIRO) posted in the history window'}>{mp ? '—' : m === undefined ? '…' : m === null ? '—' : typeof m === 'object' ? 'n/a' : fmtNum(m, 3)}</td>; })()}
                              <td className={td}>{dash ?? (lp ? <span className="inline-flex items-center gap-1.5" title={`${lp.row.Vendor ? `${lp.row.Vendor} ${lp.row.Vendname} — ` : ''}valid from ${showDate(lp.row.ValidFrom)}`}><span className="num font-semibold">{fmtNum(lp.row.RatePc, 3)}</span><SourceChip src={lp.row.RateSrc} /></span> : '—')}</td>
                              {mp ? <td className={td}><span className="text-2xs font-semibold text-sim" title={MAP_RULE}>Moving avg</span></td> : <td className={td} onClick={(e) => e.stopPropagation()}>
                                <select aria-label="Rate basis of this material" className="rounded border border-line bg-panel px-1 py-0.5 text-2xs" value={sel ? val : ''}
                                  onChange={(e) => { const v = e.target.value; setRowSel((x) => { const { [g.key]: _, ...rest } = x; if (!v) return rest; if (v === 'AVG') return { ...rest, [g.key]: { basis: 'AVG', mode: lpMode } }; return { ...rest, [g.key]: { basis: 'LAST', mode: v.split('|')[1] as LastPriceMode } }; }); }}>
                                  <option value="">Global</option><option value="AVG">Avg base price</option>
                                  {LAST_PRICE_MODES.map((m) => <option key={m.v} value={`L|${m.v}`}>Last: {m.label}</option>)}</select></td>}
                              {!dd ? <><td className={cx(td, 'text-right text-faint')}>…</td><td className={cx(td, 'text-right text-faint')}>…</td></>
                                : <><td className={cx(td, 'num text-right')}>{rate == null ? '—' : fmtNum(rate, 3)}</td><td className={cx(td, 'num text-right')}>{rate == null ? '—' : fmtNum(lakh(projectedValue(g.NetQty, rate)), 3)}</td></>}
                            </>; })()}
                          <td className={td}><CatBadge cat={g.Matcat} /></td><td className={td}><SegmentBadge segment={g.Segment} /></td>
                          {(() => {
                            if (!Array.isArray(dtl[dKey(g)])) return <><td className={cx(td, 'text-right text-faint')}>…</td><td className={td} /><td className={td} /><td className={cx(td, 'text-right text-faint')}>…</td><td className={td}><span className="text-faint">…</span></td></>;
                            if (g.MapOnly) {
                              const sv = saved[g.Matnr] ?? [];
                              const one = (f: (r: BudRateRow) => number) => { const v = Array.from(new Set(sv.map(f))); return v.length === 1 ? fmtNum(v[0], 3) : v.length ? `${fmtNum(Math.min(...v), 3)} – ${fmtNum(Math.max(...v), 3)}` : null; };
                              return <><td className={cx(td, 'num text-right font-semibold')}>{fmtNum(g.AvgRate, 3)}</td><td className={cx(td, 'num text-right')} title="The moving average price includes the delivery costs">{one((r) => r.FrtTotal) ?? '—'}</td><td className={cx(td, 'num text-right font-semibold')}>{one((r) => r.LandedRate) ?? fmtNum(g.AvgRate, 3)}</td><td className={cx(td, 'num text-right text-faint')}>—</td>
                                <td className="min-w-64 px-2 py-1.5 text-2xs"><div className="font-semibold">{MAP_RULE}</div><div className="num text-muted">Moving average price {fmtNum(g.AvgRate, 3)}</div></td></>;
                            }
                            const bu = historyBreakup(g.Matcat, dtl[dKey(g)] as BudRateSrcDtlRow[], prio, effOf(g).mode);
                            return <><td className={cx(td, 'num text-right font-semibold')}>{bu.derived == null ? '—' : fmtNum(bu.derived, 3)}</td>{(() => {
                              const sv = saved[g.Matnr] ?? [];
                              const one = (f: (r: BudRateRow) => number) => { const v = Array.from(new Set(sv.map(f))); return v.length === 0 ? '—' : v.length === 1 ? fmtNum(v[0], 3) : `${fmtNum(Math.min(...v), 3)} – ${fmtNum(Math.max(...v), 3)}`; };
                              if (sv.length) { const lines = sv.flatMap((r) => r.FrtLines); const t = lines.length ? `Freight line items: ${freightText(sv[0].FrtLines)}` : undefined; return <><td className={cx(td, 'num text-right')} title={t}>{one((r) => r.FrtTotal)}</td><td className={cx(td, 'num text-right font-semibold')}>{one((r) => r.LandedRate)}</td></>; }
                              // No saved rate yet: the freight of the source the rule picked (marked *).
                              const pk = bu.pick; const t = pk ? (pk.FrtLines.length ? `From ${pk.RateSrc}: ${freightText(pk.FrtLines)}` : `From ${pk.RateSrc}: no freight`) : undefined;
                              return <><td className={cx(td, 'num text-right')} title={t}>{pk ? `${fmtNum(pk.FrtTotal, 3)}*` : '—'}</td><td className={cx(td, 'num text-right font-semibold')} title={t}>{pk ? `${fmtNum(landedRate(pk.RatePc, pk.FrtTotal, true), 3)}*` : '—'}</td></>;
                            })()}
                              {(() => { const fz = frt[dKey(g)]; return <td className={cx(td, 'num text-right font-semibold')} title={fz && 'error' in fz ? fz.error : fz ? `Sum of ${fz.n} freight condition type${fz.n === 1 ? '' : 's'}` : undefined}>{!fz ? '…' : 'error' in fz ? 'n/a' : fmtNum(fz.total, 3)}</td>; })()}
                              <td className="min-w-64 px-2 py-1.5 text-2xs"><div className="font-semibold">{bu.rule}</div><div className="num text-muted">{bu.steps.map((x) => `${x.k} ${fmtNum(x.v, 3)}`).join(' · ')}</div></td></>;
                          })()}
                        </tr>
                        {isOpen && (
                          <tr className="border-b border-line bg-bg">
                            <td colSpan={23} className="px-4 py-3">
                              <p className="mb-2 text-xs font-semibold">{stripZeros(g.Matnr)} — {g.Maktx} — by plant</p>
                              <table className="w-full max-w-4xl border-collapse">
                                <thead><tr><th className={th}>Plant</th><th className={th}>UOM</th><th className={cx(th, 'text-right')}>Net Qty</th><th className={cx(th, 'text-right')}>Net Value (Lakhs)</th><th className={th}>Curr</th><th className={cx(th, 'text-right')}>Avg Rate</th></tr></thead>
                                <tbody>
                                  {g.plants.map((p) => (
                                    <tr key={plantKey(g.key, p)} className="border-b border-line/60">
                                      <td className={td}>{p.Werks}</td><td className={td}>{p.BaseUom}</td>
                                      <td className={cx(td, 'num text-right')}>{fmtNum(p.NetQty, 3)}</td><td className={cx(td, 'num text-right')}>{fmtNum(lakh(p.NetValue), 3)}</td><td className={td}>{p.Currency}</td><td className={cx(td, 'num text-right')}>{fmtNum(p.AvgRate, 3)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              <div className="mb-1 mt-3 flex flex-wrap items-center gap-3">
                                <p className="text-xs font-semibold">Prices — BudRateSrcDtlSet <span className="font-normal text-muted">(avg base price: material + country; Info record / Contract: material + company code)</span></p>
                                <Button size="sm" onClick={() => setBreakup({ matnr: g.Matnr, bukrs: g.plants[0]?.Bukrs ?? '', land1: g.Land1 || f.land1, title: g.Maktx, from: win.from, to: win.to })}><BarChart3 size={13} /> Avg base price breakup</Button>
                                <Button size="sm" onClick={() => { const dd = dtl[dKey(g)]; const bu = Array.isArray(dd) ? historyBreakup(g.Matcat, dd, prio, effOf(g).mode) : null; setFrtBk({ matnr: g.Matnr, land1: g.Land1 || f.land1, histFrom: win.from, histTo: win.to, finalBasic: bu?.derived ?? null, title: g.Maktx }); }}><Truck size={13} /> Freight breakup</Button>
                                <Button size="sm" onClick={() => { const fx = frt[dKey(g)]; setFrtPl({ matnr: g.Matnr, land1: g.Land1 || f.land1, histFrom: win.from, histTo: win.to, overall: fx && 'total' in fx ? fx.total : null, title: g.Maktx }); }}><Truck size={13} /> Plant-wise delivery charges</Button>
                                <Button size="sm" variant="primary" onClick={() => openSrc(g, '')}><ListTree size={13} /> Source &amp; freight details</Button>
                              </div>
                              {g.MapOnly && <p className="mb-2 max-w-4xl rounded-lg border border-sim/30 bg-sim/[0.06] px-3 py-2 text-xs"><span className="font-semibold">Moving average price {fmtNum(g.AvgRate, 3)} {g.Currency}/{g.BaseUom}.</span> Not bought in the history window, consumed in process orders (261): procured quantity nil, no last purchase price, no avg base price; this price is the rate taken.</p>}
                              {(() => { const dd = dtl[dKey(g)];
                                if (g.MapOnly) return null;
                                if (!dd) return <Spinner />;
                                if (!Array.isArray(dd)) return <ErrorBox>{dd.error}</ErrorBox>;
                                if (!dd.length) return <p className="text-xs text-muted">{NO_RECORDS}</p>;
                                return (
                                  <table className="w-full max-w-4xl border-collapse">
                                    <thead><tr><th className={th}>Source</th><th className={th}>Cond</th><th className={th}>Vendor</th><th className={cx(th, 'text-right')}>Rate</th><th className={th}>Curr</th><th className={cx(th, 'text-right')}>Per</th><th className={th}>Valid</th><th className={cx(th, 'text-right')}>Rate/Pc</th><th className={th}>Freight line items</th><th className={cx(th, 'text-right')}>Freight</th><th className={cx(th, 'text-right')}>Landed</th></tr></thead>
                                    <tbody>{dd.map((x, j) => (
                                      <tr key={j} className="cursor-pointer border-b border-line/60 hover:bg-accent/[0.06]" title="Open the full calculation of this source and its freight" onClick={() => openSrc(g, x.RateSrc)}>
                                        <td className={td}><SourceChip src={x.RateSrc} /></td><td className={td}>{x.CondType || '—'}</td><td className={td}>{x.Vendor ? `${x.Vendor} ${x.Vendname}` : '—'}</td>
                                        <td className={cx(td, 'num text-right')}>{fmtNum(x.Rate, 2)}</td><td className={td}>{x.Currency}</td><td className={cx(td, 'num text-right')}>{x.PriceUnit || '—'} {x.CondUnit}</td>
                                        <td className={td}>{x.ValidFrom ? `${showDate(x.ValidFrom)} – ${showDate(x.ValidTo)}` : '—'}</td>
                                        <td className={cx(td, 'num text-right font-semibold text-accent')}>{fmtNum(x.RatePc, 2)}</td>
                                        <td className={cx(td, 'num')}>{x.FrtLines.length ? freightText(x.FrtLines) : '—'}</td><td className={cx(td, 'num text-right')}>{fmtNum(x.FrtTotal, 2)}</td><td className={cx(td, 'num text-right font-semibold')}>{fmtNum(x.LandedRate > 0 ? x.LandedRate : x.RatePc + x.FrtTotal, 2)} {x.LandedCurr}</td>
                                      </tr>))}</tbody>
                                  </table>
                                ); })()}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                  {!shown.length && <tr><td colSpan={23} className="px-3 py-8 text-center text-sm text-muted">No materials match the filter</td></tr>}
                </tbody>
              )}
            </table>
          </div>
        </Panel>
      )}
      <RateSourceDrawer target={srcDrawer} onClose={() => setSrcDrawer(null)} onOpenBase={srcDrawer ? () => setBreakup({ matnr: srcDrawer.matnr, bukrs: srcDrawer.bukrs, land1: srcDrawer.land1, title: srcDrawer.maktx, from: win.from, to: win.to }) : undefined} />
      {frtBk && <FreightBreakup {...frtBk} onClose={() => setFrtBk(null)} />}
      {frtPl && <FrtPlants {...frtPl} onClose={() => setFrtPl(null)} />}
      {breakup && <BasePriceBreakup {...breakup} onClose={() => setBreakup(null)} />}
    </div>
  );
}
