'use client';
/**
 * Freight analysis: the standard vs actual freight of BOM components (ROH, PKGN, VERP), per plant, for the PO lines of a
 * date range, with the variance highlighted and an alert rule chosen on screen. Read-only; nothing is written to SAP.
 * Data: lib/freight/analysisFetch.ts (RmPmRowSet for the components, FreightRowSet for the PO freight). The rule is applied
 * in the browser (lib/freight/analysis.ts), so changing it never calls SAP again.
 */
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Decimal from 'decimal.js';
import { AlertTriangle, BellRing, FileSpreadsheet, Play, Square } from 'lucide-react';
import PlanFrame from '../plan/PlanFrame';
import FreightMis from './FreightMis';
import FreightDocs from './FreightDocs';
import AiNarrateSlot from '../ai/AiNarrateSlot';
import { freightSpec } from '@/lib/ai/builders/screens';
import { MaterialPicker, PlantPicker } from '../Pickers';
import type { PlantsState } from '../FilterPanel';
import { Button, Card, Empty, Field, Pill, Segmented, Stat, cx, inputCls } from '../ui';
import type { MaterialRow, PlantRow } from '@/lib/sap/fields';
import { api } from '@/lib/client/api';
import { useRun } from '@/lib/client/useRun';
import { exportTable } from '@/lib/client/export';
import { MAX_MATERIALS } from '@/lib/query/schema';
import { fmtMs, fmtNum, fmtPct, fmtSigned } from '@/lib/format';
import { toDay } from '@/lib/wac/dates';
import {
  DEFAULT_RULE, FREIGHT_TYPES, applyBasis, breachesLine, hasPostings, filterPurchOrgs, materialWeighted, materialWeightedSheet, sortMaterials, groupPoLines, postings, postingsSheet, FREIGHT_TYPE_LABEL, RULE_OPTIONS, ALL_DATES, analyseFreight, analysisTotals, breaches, freightAnalysisSheet, linesOutsideRange, poLines, poLinesSheet, ruleText, sortAnalysis, sortPoLines,
  partiesOf, partiesText, plantCompare, plantCompareSheet,
  type Basis, type FreightType, type PoLine, type Rule, type RuleKind,
} from '@/lib/freight/analysis';
import { loadStore, relativeOffsets, removeVariant, saveStore, setDefaultVariant, upsertVariant, variantDates, type FreightVariant, type VariantStore, EMPTY_STORE } from '@/lib/freight/variants';
import type { PoLineKey } from '@/lib/freight/poBreakup';
import { MIGO_COLS, fetchMigoMany, grDocsByLine, lineMigoText, lineMigoValues, migoKey, poLineKey, usedMigoCols, type MigoRow } from '@/lib/freight/migo';
import { distKey, fetchDistances, lineDistances, lineKm, migoPairs, type Dist } from '@/lib/freight/distance';
import { fetchDeliveries, inTransitDays, poConfKey, type GoodsSupplier, type InboundDelivery } from '@/lib/freight/poConf';
import { DEFAULT_FREIGHT_DAYS, parsePurchOrgs, defaultInclFrt, freightDaysValue, fetchFreightAnalysis, selectionProblem, type AnalysisData, type AnalysisInput } from '@/lib/freight/analysisFetch';

// compact grid: tight padding, one line per row, header stays on top while the table scrolls
const th = 'sticky top-0 z-10 whitespace-nowrap bg-sunken px-2 py-1.5 text-left text-[10px] font-semibold tracking-wide text-muted';
const thN = `${th} text-right`;
const td = 'whitespace-nowrap px-2 py-1 align-middle';
const tdN = `${td} num whitespace-nowrap text-right`;
/** "+n" after the first value of a cell that holds several (the full list is in the cell's tooltip) */
const More = ({ n }: { n: number }) => (n > 0 ? <span className="ml-1 rounded bg-sunken px-1 font-sans text-[10px] font-semibold text-muted">+{n}</span> : null);
const inr = (v: Parameters<typeof fmtNum>[0]) => fmtNum(v, 4, 'INR');
const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return toDay(d); };

type Show = 'all' | 'alerts';
type View = 'component' | 'po' | 'lr' | 'posting' | 'material' | 'plant' | 'mis' | 'docs';
/** rows drawn at a time in the big tables: thousands of rows at once freeze the page; "Show more" adds the next batch (exports always hold every row) */
const PAGE_ROWS = 200;

// Literal check, so the build replaces it and drops every branch below when the flag is off (no new code or text in the bundle).
const FREIGHT_ALL_ITEMS = process.env.NEXT_PUBLIC_FREIGHT_ALL_ITEMS === 'true';
// The breakup drawer exists only when the flag is on.
const PoBreakupDrawer = process.env.NEXT_PUBLIC_FREIGHT_ALL_ITEMS === 'true' ? dynamic(() => import('./PoBreakupDrawer'), { ssr: false }) : null;
const FALLBACK_TEXT = 'This SAP service does not return the postings (Vgabe, Shkzg) yet; showing the lines as before.';
const NO_MAXDATE_TEXT = 'SAP does not return IsMaxDate, so the Max date basis is not available; all postings are summed.';

export default function FreightAnalysis() {
  const [materials, setMaterials] = useState<string[]>([]);
  const known = useRef(new Map<string, MaterialRow>());
  const [plantCodes, setPlantCodes] = useState<string[]>([]);
  const [plants, setPlants] = useState<PlantRow[]>([]);
  const [plantsLoading, setPlantsLoading] = useState(false);
  const [plantsErr, setPlantsErr] = useState('');
  const [types, setTypes] = useState<FreightType[]>([...FREIGHT_TYPES]);
  const [from, setFrom] = useState(daysAgo(89));
  const [to, setTo] = useState(daysAgo(0));
  const [freightDays, setFreightDays] = useState(String(DEFAULT_FREIGHT_DAYS));
  const [inclTouched, setInclTouched] = useState(false);
  const [inclPicked, setInclPicked] = useState(true);
  const [latestOnly, setLatestOnly] = useState(false);
  const [purchOrgText, setPurchOrgText] = useState('');
  const [touched, setTouched] = useState(false);
  const [ran, setRan] = useState<AnalysisInput | null>(null);
  const [step, setStep] = useState('');
  const [rule, setRule] = useState<Rule>(DEFAULT_RULE);
  // screen variants (saved selections), kept in this browser
  const [store, setStore] = useState<VariantStore>(EMPTY_STORE);
  const [variantName, setVariantName] = useState('');
  const applyVariant = useCallback((v: FreightVariant) => {
    const d = variantDates(v);
    setMaterials(v.materials); setPlantCodes(v.plants); setTypes(v.types as FreightType[]); setFrom(d.from); setTo(d.to); setFreightDays(v.freightDays);
    setInclTouched(true); setInclPicked(v.inclFrt); setLatestOnly(v.latestOnly); setPurchOrgText(v.purchOrgs); setRule(v.rule); setVariantName(v.name);
  }, []);
  useEffect(() => {
    const st = loadStore(); setStore(st);
    const d = st.variants.find((x) => x.name === st.defaultName);
    if (d) applyVariant(d);
  }, [applyVariant]);

  const loadPlants = useCallback(() => {
    setPlantsLoading(true);
    setPlantsErr('');
    api.plants().then((r) => setPlants(r.plants)).catch((e) => setPlantsErr(e.message)).finally(() => setPlantsLoading(false));
  }, []);
  useEffect(loadPlants, [loadPlants]);
  const plantsState: PlantsState = useMemo(() => ({ plants, loading: plantsLoading, error: plantsErr, reload: loadPlants }), [plants, plantsLoading, plantsErr, loadPlants]);

  const runner = useRun((signal: AbortSignal, input: AnalysisInput): Promise<AnalysisData> => fetchFreightAnalysis(input, signal, setStep));

  // Include freight: checked when both dates are filled, unchecked otherwise, until the person decides.
  const inclFrt = inclTouched ? inclPicked : defaultInclFrt({ from, to });
  const missing = selectionProblem({ materials, plants: plantCodes, types, range: { from, to }, freightDays, purchOrgs: parsePurchOrgs(purchOrgText) });
  const start = () => {
    setTouched(true);
    if (missing || runner.status === 'running') return;
    const days = freightDaysValue(freightDays);
    setFreightDays(String(days));
    const info: AnalysisInput['info'] = {};
    for (const m of materials) { const k = known.current.get(m); if (k) info[m] = { text: k.Maktx, mtart: k.Mtart }; }
    const input: AnalysisInput = { materials, info, plants: plantCodes, types, range: { from, to }, inclFrt, latestOnly, freightDays: days, purchOrgs: parsePurchOrgs(purchOrgText) };
    setRan(input);
    void runner.run(input);
  };
  const toggleType = (t: FreightType) => setTypes((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]));
  const ruleInfo = RULE_OPTIONS.find((o) => o.value === rule.kind)!;

  return (
    <PlanFrame active="freight-analysis">
      <div>
        <h1 className="text-lg font-semibold">Freight analysis</h1>
        <p className="text-xs text-muted">Standard vs actual freight of the BOM components, plant wise, in INR per unit. Only raw and packing materials (ROH, PKGN, VERP). Variance is highlighted and the alert rule is yours to choose.</p>
      </div>

      <Card title="Selection" bodyClass="flex flex-col gap-3">
        <div className="grid gap-3 lg:grid-cols-2">
          <Field label="Materials (comma / space separated)" hint={`Optional, up to ${MAX_MATERIALS}. Leave empty to analyse every component of the chosen plant.`} error={touched && !materials.length && !plantCodes.length ? missing : undefined}>
            {(id) => <MaterialPicker id={id} values={materials} onChange={setMaterials} max={MAX_MATERIALS} types={types} known={known} invalid={touched && !materials.length && !plantCodes.length} />}
          </Field>
          <Field label="Plants" hint={materials.length ? 'Optional when materials are entered.' : 'Required unless a material is entered.'}>
            {(id) => <PlantPicker id={id} values={plantCodes} onChange={setPlantCodes} state={plantsState} invalid={touched && !materials.length && !plantCodes.length} />}
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="MIGO from date" hint="goods receipt posting date">{(id) => <input id={id} type="date" className={inputCls} value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />}</Field>
          <Field label="MIGO to date">{(id) => <input id={id} type="date" className={inputCls} value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />}</Field>
          <Field label="Freight look-back (days)" hint="not used: SAP reads the MIGO dates above (only a run without dates falls back to this)">
            {(id) => <input id={id} inputMode="numeric" className={inputCls} disabled value={freightDays} onChange={(e) => setFreightDays(e.target.value.replace(/\D/g, ''))} onBlur={() => setFreightDays(String(freightDaysValue(freightDays || DEFAULT_FREIGHT_DAYS)))} />}
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={inclFrt} onChange={(e) => { setInclTouched(true); setInclPicked(e.target.checked); }} /> Include freight</label>
          <label className="flex items-center gap-2 self-end pb-2 text-sm" title={FREIGHT_ALL_ITEMS ? 'Only the latest PO date of each material, plant and freight condition. Applied here, no new SAP call.' : 'Only the latest PO line of each material is read. Leave unticked to analyse every PO line of the range.'}><input type="checkbox" checked={latestOnly} onChange={(e) => setLatestOnly(e.target.checked)} /> Latest only</label>
          <Field label="Purchase organisation(s)" hint="Optional: only the POs of these purchasing organisations, e.g. 1000, 2000">
            {(id) => <input id={id} className={inputCls} value={purchOrgText} placeholder="all" onChange={(e) => setPurchOrgText(e.target.value.toUpperCase())} />}
          </Field>
          <div className="sm:col-span-2 lg:col-span-4">
            <span className="mb-1 block text-xs font-semibold text-muted">Material types</span>
            <div className="flex flex-wrap gap-3 pt-1">
              {FREIGHT_TYPES.map((t) => (
                <label key={t} className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={types.includes(t)} onChange={() => toggleType(t)} /> {FREIGHT_TYPE_LABEL[t]}</label>
              ))}
            </div>
          </div>
        </div>
        <VariantBar store={store} name={variantName} setName={setVariantName}
          onApply={(n) => { const v = store.variants.find((x) => x.name === n); if (v) applyVariant(v); else setVariantName(''); }}
          onSave={(name, relative) => {
            const off = relativeOffsets(from, to);
            const v: FreightVariant = { name, materials, plants: plantCodes, types, from, to, relative, fromDaysAgo: off.fromDaysAgo, toDaysAgo: off.toDaysAgo, freightDays, inclFrt, latestOnly, purchOrgs: purchOrgText, rule, savedAt: new Date().toISOString() };
            const n = upsertVariant(store, v); setStore(n); saveStore(n); setVariantName(name.trim());
          }}
          onDelete={(n) => { const x = removeVariant(store, n); setStore(x); saveStore(x); setVariantName(''); }}
          onDefault={(n) => { const x = setDefaultVariant(store, store.defaultName === n ? '' : n); setStore(x); saveStore(x); }} />
        {touched && missing && <p role="alert" className="text-xs font-semibold text-bad">{missing}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="run" onClick={start} disabled={runner.status === 'running'}><Play size={14} /> Execute</Button>
          {runner.status === 'running' && <Button type="button" variant="ghost" onClick={runner.cancel}><Square size={14} /> Cancel ({fmtMs(runner.elapsed)})</Button>}
          <span className="text-xs text-faint">{runner.status === 'running' ? step : 'A plant, or materials, or both. Every PO freight line of the date range is read per plant.'}</span>
        </div>
      </Card>

      <Card title={<span className="inline-flex items-center gap-1.5"><BellRing size={15} /> Alert rule</span>} bodyClass="flex flex-col gap-2">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Rule" className="min-w-[22rem] flex-1">
            {(id) => (
              <select id={id} className={inputCls} value={rule.kind} onChange={(e) => setRule((r) => ({ ...r, kind: e.target.value as RuleKind }))}>
                {RULE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            )}
          </Field>
          {ruleInfo.needsThreshold && (
            <Field label={`X (${ruleInfo.unit})`} className="w-32">
              {(id) => <input id={id} inputMode="decimal" className={inputCls} value={rule.threshold} onChange={(e) => setRule((r) => ({ ...r, threshold: e.target.value }))} />}
            </Field>
          )}
        </div>
        <p className="text-xs text-muted">{ruleInfo.hint} Applied on screen to the loaded rows; changing it does not call SAP again.</p>
      </Card>

      {runner.status === 'error' && runner.error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-bad/40 bg-bad/[0.06] px-3 py-2 text-sm">
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-bad" /><span className="min-w-0 break-words">{runner.error.message}</span>
        </div>
      )}
      {runner.status === 'running' && !runner.data && <p className="text-sm text-muted">{step || 'Working…'} {fmtMs(runner.elapsed)}</p>}
      {runner.data && ran && <Results data={runner.data} ran={ran} rule={rule} latestOnly={latestOnly} stale={runner.status === 'running'} />}
      {runner.status === 'idle' && <Empty title="No analysis yet">Pick materials (ROH, PKGN, VERP) or plants, set the MIGO date range, then choose Execute.</Empty>}
    </PlanFrame>
  );
}

function Results({ data, ran, rule, latestOnly, stale }: { data: AnalysisData; ran: AnalysisInput; rule: Rule; latestOnly: boolean; stale: boolean }) {
  const [show, setShow] = useState<Show>('all');
  const [plant, setPlant] = useState('');
  const [q, setQ] = useState('');
  const [view, setView] = useState<View>('component');
  const [limit, setLimit] = useState(PAGE_ROWS);
  // By LR date: the lorry-receipt date range asked for (empty = every LR date) and whether lines without an LR date are listed too
  const [lrFrom, setLrFrom] = useState('');
  const [lrTo, setLrTo] = useState('');
  const [lrBlank, setLrBlank] = useState(false);
  // The date range of the run hides PO lines SAP returned outside it; the person can look at all of them.
  const [allDates, setAllDates] = useState(false);
  const range = allDates ? ALL_DATES : ran.range;
  // All postings (AllItems): Basis and Latest only are applied here, in the browser (no SAP request); the PO lines are then summed per line,
  // so analyseFreight / poLines work on the same one-row-per-line shape as before. Without the flag the rows are used exactly as SAP sent them.
  const [basis, setBasis] = useState<Basis>('all');
  const [openLine, setOpenLine] = useState<PoLineKey | null>(null);
  const closeLine = useCallback(() => setOpenLine(null), []);
  // Purchase organisation: SAP got it as a filter; when the rows carry Ekorg the same choice is applied here as well
  const scoped = useMemo(() => filterPurchOrgs(data.freight, ran.purchOrgs ?? []), [data.freight, ran.purchOrgs]);
  // The rows are POSTINGS (Vgabe 1 standard, 2 / 3 actual): summed per PO + line + condition into ONE row with the standard and the actual side together, net of
  // debit and credit. This does not need IsMaxDate; only the Max date basis and the Latest only choice do.
  const posting = useMemo(() => hasPostings(scoped), [scoped]);
  const based = useMemo(() => (FREIGHT_ALL_ITEMS && posting ? applyBasis(scoped, { basis, latestOnly }) : null), [posting, scoped, basis, latestOnly]);
  const fallback = FREIGHT_ALL_ITEMS && scoped.length > 0 && !posting;
  const enhanced = FREIGHT_ALL_ITEMS && posting;
  const basisOk = !!based && !based.fallback;
  const freightRows = useMemo(() => (posting ? groupPoLines(based ? based.rows : scoped) : scoped), [posting, based, scoped]);
  const analysed = useMemo(() => analyseFreight(data.components, freightRows, range), [data.components, freightRows, range]);
  const plantList = useMemo(() => Array.from(new Set(analysed.map((r) => r.plant))).sort(), [analysed]);
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = analysed.filter((r) => (!plant || r.plant === plant) && (show === 'all' || breaches(r, rule)) && (!t || `${r.material} ${r.text}`.toLowerCase().includes(t)));
    return sortAnalysis(list, rule);
  }, [analysed, plant, show, q, rule]);
  const totals = useMemo(() => analysisTotals(analysed, rule), [analysed, rule]);
  // Purchase order wise: one row per PO freight line of the components, same range, same rule, same filters.
  const allPo = useMemo(() => poLines(data.components, freightRows, range), [data.components, freightRows, range]);
  const allPostings = useMemo(() => (enhanced && based ? postings(data.components, based.rows, range) : []), [enhanced, based, data.components, range]);
  const postingRows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return allPostings.filter((r) => (!plant || r.plant === plant) && (!t || `${r.material} ${r.text} ${r.po}`.toLowerCase().includes(t)));
  }, [allPostings, plant, q]);
  const textOf = (material: string) => data.components.find((c) => c.material === material)?.text ?? '';
  const poRows = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = allPo.filter((r) => (!plant || r.plant === plant) && (show === 'all' || breachesLine(r, rule)) && (!t || `${r.material} ${r.text} ${r.po}`.toLowerCase().includes(t)));
    return sortPoLines(list, rule);
  }, [allPo, plant, show, q, rule]);
  // PO view: MIGO details (MigoDtlSet) of the goods-receipt documents of the PO lines shown, read in batches and kept for the session of the results
  const grByLine = useMemo(() => (enhanced ? grDocsByLine(scoped) : new Map<string, { doc: string; year: string }[]>()), [enhanced, scoped]);
  const [migo, setMigo] = useState<Map<string, MigoRow>>(new Map());
  const [migoState, setMigoState] = useState<{ asked: number; done: number; error: string }>({ asked: 0, done: 0, error: '' });
  const migoAsked = useRef<Set<string>>(new Set());
  useEffect(() => { migoAsked.current = new Set(); setMigo(new Map()); setMigoState({ asked: 0, done: 0, error: '' }); }, [data]);
  useEffect(() => setLimit(PAGE_ROWS), [view, plant, q, show, data]);
  const poView = view === 'po' || view === 'lr';
  const docsOfRows = (list: { plant: string; material: string; po: string; line: string }[]) => list.flatMap((r) => grByLine.get(poLineKey(r.plant, r.material, r.po, r.line)) ?? []);
  // PO view: only the rows on screen are looked up; By LR date needs every line's LR date to filter and order, so it reads all of them (in batches, progressively)
  const poDocs = useMemo(() => (view === 'lr' ? docsOfRows(poRows) : view === 'po' ? docsOfRows(poRows.slice(0, limit)) : []), [view, poRows, grByLine, limit]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const missing = poDocs.filter((d) => !migoAsked.current.has(migoKey(d.doc, d.year)));
    if (!missing.length) return;
    const ac = new AbortController();
    setMigoState({ asked: missing.length, done: 0, error: '' });
    void fetchMigoMany(missing, {
      signal: ac.signal,
      onPart: (part, asked) => {
        if (ac.signal.aborted) return;
        for (const d of asked) migoAsked.current.add(migoKey(d.doc, d.year));
        if (part.size) setMigo((m) => { const n = new Map(m); for (const [k, v] of part) n.set(k, v); return n; });
        setMigoState((st) => ({ ...st, done: st.done + asked.length }));
      },
    }).catch((e: unknown) => { if (!ac.signal.aborted) setMigoState((st) => ({ ...st, error: e instanceof Error ? e.message : String(e) })); });
    return () => ac.abort();
  }, [poDocs]);
  const migoCols = useMemo(() => usedMigoCols([...migo.values()]), [migo]);
  // By LR date: the PO lines with the LR date(s) of their goods receipts (MIGO), in LR date order; the same columns as the PO view
  const lrCol = MIGO_COLS.find((c) => c.key === 'lrdt')!;
  const lrOf = useMemo(() => {
    const m = new Map<string, string>();
    if (view !== 'lr') return m;
    for (const r of poRows) { const v = lineMigoValues(grByLine.get(poLineKey(r.plant, r.material, r.po, r.line)), migo, lrCol).sort(); if (v.length) m.set(r.key, v[0]); }
    return m;
  }, [view, poRows, grByLine, migo, lrCol]);
  const lrRows = useMemo(() => {
    if (view !== 'lr') return [] as PoLine[];
    const list = poRows.filter((r) => { const d = lrOf.get(r.key); return d ? (!lrFrom || d >= lrFrom) && (!lrTo || d <= lrTo) : lrBlank; });
    return list.sort((a, b) => (lrOf.get(a.key) ?? '9999').localeCompare(lrOf.get(b.key) ?? '9999') || a.plant.localeCompare(b.plant) || a.po.localeCompare(b.po) || a.line.localeCompare(b.line));
  }, [view, poRows, lrOf, lrFrom, lrTo, lrBlank]);
  const lrTotals = useMemo(() => { const m = new Map<string, { n: number; amt: Decimal }>(); for (const r of lrRows) { const d = lrOf.get(r.key) ?? ''; const e = m.get(d) ?? { n: 0, amt: new Decimal(0) }; e.n++; e.amt = e.amt.plus(r.actualAmount); m.set(d, e); } return m; }, [lrRows, lrOf]);
  const poList = view === 'lr' ? lrRows : poRows;
  const shownRows = useMemo(() => poList.slice(0, limit), [poList, limit]);
  const shownDocs = useMemo(() => (poView ? docsOfRows(shownRows) : []), [poView, shownRows, grByLine]); // eslint-disable-line react-hooks/exhaustive-deps
  // PO view: road km between the MIGO From and To places (hub backend, OpenStreetMap, kept per pair); shown right after "To" (else after "From")
  const [dist, setDist] = useState<Map<string, Dist>>(new Map());
  const distRef = useRef(dist);
  distRef.current = dist;
  const [distError, setDistError] = useState('');
  useEffect(() => { setDist(new Map()); setDistError(''); }, [data]);
  const distAnchor = migoCols.some((c) => c.key === 'to') ? 'to' : migoCols.some((c) => c.key === 'from') ? 'from' : '';
  const distPairs = useMemo(() => (poView && enhanced && distAnchor ? migoPairs(shownDocs.map((d) => migo.get(migoKey(d.doc, d.year))).filter((x): x is MigoRow => !!x)) : []), [poView, enhanced, distAnchor, shownDocs, migo]);
  useEffect(() => {
    const ask = () => distPairs.filter((p) => { const v = distRef.current.get(distKey(p.from, p.to)); return !v || v.status === 'pending'; });
    if (!ask().length) return;
    const ac = new AbortController();
    void (async () => {
      for (let round = 0; round < 10 && !ac.signal.aborted; round++) {
        const missing = ask();
        if (!missing.length) return;
        try {
          for (let i = 0; i < missing.length && !ac.signal.aborted; i += 200) {
            const part = await fetchDistances(missing.slice(i, i + 200), ac.signal);
            if (!ac.signal.aborted) setDist((m) => { const n = new Map(m); for (const [k, v] of part) n.set(k, v); distRef.current = n; return n; });
          }
          setDistError('');
        } catch (e) {
          if (!ac.signal.aborted) setDistError(e instanceof Error ? e.message : String(e));
          return;
        }
        if (ask().length) await new Promise((r) => setTimeout(r, 2500));
      }
    })();
    return () => ac.abort();
  }, [distPairs]);
  /** Freight / km of a PO line: net actual freight (INR) / its one road distance; the standard when the line has no actual yet */
  const perKm = (r: PoLine): { v: Decimal | null; std: boolean; why: string } => {
    const k = lineKm(docsOf(r), migo, dist);
    const why = { '': '', none: 'No From / To places or distance', pending: 'Distance still being worked out', same: 'From and To are the same place', several: 'The receipts of this line went different routes' }[k.reason];
    if (k.km === null) return { v: null, std: false, why };
    const useStd = !r.actualQty.gt(0);
    const amt = useStd ? (r.standardQty.gt(0) ? r.standardAmount : null) : r.actualAmount;
    return amt ? { v: amt.div(k.km), std: useStd, why: '' } : { v: null, std: false, why: 'No freight amount on this line' };
  };
  const PERKM_TITLE = 'Freight per km = net actual freight of the line (INR) / road distance From - To; "std" = standard freight (no actual invoice yet). Indicative.';
  const DIST_TITLE = 'Road distance between the MIGO From and To places (OpenStreetMap, place centres): indicative, not the LR / e-way bill distance';
  const distCell = (r: PoLine) => {
    const { text, pending } = lineDistances(docsOf(r), migo, dist);
    const pk = perKm(r);
    return <><td className={tdN} title={text.length > 1 ? text.join('\n') : DIST_TITLE}>{text.length ? <>{text[0]}<More n={text.length - 1} /></> : pending && !distError ? <span className="text-faint">…</span> : '—'}</td>
      <td className={tdN} title={pk.why || PERKM_TITLE}>{pk.v ? <>{fmtNum(pk.v, 2, 'INR')}{pk.std && <span className="ml-1 text-[10px] text-muted">std</span>}</> : '—'}</td></>;
  };
  // PO view: inbound deliveries of the PO lines shown (EKES via PoConfSet, ME23N > Confirmations): delivery, created on, delivery date, in-transit days
  const [dlv, setDlv] = useState<Map<string, InboundDelivery[]>>(new Map());
  const [supp, setSupp] = useState<Map<string, GoodsSupplier>>(new Map());
  const [dlvState, setDlvState] = useState<{ asked: number; done: number; error: string }>({ asked: 0, done: 0, error: '' });
  const dlvAsked = useRef<Set<string>>(new Set());
  useEffect(() => { dlvAsked.current = new Set(); setDlv(new Map()); setSupp(new Map()); setDlvState({ asked: 0, done: 0, error: '' }); }, [data]);
  const poNos = useMemo(() => (poView && enhanced ? Array.from(new Set(shownRows.map((r) => r.po).filter(Boolean))) : []), [poView, enhanced, shownRows]);
  useEffect(() => {
    const missing = poNos.filter((p) => !dlvAsked.current.has(p));
    if (!missing.length) return;
    const ac = new AbortController();
    setDlvState({ asked: missing.length, done: 0, error: '' });
    void fetchDeliveries(missing, {
      signal: ac.signal,
      onPart: (part, asked) => {
        if (ac.signal.aborted) return;
        for (const p of missing) if (asked.includes(p.replace(/^0+(?=\d)/, ''))) dlvAsked.current.add(p);
        if (part.deliveries.size) setDlv((m) => { const n = new Map(m); for (const [k, v] of part.deliveries) n.set(k, v); return n; });
        if (part.suppliers.size) setSupp((m) => { const n = new Map(m); for (const [k, v] of part.suppliers) n.set(k, v); return n; });
        setDlvState((st) => ({ ...st, done: st.done + asked.length }));
      },
    }).catch((e: unknown) => { if (!ac.signal.aborted) setDlvState((st) => ({ ...st, error: e instanceof Error ? e.message : String(e) })); });
    return () => ac.abort();
  }, [poNos]);
  const suppOf = (po: string) => supp.get(po.replace(/^0+(?=\d)/, ''));
  const gateCol = MIGO_COLS.find((c) => c.key === 'gatedt')!;
  /** inbound deliveries of a PO line with the in-transit days of each (gate entry date - delivery created on) */
  const dlvOf = (r: { plant: string; material: string; po: string; line: string }) => {
    const ds = dlv.get(poConfKey(r.po, r.line)) ?? [];
    return { ds, transit: inTransitDays(ds, lineMigoValues(docsOf(r), migo, gateCol)) };
  };
  const docsOf = (r: { plant: string; material: string; po: string; line: string }) => grByLine.get(poLineKey(r.plant, r.material, r.po, r.line));
  const parties = useMemo(() => partiesOf(allPo), [allPo]);
  const plantRows = useMemo(() => plantCompare(allPo, rule), [allPo, rule]);
  const hidden = useMemo(() => linesOutsideRange(data.components, freightRows, ran.range), [data.components, freightRows, ran.range]);
  const poFlagged = useMemo(() => allPo.filter((r) => breachesLine(r, rule)).length, [allPo, rule]);
  // Material wise: the weighted average freight per unit of each material over every plant and PO line (net of debit and credit)
  const allMat = useMemo(() => materialWeighted(plant ? data.components.filter((c) => c.plant === plant) : data.components, freightRows, range), [data.components, freightRows, range, plant]);
  const matRows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return sortMaterials(allMat.filter((r) => (show === 'all' || breaches(r, rule)) && (!t || `${r.material} ${r.text}`.toLowerCase().includes(t))), rule);
  }, [allMat, show, q, rule]);
  const matFlagged = useMemo(() => allMat.filter((r) => breaches(r, rule)).length, [allMat, rule]);
  /** the PO lines of one component: switches to the PO view filtered to it */
  const openPos = (r: { plant: string; material: string }) => { setPlant(r.plant); setQ(r.material); setShow('all'); setView('po'); };

  /** the PO sheet with the goods-receipt documents and their MIGO details of each line (columns added at the end) */
  const withMigo = (sh: ReturnType<typeof poLinesSheet>) => (!enhanced ? sh : { ...sh, cols: [...sh.cols,
    { header: 'GR material document(s)', width: 24, get: (i: number) => (docsOf(poList[i]) ?? []).map((d) => `${d.doc}/${d.year}`).join(', ') },
    ...migoCols.flatMap((c) => [{ header: `MIGO: ${c.label}`, width: c.key === 'rem' ? 40 : 18, get: (i: number) => lineMigoText(docsOf(poList[i]), migo, c) },
      ...(c.key === distAnchor ? [{ header: 'Road distance From - To (km, OpenStreetMap, indicative)', width: 22, get: (i: number) => lineDistances(docsOf(poList[i]), migo, dist).text.join(', ') },
        { header: 'Freight / km (INR; actual, else standard)', width: 16, dp: 2, curr: 'INR', get: (i: number) => { const p = perKm(poList[i]); return p.v ? Number(p.v.toFixed(2)) : null; } },
        { header: 'Freight / km basis', width: 12, get: (i: number) => { const p = perKm(poList[i]); return p.v ? (p.std ? 'Standard' : 'Actual') : p.why; } }] : [])]),
    { header: 'Goods supplier (EKKO-LIFNR)', width: 30, get: (i: number) => { const g = suppOf(poList[i].po); return g ? `${g.lifnr} ${g.name}`.trim() : ''; } },
    { header: 'Inbound delivery', width: 16, get: (i: number) => dlvOf(poList[i]).ds.map((d) => d.vbeln).join(', ') },
    { header: 'Delivery created on', width: 16, get: (i: number) => dlvOf(poList[i]).ds.map((d) => d.createdOn || '-').join(', ') },
    { header: 'Delivery date', width: 16, get: (i: number) => dlvOf(poList[i]).ds.map((d) => d.deliveryDate || '-').join(', ') },
    { header: 'In-transit time (days, gate entry - delivery created)', width: 18, get: (i: number) => dlvOf(poList[i]).transit.map((t) => (t === null ? '-' : String(t))).join(', ') }] });
  const doExport = async (fmt: 'xlsx' | 'csv') => {
    const sheet = view === 'plant' ? plantCompareSheet(plantRows) : view === 'material' ? materialWeightedSheet(matRows, rule, parties.byMaterial) : view === 'posting' ? postingsSheet(postingRows) : poView ? withMigo(poLinesSheet(poList, rule)) : freightAnalysisSheet(rows, rule, parties.byComponent);
    const basisText = !(FREIGHT_ALL_ITEMS && enhanced) ? [] : [['Basis', basisOk ? (basis === 'all' ? 'All line items' : 'Max date per PO line') : 'All postings (no IsMaxDate)'], ['Postings', String(allPostings.length)], ['PO lines', String(allPo.length)], ['Components', String(totals.rows)]];
    await exportTable({
      fmt, name: view === 'lr' ? 'Freight analysis by LR date' : view === 'plant' ? 'Freight analysis plant wise' : view === 'material' ? 'Freight analysis material wise' : view === 'posting' ? 'Freight analysis by posting' : poView ? 'Freight analysis PO wise' : 'Freight analysis', cols: sheet.cols, count: sheet.count,
      extraParams: [
        ['Report', view === 'plant' ? 'Plant wise freight: standard (GRN) vs actual, INR, net of debit and credit' : view === 'material' ? 'Material wise weighted average freight per unit (net of debit and credit), INR' : view === 'posting' ? 'One row per posting of the components, INR' : poView ? 'Purchase order wise freight lines of the components, INR per unit' : 'Component standard vs actual freight, plant wise, INR per unit'],
        ...(basisText as [string, string][]),
        ['Materials', ran.materials.length ? ran.materials.join(', ') : 'all components of the chosen plants'], ['Purchase organisation', ran.purchOrgs?.length ? ran.purchOrgs.join(', ') : 'all'], ['Amounts', 'net: Standard Dr (S) is minus, Actual Cr (H) is minus, quantity and value'], ['Plants', plant || (ran.plants.length ? ran.plants.join(', ') : 'all plants you can use')], ['Material types', ran.types.join(', ')],
        ['MIGO date range', allDates ? `all dates SAP returned (${hidden.earliest} to ${hidden.latest})` : `${ran.range.from} to ${ran.range.to}`], ['Latest only', (FREIGHT_ALL_ITEMS ? latestOnly : ran.latestOnly) ? 'yes' : 'no'], ['Alert rule', ruleText(rule)],
        ['Rows', String(view === 'plant' ? plantRows.length : view === 'material' ? matRows.length : view === 'posting' ? postingRows.length : poView ? poList.length : rows.length)], ...(view === 'posting' ? [] : [['Rows in alert', String(view === 'material' ? matFlagged : poView ? poFlagged : totals.flagged)] as [string, string]]),
      ],
      messages: data.messages,
    });
  };

  if (!data.components.length) return <Empty title="No components">{data.basis === 'materials' ? <>SAP returned no {ran.types.join(' / ')} component for the picked materials{ran.plants.length ? ` in plant ${ran.plants.join(', ')}` : ''}.</> : <>SAP returned no {ran.types.join(' / ')} component for plant {ran.plants.join(', ')}.</>}</Empty>;
  return (
    <div className={cx('flex flex-col gap-3', stale && 'opacity-60')}>
      {data.skipped.length > 0 && <p role="status" className="rounded-xl border border-warn/30 bg-warn/5 px-3 py-2 text-sm text-warn">No {ran.types.join(' / ')} component returned for: {data.skipped.join(', ')}.</p>}
      <div role="status" className={cx('flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold', totals.flagged ? 'border-bad/40 bg-bad/[0.06] text-bad' : 'border-good/40 bg-good/[0.06] text-good')}>
        <BellRing size={15} />
        {view === 'material'
          ? (matFlagged ? `${matFlagged} of ${allMat.length} material(s) breach the rule: ${ruleText(rule)}` : `No material breaches the rule: ${ruleText(rule)}`)
          : poView
          ? (poFlagged ? `${poFlagged} of ${allPo.length} purchase order line(s) breach the rule: ${ruleText(rule)}` : `No purchase order line breaches the rule: ${ruleText(rule)}`)
          : (totals.flagged ? `${totals.flagged} of ${totals.rows} component(s) breach the rule: ${ruleText(rule)}` : `No component breaches the rule: ${ruleText(rule)}`)}
      </div>
      {FREIGHT_ALL_ITEMS && enhanced && !basisOk && <p role="status" className="rounded-xl border border-line bg-sunken/40 px-3 py-2 text-sm text-muted">{NO_MAXDATE_TEXT}</p>}
      {FREIGHT_ALL_ITEMS && fallback && <p role="status" className="rounded-xl border border-warn/30 bg-warn/5 px-3 py-2 text-sm text-warn">{FALLBACK_TEXT}</p>}
      {FREIGHT_ALL_ITEMS && enhanced && (
        <p role="status" className="rounded-xl border border-line bg-sunken/40 px-3 py-2 text-sm text-muted">
          {!basisOk ? 'All postings' : basis === 'all' ? 'All line items' : 'Max date per PO line (the last posting date of each PO line and side)'}{latestOnly && basisOk ? ', latest PO date only' : ''}: {allPostings.length} posting(s), {allPo.length} PO line(s), {totals.rows} component(s).
        </p>
      )}
      {hidden.outside > 0 && (
        <p role="status" className="flex flex-wrap items-center gap-2 rounded-xl border border-warn/30 bg-warn/5 px-3 py-2 text-sm text-warn">
          <span>SAP returned {hidden.returned} PO line(s) for these components; {allDates ? 'all of them are shown' : `${hidden.inRange} fall in the MIGO date range ${ran.range.from} to ${ran.range.to} and ${hidden.outside} are hidden`} (MIGO dates {hidden.earliest} to {hidden.latest}).</span>
          <Button size="sm" variant="ghost" onClick={() => setAllDates((v) => !v)}>{allDates ? 'Back to the date range' : `Show all ${hidden.returned} lines`}</Button>
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Components" value={totals.rows} sub={`${fmtMs(data.ms)} in SAP · ${data.calls} call(s)`} />
        <Stat label="In alert" value={totals.flagged} tone={totals.flagged ? 'bad' : 'good'} sub="by the chosen rule" />
        <Stat label="Actual above standard" value={totals.above} sub="components" />
        <Stat label="Actual below standard" value={totals.below} sub="components" />
        <Stat label="No actual freight" value={totals.noActual} sub="no actual PO delivery in the range" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
<div className={FREIGHT_ALL_ITEMS && enhanced ? 'w-[76rem]' : 'w-[42rem]'}><Segmented<View> size="sm" label="View" value={view} onChange={setView} options={[{ value: 'component', label: 'By component' }, { value: 'po', label: `By purchase order (${allPo.length})` }, { value: 'material' as View, label: `Material wise (${allMat.length})` }, { value: 'plant' as View, label: `Plant wise (${plantRows.length})` }, ...(FREIGHT_ALL_ITEMS && enhanced ? [{ value: 'lr' as View, label: 'By LR date' }, { value: 'posting' as View, label: `By posting (${allPostings.length})` }, { value: 'mis' as View, label: 'MIS' }, { value: 'docs' as View, label: 'MIGO / MIRO' }] : [])]} /></div>
        {FREIGHT_ALL_ITEMS && enhanced && basisOk && view !== 'mis' && view !== 'docs' && <div className="w-80"><Segmented<Basis> size="sm" label="Basis" value={basis} onChange={setBasis} options={[{ value: 'all', label: 'All line items' }, { value: 'maxdate', label: 'Max date per PO line' }]} /></div>}
        {view !== 'posting' && view !== 'plant' && view !== 'mis' && view !== 'docs' && <div className="w-56"><Segmented<Show> size="sm" label="Show" value={show} onChange={setShow} options={[{ value: 'all', label: 'All' }, { value: 'alerts', label: 'Alerts only' }]} /></div>}
        <select aria-label="Plant" className={cx(inputCls, 'w-44')} value={plant} onChange={(e) => setPlant(e.target.value)}>
          <option value="">All plants ({plantList.length})</option>
          {plantList.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        {view === 'lr' && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="LR date range">
            <label className="flex items-center gap-1 text-xs text-muted">LR date from <input type="date" className={cx(inputCls, 'w-36')} value={lrFrom} onChange={(e) => setLrFrom(e.target.value)} /></label>
            <label className="flex items-center gap-1 text-xs text-muted">to <input type="date" className={cx(inputCls, 'w-36')} value={lrTo} onChange={(e) => setLrTo(e.target.value)} /></label>
            <label className="flex items-center gap-1.5 text-xs" title="Also list PO lines whose goods receipt has no LR date"><input type="checkbox" checked={lrBlank} onChange={(e) => setLrBlank(e.target.checked)} /> Lines without LR date</label>
          </div>
        )}
        {view !== 'mis' && view !== 'docs' && <>
        <input aria-label="Search components" className={cx(inputCls, 'w-64')} placeholder={poView ? 'Search component, description or PO number…' : view === 'material' ? 'Search material code or description…' : 'Search component code or description…'} value={q} onChange={(e) => setQ(e.target.value)} />
        <Button size="sm" onClick={() => doExport('xlsx')} disabled={view === 'plant' ? !plantRows.length : view === 'material' ? !matRows.length : view === 'posting' ? !postingRows.length : poView ? !poList.length : !rows.length}><FileSpreadsheet size={14} /> Excel</Button>
        <Button size="sm" variant="ghost" onClick={() => doExport('csv')} disabled={view === 'plant' ? !plantRows.length : view === 'material' ? !matRows.length : view === 'posting' ? !postingRows.length : poView ? !poList.length : !rows.length}>CSV</Button>
        <span className="ml-auto text-xs text-faint">Alerts first, then the biggest gap.</span>
        </>}
      </div>
      <AiNarrateSlot label="Explain the freight with AI" build={() => freightSpec({ totals, materials: allMat, plants: plantRows, rule: ruleText(rule), period: allDates ? `all dates (${hidden.earliest} to ${hidden.latest})` : `${ran.range.from} to ${ran.range.to}` })} />
      {view === 'docs' && enhanced ? (
      <FreightDocs rows={scoped} components={data.components} plant={plant} loaded={ran.range} onOpenLine={FREIGHT_ALL_ITEMS ? setOpenLine : undefined} />
      ) : view === 'mis' && enhanced ? (
      <FreightMis rows={scoped} components={data.components} plant={plant} loaded={ran.range} />
      ) : view === 'plant' ? (
      <div className="max-h-[70vh] overflow-auto rounded-2xl border border-line bg-panel shadow-card">
        <table className="w-full text-xs leading-tight">
          <caption className="sr-only">Plant wise freight: standard (GRN) against actual, INR, net of debit and credit</caption>
          <thead>
            <tr><th className={th}>Plant</th><th className={thN}>Materials</th><th className={thN}>PO lines</th><th className={thN} title="Standard freight of every line, INR">Std Freight (INR)</th><th className={thN} title="Actual freight of every line, INR">Actual freight (INR)</th><th className={thN} title="Lines that have both a standard and an actual side">Lines with both</th><th className={thN}>Std Freight (both)</th><th className={thN}>Actual (both)</th><th className={thN}>Variance (INR)</th><th className={thN}>Variance %</th><th className={thN}>Lines in alert</th></tr>
          </thead>
          <tbody>
            {plantRows.map((r) => {
              const tone = r.variance.gt('0.000001') ? 'text-bad' : r.variance.lt('-0.000001') ? 'text-good' : 'text-muted';
              return (
                <tr key={r.plant} className="cursor-pointer border-t border-line/60 hover:bg-sunken/40" onClick={() => { setPlant(r.plant); setView('component'); }} title="Open the components of this plant">
                  <td className={cx(td, 'font-mono font-semibold')}>{r.plant}</td><td className={tdN}>{r.materials}</td><td className={tdN}>{r.poLines}</td>
                  <td className={tdN}>{fmtNum(r.standardAmount, 2, 'INR')}</td><td className={tdN}>{fmtNum(r.actualAmount, 2, 'INR')}</td><td className={tdN}>{r.bothLines}</td>
                  <td className={tdN}>{fmtNum(r.bothStandard, 2, 'INR')}</td><td className={tdN}>{fmtNum(r.bothActual, 2, 'INR')}</td>
                  <td className={cx(tdN, 'font-semibold', tone)}>{r.bothLines ? fmtSigned(r.variance, 2) : '—'}</td><td className={cx(tdN, tone)}>{r.variancePct ? fmtPct(r.variancePct) : '—'}</td>
                  <td className={tdN}>{r.flagged ? <Pill tone="bad">{r.flagged}</Pill> : 0}</td>
                </tr>
              );
            })}
            {!plantRows.length && <tr><td colSpan={11} className="px-3 py-6 text-center text-muted">No PO freight lines in the range.</td></tr>}
          </tbody>
        </table>
      </div>
      ) : view === 'material' ? (
      <div className="max-h-[70vh] overflow-auto rounded-2xl border border-line bg-panel shadow-card">
        <table className="w-full text-xs leading-tight">
          <caption className="sr-only">Material wise weighted average freight per unit, INR, net of debit and credit</caption>
          <thead>
            <tr><th className={th}>Material</th><th className={th}>Type</th><th className={th}>Plants</th><th className={th}>Supplier / vendor</th><th className={th}>Source / origin</th><th className={thN}>PO lines</th><th className={thN}>Actual qty</th><th className={thN} title="Net of postings, INR: Standard Dr (S) minus, Actual Cr (H) minus">Net actual amount (INR)</th><th className={thN} title="Net amount / delivered quantity">Weighted avg actual / unit</th><th className={thN}>Std qty</th><th className={thN} title="Net of postings, INR: Standard Dr (S) minus, Actual Cr (H) minus">Net std amount (INR)</th><th className={thN} title="Net amount / delivered quantity">Weighted avg standard / unit</th><th className={thN}>Variance</th><th className={thN}>Var %</th><th className={th}>Last PO</th><th className={th}>Alert</th></tr>
          </thead>
          <tbody>
            {matRows.slice(0, limit).map((r) => {
              const hit = breaches(r, rule);
              const tone = r.variance?.gt('0.000001') ? 'text-bad' : r.variance?.lt('-0.000001') ? 'text-good' : 'text-muted';
              return (
                <tr key={r.key} className={cx('border-t border-line/60', hit && 'bg-bad/[0.06]')}>
                  <td className={cx(td, 'max-w-[18rem] truncate')} title={`${r.material} ${r.text}`}><span className="font-mono font-semibold text-accent">{r.material}</span> <span className="text-muted">{r.text}</span></td>
                  <td className={td}>{r.mtart}</td>
                  <td className={cx(td, 'font-mono')}>{r.plants.join(', ') || '—'}</td>
                  <td className={cx(td, 'max-w-[14rem] truncate')} title={(parties.byMaterial.get(r.material)?.vendors ?? []).join('; ')}>{partiesText(parties.byMaterial.get(r.material)?.vendors ?? []) || '—'}</td>
                  <td className={cx(td, 'max-w-[14rem] truncate')} title={(parties.byMaterial.get(r.material)?.sources ?? []).join('; ')}>{partiesText(parties.byMaterial.get(r.material)?.sources ?? []) || '—'}</td>
                  <td className={tdN}>{r.poLines}</td>
                  <td className={tdN}>{r.actualQty.gt(0) ? <>{fmtNum(r.actualQty, 3)} <span className="text-2xs text-muted">{r.unit}</span></> : <span className="text-faint">—</span>}</td>
                  <td className={tdN}>{r.actualQty.gt(0) ? fmtNum(r.actualAmount, 2, 'INR') : '—'}</td>
                  <td className={cx(tdN, 'font-semibold')}>{r.actual ? inr(r.actual) : <span className="text-faint" title="No actual delivery in the range">—</span>}</td>
                  <td className={tdN}>{r.standardQty.gt(0) ? fmtNum(r.standardQty, 3) : '—'}</td>
                  <td className={tdN}>{r.standardQty.gt(0) ? fmtNum(r.standardAmount, 2, 'INR') : '—'}</td>
                  <td className={cx(tdN, 'font-semibold')}>{r.standard ? inr(r.standard) : '—'}</td>
                  <td className={cx(tdN, 'font-semibold', tone)}>{r.variance ? fmtSigned(r.variance, 4) : '—'}</td>
                  <td className={cx(tdN, tone)}>{r.variancePct ? fmtPct(r.variancePct) : '—'}</td>
                  <td className={cx(td, 'whitespace-nowrap')}>{r.lastPo || '—'}</td>
                  <td className={td}>{hit ? <Pill tone="bad">Alert</Pill> : r.actual ? <Pill tone="good">OK</Pill> : <Pill tone="neutral" title="No actual delivery in the range">No actual</Pill>}</td>
                </tr>
              );
            })}
            {!matRows.length && <tr><td colSpan={16} className="px-3 py-6 text-center text-muted">{allMat.length ? 'Nothing matches the filter.' : 'No material to show.'}</td></tr>}
          </tbody>
        </table>
      </div>
      ) : FREIGHT_ALL_ITEMS && view === 'posting' ? (
      <div className="max-h-[70vh] overflow-auto rounded-2xl border border-line bg-panel shadow-card">
        <table className="w-full text-xs leading-tight">
          <caption className="sr-only">Every posting of the PO freight lines: quantity and INR amount per posting</caption>
          <thead>
            <tr><th className={th}>Plant</th><th className={th}>Component</th><th className={th}>Purchase order</th><th className={th}>Line</th><th className={th}>PO date</th><th className={th}>Posting date</th><th className={th}>Side</th><th className={th}>Posting type</th><th className={th}>Document</th><th className={th}>Dr / Cr</th><th className={th} title="S = debit, H = credit">Shkzg</th><th className={thN}>Quantity</th><th className={thN}>Amount (INR)</th><th className={th}>SAP used</th><th className={th}>Max date</th></tr>
          </thead>
          <tbody>
            {postingRows.slice(0, limit).map((r) => (
              <tr key={r.key} className={cx('cursor-pointer border-t border-line/60 border-l-4 hover:bg-sunken/40', r.side === 'actual' ? 'border-l-accent' : 'border-l-warn')} onClick={() => setOpenLine({ plant: r.plant, material: r.material, po: r.po, line: r.line, cond: r.cond })}>
                <td className={cx(td, 'font-mono')}>{r.plant}</td>
                <td className={cx(td, 'max-w-[18rem] truncate')} title={`${r.material} ${r.text}`}><span className="font-mono font-semibold text-accent">{r.material}</span> <span className="text-muted">{r.text}</span></td>
                <td className={td}><button type="button" className="whitespace-nowrap font-mono font-semibold text-accent underline-offset-2 hover:underline" onClick={(e) => { e.stopPropagation(); setOpenLine({ plant: r.plant, material: r.material, po: r.po, line: r.line, cond: r.cond }); }} aria-label={`Show every posting of PO ${r.po} line ${r.line}`}>{r.po || '—'}</button></td>
                <td className={cx(td, 'font-mono')}>{r.line || '—'}</td>
                <td className={cx(td, 'whitespace-nowrap')}>{r.poDate}</td>
                <td className={cx(td, 'whitespace-nowrap')}>{r.postingDate || '—'}</td>
                <td className={td}>{r.side === 'actual' ? 'Actual' : 'Standard'}</td>
                <td className={td}>{r.typeText}</td>
                <td className={cx(td, 'font-mono')}>{r.document || '—'}</td>
                <td className={td}>{r.drCr || '—'}</td>
                <td className={cx(td, 'font-mono')}>{r.shkzg || '—'}</td>
                <td className={tdN}>{fmtNum(r.qty, 3)}</td>
                <td className={tdN}>{fmtNum(r.amount, 2, 'INR')}</td>
                <td className={td}>{r.src || '—'}</td>
                <td className={td}>{r.isMaxDate ? <Pill tone="accent">Max date</Pill> : ''}</td>
              </tr>
            ))}
            {!postingRows.length && <tr><td colSpan={15} className="px-3 py-6 text-center text-muted">{allPostings.length ? 'Nothing matches the filter.' : 'SAP returned no postings for these components in the date range.'}</td></tr>}
          </tbody>
        </table>
      </div>
      ) : poView ? (
      <div className="max-h-[70vh] overflow-auto rounded-2xl border border-line bg-panel shadow-card">
        {enhanced && (dlvState.error || dlvState.done < dlvState.asked) && (
          <div className={cx('border-b border-line px-3 py-1.5 text-xs', dlvState.error ? 'text-bad' : 'text-muted')} role="status">
            {dlvState.error ? `Inbound deliveries / goods supplier (PO confirmations) could not be read: ${dlvState.error}` : `Reading inbound deliveries… ${dlvState.done} of ${dlvState.asked} purchase orders`}
          </div>
        )}
        {enhanced && distError && <div className="border-b border-line px-3 py-1.5 text-xs text-bad" role="status">Distances could not be worked out: {distError}</div>}
        {enhanced && (migoState.error || migoState.done < migoState.asked) && (
          <div className={cx('border-b border-line px-3 py-1.5 text-xs', migoState.error ? 'text-bad' : 'text-muted')} role="status">
            {migoState.error ? `Goods receipt (MIGO) details could not be read: ${migoState.error}` : `Reading goods receipt (MIGO) details… ${migoState.done} of ${migoState.asked} documents`}
          </div>
        )}
        <table className="w-full text-xs leading-tight">
          <caption className="sr-only">Purchase order wise freight lines: standard and actual freight per unit, INR</caption>
          <thead>
            <tr><th className={th}>Plant</th><th className={th}>Component</th><th className={th}>Purchase order</th><th className={th}>Line</th><th className={th}>PO date</th><th className={th}>Condition</th><th className={th}>Acc. document</th><th className={th}>Reference</th><th className={th}>Co. code</th><th className={th}>Purch. org</th>{enhanced && <th className={th} title="Goods-receipt material document(s) of the PO line (MIGO)">GR document</th>}{enhanced && <><th className={th} title="Supplier of the goods: vendor of the purchase order (EKKO-LIFNR)">Goods supplier</th><th className={th} title="Inbound delivery of the PO line (ME23N > Confirmations, EKES)">Inb. delivery</th><th className={th} title="Inbound delivery created on (EKES)">Dlv. created</th><th className={th} title="Delivery date of the confirmation (EKES)">Dlv. date</th><th className={thN} title="Gate entry date (MIGO) - delivery created on, days">In transit (days)</th></>}{enhanced && migoCols.map((c) => <Fragment key={c.key}><th className={c.num ? thN : th}>{c.label}</th>{c.key === distAnchor && <><th className={thN} title={DIST_TITLE}>Distance (km)</th><th className={thN} title={PERKM_TITLE}>Freight / km (INR)</th></>}</Fragment>)}<th className={thN}>Std qty</th><th className={thN} title="Net condition value, INR: Standard Dr (S) minus, Actual Cr (H) minus (quantity too)">Net std value (INR)</th><th className={thN}>Actual qty</th><th className={thN} title="Net condition value, INR: Standard Dr (S) minus, Actual Cr (H) minus (quantity too)">Net actual value (INR)</th><th className={thN} title="Actual - Standard, INR. The alert rule is tested on this.">Variance (INR)</th><th className={thN}>Var %</th><th className={thN}>Std / unit</th><th className={thN}>Actual / unit</th><th className={thN}>Var / unit</th><th className={th}>SAP used</th><th className={th}>Status</th>{FREIGHT_ALL_ITEMS && enhanced && <th className={th}>Breakup</th>}</tr>
          </thead>
          <tbody>
            {shownRows.map((r, ri) => {
              const hit = breachesLine(r, rule);
              const lrD = view === 'lr' ? (lrOf.get(r.key) ?? '') : '';
              const lrHead = view === 'lr' && (ri === 0 || (lrOf.get(shownRows[ri - 1].key) ?? '') !== lrD) ? lrTotals.get(lrD) : undefined;
              const tone = r.amountVariance?.gt('0.000001') ? 'text-bad' : r.amountVariance?.lt('-0.000001') ? 'text-good' : 'text-muted';
              const utone = r.variance?.gt('0.000001') ? 'text-bad' : r.variance?.lt('-0.000001') ? 'text-good' : 'text-muted';
              return (
                <Fragment key={r.key}>
                {lrHead && <tr className="border-t border-line bg-sunken/60"><td colSpan={40} className="px-3 py-1.5 text-xs font-semibold"><span className="sticky left-3">LR date {lrD || 'not entered'} · {lrHead.n} PO line(s) · actual freight INR {fmtNum(lrHead.amt, 2)}</span></td></tr>}
                <tr className={cx('border-t border-line/60', hit && 'bg-bad/[0.06]')}>
                  <td className={cx(td, 'font-mono')}>{r.plant}</td>
                  <td className={cx(td, 'max-w-[18rem] truncate')} title={`${r.material} ${r.text}`}><span className="font-mono font-semibold text-accent">{r.material}</span> <span className="text-muted">{r.text}</span></td>
                  <td className={cx(td, 'whitespace-nowrap font-mono font-semibold')}>{r.po || '—'}</td>
                  <td className={cx(td, 'font-mono')}>{r.line || '—'}</td>
                  <td className={cx(td, 'whitespace-nowrap')}>{r.poDate}</td>
                  <td className={cx(td, 'font-mono')}>{r.cond || '—'}</td>
                  <td className={cx(td, 'font-mono')}>{r.accDoc || '—'}</td>
                  <td className={cx(td, 'font-mono')}>{r.reference || '—'}</td>
                  <td className={cx(td, 'font-mono')}>{r.companyCode || '—'}</td>
                  <td className={cx(td, 'font-mono')}>{r.purchOrg || '—'}</td>
                  {enhanced && (() => { const ds = docsOf(r) ?? []; return <td className={cx(td, 'font-mono')} title={ds.length > 1 ? ds.map((d) => `${d.doc}/${d.year}`).join('\n') : undefined}>{ds.length ? <>{ds[0].doc}<span className="text-2xs text-muted"> {ds[0].year}</span><More n={ds.length - 1} /></> : '—'}</td>; })()}
                  {enhanced && (() => { const { ds, transit } = dlvOf(r); const many = ds.length > 1; const tip = many ? ds.map((d, i) => `${d.vbeln}: created ${d.createdOn || '-'}, delivery ${d.deliveryDate || '-'}, in transit ${transit[i] ?? '-'} d`).join('\n') : undefined; const t0 = transit[0];
                    const g = suppOf(r.po);
                    return <><td className={cx(td, 'max-w-[14rem] truncate')} title={g ? `${g.lifnr} ${g.name}` : undefined}>{g ? <><span className="font-mono font-bold">{g.lifnr}</span> <span className="text-muted">{g.name}</span></> : '—'}</td><td className={cx(td, 'font-mono')} title={tip}>{ds.length ? <>{ds[0].vbeln}<More n={ds.length - 1} /></> : '—'}</td><td className={td} title={tip}>{ds[0]?.createdOn || '—'}{many && <More n={ds.length - 1} />}</td><td className={td} title={tip}>{ds[0]?.deliveryDate || '—'}{many && <More n={ds.length - 1} />}</td><td className={tdN} title={tip ?? (ds.length && (t0 === null || t0 === undefined) ? 'No gate entry date on or after the delivery creation' : undefined)}>{t0 === null || t0 === undefined ? '—' : t0}{many && <More n={ds.length - 1} />}</td></>; })()}
                  {enhanced && migoCols.map((c) => { const vs = lineMigoValues(docsOf(r), migo, c); return <Fragment key={c.key}><td className={cx(c.num ? tdN : td, 'max-w-[10rem] truncate')} title={vs.length > 1 || (vs[0]?.length ?? 0) > 18 ? vs.join('\n') : undefined}>{vs.length ? <>{vs[0]}<More n={vs.length - 1} /></> : '—'}</td>{c.key === distAnchor && distCell(r)}</Fragment>; })}
                  <td className={tdN}>{r.standardQty.gt(0) ? <>{fmtNum(r.standardQty, 3)} <span className="text-2xs text-muted">{r.unit}</span></> : <span className="text-faint">—</span>}</td>
                  <td className={cx(tdN, 'font-semibold')}>{r.standardQty.gt(0) ? fmtNum(r.standardAmount, 2, 'INR') : '—'}</td>
                  <td className={tdN}>{r.actualQty.gt(0) ? <>{fmtNum(r.actualQty, 3)} <span className="text-2xs text-muted">{r.unit}</span></> : <span className="text-faint">—</span>}</td>
                  <td className={cx(tdN, 'font-semibold')}>{r.actualQty.gt(0) ? fmtNum(r.actualAmount, 2, 'INR') : <span className="text-faint" title="No actual (invoice) delivery on this PO line">—</span>}</td>
                  <td className={cx(tdN, 'font-semibold', tone)}>{r.amountVariance ? fmtSigned(r.amountVariance, 2) : '—'}</td>
                  <td className={cx(tdN, tone)}>{r.amountVariancePct ? fmtPct(r.amountVariancePct) : '—'}</td>
                  <td className={tdN}>{r.standard ? inr(r.standard) : '—'}</td>
                  <td className={tdN}>{r.actual ? inr(r.actual) : '—'}</td>
                  <td className={cx(tdN, utone)}>{r.variance ? fmtSigned(r.variance, 4) : '—'}</td>
                  <td className={td}>{r.src || '—'}</td>
                  <td className={td}>{hit ? <Pill tone="bad">Alert</Pill> : r.actual ? <Pill tone="good">OK</Pill> : <Pill tone="neutral" title="No actual delivery on this PO line">No actual</Pill>}</td>
                  {FREIGHT_ALL_ITEMS && enhanced && <td className={td}><Button size="sm" variant="ghost" onClick={() => setOpenLine({ plant: r.plant, material: r.material, po: r.po, line: r.line, cond: r.cond })} aria-label={`Show every posting of PO ${r.po} line ${r.line}`}>Breakup</Button></td>}
                </tr>
                </Fragment>
              );
            })}
            {!poList.length && <tr><td colSpan={(enhanced ? 29 + migoCols.length + (distAnchor ? 2 : 0) : 22)} className="px-3 py-6 text-center text-muted">{view === 'lr' && allPo.length ? (migoState.done < migoState.asked ? 'Reading the LR dates of the goods receipts…' : 'No PO line has an LR date in this range.') : allPo.length ? 'Nothing matches the filter.' : 'SAP returned no purchase order freight lines for these components in the date range.'}</td></tr>}
          </tbody>
        </table>
      </div>
      ) : (
      <div className="max-h-[70vh] overflow-auto rounded-2xl border border-line bg-panel shadow-card">
        <table className="w-full text-xs leading-tight">
          <thead>
            <tr><th className={th}>Plant</th><th className={th}>Component</th><th className={th}>Type</th><th className={th}>Supplier / vendor</th><th className={th}>Source / origin</th><th className={thN}>Standard / unit</th><th className={thN}>Actual / unit</th><th className={thN}>Variance</th><th className={thN}>%</th><th className={thN}>PO lines</th><th className={th}>Last PO</th><th className={th}>Alert</th></tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((r) => {
              const hit = breaches(r, rule);
              const tone = r.variance?.gt('0.000001') ? 'text-bad' : r.variance?.lt('-0.000001') ? 'text-good' : 'text-muted';
              return (
                <tr key={r.key} className={cx('border-t border-line/60', hit && 'bg-bad/[0.06]')}>
                  <td className={cx(td, 'font-mono')}>{r.plant}</td>
                  <td className={cx(td, 'max-w-[18rem] truncate')} title={`${r.material} ${r.text}`}><span className="font-mono font-semibold text-accent">{r.material}</span> <span className="text-muted">{r.text}</span></td>
                  <td className={td}>{r.mtart}</td>
                  <td className={cx(td, 'max-w-[14rem] truncate')} title={(parties.byComponent.get(`${r.plant}|${r.material}`)?.vendors ?? []).join('; ')}>{partiesText(parties.byComponent.get(`${r.plant}|${r.material}`)?.vendors ?? []) || '—'}</td>
                  <td className={cx(td, 'max-w-[14rem] truncate')} title={(parties.byComponent.get(`${r.plant}|${r.material}`)?.sources ?? []).join('; ')}>{partiesText(parties.byComponent.get(`${r.plant}|${r.material}`)?.sources ?? []) || '—'}</td>
                  <td className={tdN}>{r.standard ? inr(r.standard) : '—'}</td>
                  <td className={tdN}>{r.actual ? inr(r.actual) : <span className="text-faint" title="No actual PO delivery in the date range">—</span>}</td>
                  <td className={cx(tdN, 'font-semibold', tone)}>{r.variance ? fmtSigned(r.variance, 4) : '—'}</td>
                  <td className={cx(tdN, tone)}>{r.variancePct ? fmtPct(r.variancePct) : '—'}</td>
                  <td className={tdN}>{r.pos ? <button type="button" className="font-semibold text-accent underline-offset-2 hover:underline" onClick={() => openPos(r)} aria-label={`Show the ${r.pos} purchase order line(s) of ${r.material} in plant ${r.plant}`}>{r.pos}</button> : r.pos}</td>
                  <td className={cx(td, 'whitespace-nowrap')}>{r.lastPo || '—'}</td>
                  <td className={td}>{hit ? <Pill tone="bad">Alert</Pill> : r.actual ? <Pill tone="good">OK</Pill> : <Pill tone="neutral" title="No actual PO delivery in the range">No actual</Pill>}</td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={12} className="px-3 py-6 text-center text-muted">Nothing matches the filter.</td></tr>}
          </tbody>
        </table>
      </div>
      )}
      {(() => { const total = poView ? poList.length : view === 'posting' ? postingRows.length : view === 'material' ? matRows.length : view === 'component' ? rows.length : 0;
        return total > limit ? (
          <div role="status" className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-sunken/40 px-3 py-2 text-sm text-muted">
            <span>Showing {limit.toLocaleString()} of {total.toLocaleString()} rows (the page stays quick; Excel / CSV export always holds every row).</span>
            <Button size="sm" variant="ghost" onClick={() => setLimit((l) => l + 500)}>Show 500 more</Button>
            <Button size="sm" variant="ghost" onClick={() => setLimit(total)}>Show all</Button>
          </div>) : null; })()}
      {FREIGHT_ALL_ITEMS && PoBreakupDrawer && enhanced && <PoBreakupDrawer rows={scoped} target={openLine} text={openLine ? textOf(openLine.material) : ''} onClose={closeLine} />}
      <p className="text-xs text-muted">INR per base unit, weighted by delivered quantity over the PO lines dated {allDates ? `${hidden.earliest} to ${hidden.latest} (all lines SAP returned)` : `${ran.range.from} to ${ran.range.to}`}; delivery costs are taken as local currency and converted at SAP&apos;s FxInr. A component with no actual delivery in the range has no actual figure and is not flagged. Lines SAP excludes are left out.</p>
    </div>
  );
}


function VariantBar({ store, name, setName, onApply, onSave, onDelete, onDefault }: {
  store: VariantStore; name: string; setName: (n: string) => void; onApply: (name: string) => void; onSave: (name: string, relative: boolean) => void; onDelete: (name: string) => void; onDefault: (name: string) => void;
}) {
  const [relative, setRelative] = useState(true);
  const exists = store.variants.some((v) => v.name === name);
  return (
    <div className="flex flex-wrap items-end gap-2 rounded-xl border border-line bg-sunken/40 p-2.5">
      <Field label="Screen variant" className="w-56" hint="saved selections of this browser">
        {(id) => (
          <select id={id} className={inputCls} value={exists ? name : ''} onChange={(e) => onApply(e.target.value)}>
            <option value="">— none —</option>
            {store.variants.map((v) => <option key={v.name} value={v.name}>{v.name}{store.defaultName === v.name ? ' (default)' : ''}</option>)}
          </select>
        )}
      </Field>
      <Field label="Variant name" className="w-56">{(id) => <input id={id} className={inputCls} value={name} placeholder="e.g. Daily PM freight UN13" onChange={(e) => setName(e.target.value)} />}</Field>
      <label className="flex items-center gap-1.5 pb-2 text-xs" title="Save the dates as 'N days back from today' so the variant always means the same window"><input type="checkbox" checked={relative} onChange={(e) => setRelative(e.target.checked)} /> Dates relative to today</label>
      <Button type="button" size="sm" disabled={!name.trim()} onClick={() => onSave(name, relative)}>{exists ? 'Update variant' : 'Save variant'}</Button>
      <Button type="button" size="sm" variant="ghost" disabled={!exists} onClick={() => onDefault(name)}>{store.defaultName === name ? 'Remove default' : 'Make default'}</Button>
      <Button type="button" size="sm" variant="ghost" disabled={!exists} onClick={() => onDelete(name)}>Delete</Button>
    </div>
  );
}
