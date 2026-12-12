'use client';
import { Fragment, useMemo, useState } from 'react';
import { Check, RotateCcw, Search, Send, ThumbsDown } from 'lucide-react';
import { Button, Field, Pill, Spinner, cx, inputCls } from '../ui';
import { CatBadge, ErrorBox, Panel, StatTile, bandClass, FilterRow, SegmentBadge, SegmentChips, usePerfume, type SegmentFilter, NO_RECORDS, OkBox, SkeletonRows, SourceChip, StatusBadge, errorText, td, th } from './shared';
import { fetchRates, postAction } from '@/lib/budgetMgmt/api';
import { ACTION_FROM, padMatnr, csvList, rateBreakup, readBPriority, rowMatches, type ColFilters, freightText, showDate, stripZeros, validateAction } from '@/lib/budgetMgmt/rules';
import { COUNTRIES, STATUS_LABEL, type BudRateRow, type RateAction } from '@/lib/budgetMgmt/types';
import { fmtNum } from '@/lib/format';
import CompPreview from './CompPreview';

const DONE: Record<RateAction, string> = { SUBMIT: 'SUBMITTED', APPROVE: 'APPROVED', REJECT: 'REJECTED', REVISE: 'REVISED' };

/** `email` is the hub session email: SAP decides who may submit / approve by it (ZBOM_BUD_AUTH), so it is not editable here. */
export default function ReviewTab({ segment, setSegment, gjahr, email }: { segment: SegmentFilter; setSegment: (v: SegmentFilter) => void; gjahr: string; email: string }) {
  const [land1, setLand1] = useState('IN');
  const [year, setYear] = useState(gjahr);
  const [mats, setMats] = useState('');
  const [plants, setPlants] = useState('');
  const [reason, setReason] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [approving, setApproving] = useState(false);
  const [page, setPage] = useState(0);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [ap, setAp] = useState({ validFrom: '', validTo: '', year: '' });
  const [errs, setErrs] = useState<{ email?: string; reason?: string; gjahr?: string; land1?: string }>({});
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState('');
  const [err, setErr] = useState('');
  const [status, setStatus] = useState('S');
  const [rows, setRows] = useState<BudRateRow[] | null>(null);
  const perfume = usePerfume(land1, year);
  const [loading, setLoading] = useState(false);
  const [loadErr, setLoadErr] = useState('');
  const [yearShown, setYearShown] = useState(gjahr);
  if (yearShown !== gjahr) { setYearShown(gjahr); setYear(gjahr); }

  async function loadReview(y = year, l = land1, s = status) {
    if (!/^\d{4}$/.test(y)) return setErrs({ gjahr: 'Year must be 4 digits' });
    setLoading(true); setLoadErr(''); setPage(0); setSel(new Set());
    try { setRows(await fetchRates({ gjahr: y, land1: l, status: s, matnr: csvList(mats), werks: csvList(plants) })); } catch (x) { setRows(null); setLoadErr(errorText(x)); }
    setLoading(false);
  }

  /** The rows ticked in the table (material + plant + valid from); none ticked = the Materials / Plants boxes above, blank = every rate of the country and year. */
  const rowKey = (r: BudRateRow) => `${r.Matnr}|${r.Werks}|${r.ValidFrom}`;
  async function act(action: RateAction) {
    const picked = (rows ?? []).filter((r) => sel.has(rowKey(r)));
    const base = { action, gjahr: year, land1, reason, email, ...(action === 'APPROVE' ? { validFrom: ap.validFrom, validTo: ap.validTo, approveYear: ap.year } : {}) };
    const p = { ...base, matnrCsv: csvList(mats).join(','), werksCsv: csvList(plants).join(',') };
    const e: { email?: string; reason?: string; gjahr?: string; land1?: string } = validateAction(p);
    if (action === 'APPROVE' && (!ap.validFrom || !ap.validTo || ap.validTo < ap.validFrom || !/^\d{4}$/.test(ap.year))) e.reason = 'Enter Valid from, Valid to (not before it) and a 4-digit year to approve';
    setErrs(e);
    if (Object.keys(e).length) return;
    const mt = Array.from(new Set(picked.map((r) => padMatnr(r.Matnr))));
    if (!picked.length && !p.matnrCsv && !p.werksCsv && !window.confirm(`${action} ALL ${ACTION_FROM[action].from === 'D' ? 'draft' : 'matching'} rates of ${land1} ${year} (no material or plant given)?`)) return;
    if (picked.length && !window.confirm(`${action} the ${picked.length} selected rate${picked.length === 1 ? '' : 's'}?`)) return;
    setBusy(true); setOk(''); setErr('');
    try {
      let acted = 0; let msg = '';
      if (picked.length) {
        // SAP takes the materials in one text box (2000 characters): ~100 per call
        for (let i = 0; i < mt.length; i += 90) { const r = await postAction({ ...p, matnrCsv: mt.slice(i, i + 90).join(','), werksCsv: '' }); acted += r.RowsActed; msg = r.Message || msg; }
      } else { const r = await postAction(p); acted = r.RowsActed; msg = r.Message; }
      setOk(`${acted} records ${DONE[action]} successfully${msg ? ` — ${msg}` : ''}`);
      setRejecting(false); setApproving(false); setReason(''); setSel(new Set());
      await loadReview();
    } catch (x) { setErr(errorText(x)); }
    setBusy(false);
  }
  /** Click on Submit / Approve / Reject / Revise (top panel or the bar over the table). */
  function clickAction(a: RateAction) {
    if (a === 'REJECT') { setRejecting(true); setApproving(false); setErrs({}); return; }
    if (a === 'APPROVE') {
      const f = rows?.[0]?.ValidFrom ?? '';
      setAp((v) => ({ validFrom: v.validFrom || (/^\d{8}$/.test(f) ? `${f.slice(0, 4)}-${f.slice(4, 6)}-${f.slice(6)}` : ''), validTo: v.validTo, year: v.year || year }));
      setApproving(true); setRejecting(false); setErrs({}); return;
    }
    void act(a);
  }

  const buttons: { a: RateAction; label: string; hint: string; icon: typeof Send }[] = [
    { a: 'SUBMIT', label: 'Submit', hint: 'D→S', icon: Send }, { a: 'APPROVE', label: 'Approve', hint: 'S→A', icon: Check },
    { a: 'REJECT', label: 'Reject', hint: 'S→R', icon: ThumbsDown }, { a: 'REVISE', label: 'Revise', hint: 'R→V', icon: RotateCcw },
  ];
  const [prio] = useState<string[]>(readBPriority);
  const sorted = useMemo(() => [...(rows ?? [])].filter((r) => segment === 'ALL' || !perfume.ready || perfume.segmentOf(r.Matnr) === segment).sort((a, b) => (a.Matcat || 'Z').localeCompare(b.Matcat || 'Z')), [rows, segment, perfume.ready]);
  const [colF, setColF] = useState<ColFilters>({});
  const filtering = Object.values(colF).some((v) => v.trim());
  const shown = filtering ? sorted.filter((r) => {
    const bu = rateBreakup(r, prio);
    return rowMatches({
      material: stripZeros(r.Matnr), plant: r.Werks, cat: r.Matcat, segment: perfume.segmentOf(r.Matnr), source: r.RateSrc, derived: r.DerivedRate, rule: `${bu.rule} ${bu.steps.map((x) => x.k).join(' ')}`, override: r.OverrideRate, freight: r.FrtTotal, landed: r.LandedRate,
      status: `${r.ApprStatus} ${STATUS_LABEL[r.ApprStatus as keyof typeof STATUS_LABEL] ?? ''}`, submitted: `${r.SubmittedBy} ${showDate(r.SubmittedOn)}`, approved: `${r.ApprovedBy} ${showDate(r.ApprovedOn)}`, rejected: `${r.RejectedBy} ${r.RejectionRsn}`,
    }, colF);
  }) : sorted;

  const PAGE = 100;
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const pg = Math.min(page, pages - 1);
  const pageRows = shown.slice(pg * PAGE, pg * PAGE + PAGE);
  const pageKeys = pageRows.map(rowKey);
  const allOnPage = pageKeys.length > 0 && pageKeys.every((k) => sel.has(k));
  const catCount = useMemo(() => { const m: Record<string, number> = {}; for (const r of shown) m[r.Matcat] = (m[r.Matcat] ?? 0) + 1; return m; }, [shown]);

  return (
    <div className="flex flex-col gap-3">
      <Panel tone="warn" title="Action panel">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Country" error={errs.land1}>{(id) => <select id={id} className={inputCls} value={land1} onChange={(e) => setLand1(e.target.value)}>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</select>}</Field>
          <Field label="Year" error={errs.gjahr}>{(id) => <input id={id} className={cx(inputCls, errs.gjahr && 'border-bad')} inputMode="numeric" maxLength={4} value={year} onChange={(e) => setYear(e.target.value)} />}</Field>
          <Field label="Materials" hint="Comma separated, blank = all">{(id) => <input id={id} className={inputCls} value={mats} onChange={(e) => setMats(e.target.value)} />}</Field>
          <Field label="Plants" hint="Comma separated, blank = all">{(id) => <input id={id} className={inputCls} value={plants} onChange={(e) => setPlants(e.target.value)} />}</Field>
          <Field label="Your email" error={errs.email} hint="Your sign-in; SAP checks your rights by it">{(id) => <input id={id} className={cx(inputCls, 'bg-sunken')} value={email} readOnly />}</Field>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-4">
          {buttons.map(({ a, label, hint, icon: Icon }) => (
            <Button key={a} variant={a === 'APPROVE' ? 'primary' : a === 'REJECT' ? 'danger' : 'secondary'} disabled={busy} className="h-12 flex-col gap-0"
              onClick={() => clickAction(a)}>
              <span className="flex items-center gap-1.5">{busy ? <Spinner /> : <Icon size={14} />} {label}</span><span className="text-2xs font-normal opacity-70">({hint})</span>
            </Button>
          ))}
        </div>
        {approving && (
          <div className="mt-3 flex flex-col gap-2 rounded-xl border border-line p-3">
            <p className="text-xs text-muted">Saved to ZCOMPONENT (India, every plant the material is extended in) or ZCOMPONENT_N (other countries).</p>
            <div className="grid gap-2 sm:grid-cols-3">
              <Field label="Valid from">{(id) => <input id={id} type="date" className={inputCls} value={ap.validFrom} onChange={(e) => setAp({ ...ap, validFrom: e.target.value })} />}</Field>
              <Field label="Valid to">{(id) => <input id={id} type="date" className={inputCls} value={ap.validTo} onChange={(e) => setAp({ ...ap, validTo: e.target.value })} />}</Field>
              <Field label="Year">{(id) => <input id={id} className={inputCls} inputMode="numeric" maxLength={4} value={ap.year} onChange={(e) => setAp({ ...ap, year: e.target.value })} />}</Field>
            </div>
            {errs.reason && <p className="text-xs text-bad">{errs.reason}</p>}
            <div className="flex gap-2"><Button variant="primary" size="sm" disabled={busy} onClick={() => void act('APPROVE')}>Confirm Approve</Button><Button size="sm" disabled={busy} onClick={() => setApproving(false)}>Cancel</Button></div>
          </div>
        )}
        {rejecting && (
          <div className="mt-3 flex flex-col gap-2 rounded-xl border border-line p-3">
            <Field label="Reason" error={errs.reason}>{(id) => <input id={id} className={cx(inputCls, errs.reason && 'border-bad')} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />}</Field>
            <div className="flex gap-2"><Button variant="danger" size="sm" disabled={busy} onClick={() => void act('REJECT')}>Confirm Reject</Button><Button size="sm" disabled={busy} onClick={() => { setRejecting(false); setReason(''); setErrs({}); }}>Cancel</Button></div>
          </div>
        )}
        {ok && <div className="mt-3"><OkBox>✅ {ok}</OkBox></div>}
        {err && <div className="mt-3"><ErrorBox>❌ {err}</ErrorBox></div>}
      </Panel>

      <Panel title="Rates for review (read-only)" actions={
        <>
          <select className={cx(inputCls, 'w-44')} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status filter">{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{k} - {v}</option>)}</select>
          <Button size="sm" variant="primary" disabled={loading} onClick={() => void loadReview()}>{loading ? <Spinner /> : <Search size={13} />} Load for review</Button>
        </>
      } bodyClass="p-0">
        {loadErr && <div className="p-3"><ErrorBox>{loadErr}</ErrorBox></div>}
        {rows && rows.length === 0 && !loadErr && <p className="py-6 text-center text-sm text-muted">{NO_RECORDS}</p>}
        {(loading || (rows?.length ?? 0) > 0) && (
          <div className="max-h-[60vh] overflow-auto">
            <div className="flex flex-wrap items-center gap-3 px-3 py-2"><SegmentChips value={segment} onChange={setSegment} /><Pill tone="accent">{filtering ? `${shown.length} of ${sorted.length} rows` : `${shown.length} rows`}</Pill>{sel.size > 0 && <Pill tone="good">{sel.size} selected</Pill>}{filtering && <button type="button" className="text-xs font-semibold text-accent underline" onClick={() => setColF({})}>Clear filters</button>}</div>
            <div className="flex flex-wrap items-center gap-2 border-y border-line bg-sunken px-3 py-2 text-xs">
              <span className="font-semibold">{sel.size > 0 ? `${sel.size} selected` : 'Tick rows to act on them (none ticked = the Materials / Plants boxes above)'}</span>
              {buttons.map(({ a, label, hint, icon: Icon }) => (
                <Button key={a} size="sm" variant={a === 'APPROVE' ? 'primary' : a === 'REJECT' ? 'danger' : 'secondary'} disabled={busy} onClick={() => clickAction(a)}><Icon size={13} /> {label} <span className="opacity-70">({hint})</span></Button>
              ))}
              {sel.size > 0 && <button type="button" className="font-semibold text-accent underline" onClick={() => setSel(new Set())}>Clear selection</button>}
              {shown.length > PAGE && <span className="ml-auto flex items-center gap-2"><Button size="sm" disabled={pg === 0} onClick={() => setPage(pg - 1)}>‹ Prev</Button>Page {pg + 1} of {pages}<Button size="sm" disabled={pg >= pages - 1} onClick={() => setPage(pg + 1)}>Next ›</Button></span>}
            </div>
            <table className="w-full border-collapse">
              <thead className="bm-thead sticky top-0 z-10">
                <tr><th className={th}><input type="checkbox" aria-label="Select the rows of this page" checked={allOnPage} onChange={(e) => setSel((x) => { const n = new Set(x); for (const k of pageKeys) { if (e.target.checked) n.add(k); else n.delete(k); } return n; })} /></th><th className={th}>Material</th><th className={th}>Plant</th><th className={th}>Cat</th><th className={th}>Segment</th><th className={th}>Source</th><th className={cx(th, 'text-right')}>Derived</th><th className={th}>Rule &amp; breakup</th><th className={cx(th, 'text-right')}>Override</th><th className={cx(th, 'text-right')}>Freight</th><th className={cx(th, 'text-right')}>Landed Rate</th><th className={th}>Status</th>
                  <th className={th}>Submitted by / on</th><th className={th}>Approved by / on</th><th className={th}>Rejected by / reason</th></tr>
                <FilterRow filters={colF} setFilters={setColF} cols={[{ key: 'x0', off: true }, ...['material', 'plant', 'cat', 'segment', 'source', 'derived', 'rule', 'override', 'freight', 'landed', 'status', 'submitted', 'approved', 'rejected'].map((key) => ({ key }))]} />
              </thead>
              {loading ? <SkeletonRows cols={15} /> : (
                <tbody>{pageRows.map((r, i) => { const bu = rateBreakup(r, prio); return (
                  <Fragment key={rowKey(r)}>
                  {(i === 0 || pageRows[i - 1].Matcat !== r.Matcat) && <tr className={bandClass(r.Matcat)}><td colSpan={15} className="px-3 py-1.5 text-xs font-semibold">Category {r.Matcat || '—'} <span className="ml-1 font-semibold opacity-80">· {catCount[r.Matcat] ?? 0} rows</span></td></tr>}
                  <tr className="bm-row border-b border-line/60">
                    <td className={td}><input type="checkbox" aria-label={`Select ${stripZeros(r.Matnr)} ${r.Werks}`} checked={sel.has(rowKey(r))} onChange={(e) => setSel((x) => { const n = new Set(x); if (e.target.checked) n.add(rowKey(r)); else n.delete(rowKey(r)); return n; })} /></td>
                    <td className={cx(td, 'num')}>{stripZeros(r.Matnr)}</td><td className={td}>{r.Werks}</td><td className={td}><CatBadge cat={r.Matcat} /></td><td className={td}><SegmentBadge segment={perfume.segmentOf(r.Matnr)} /></td><td className={td}><SourceChip src={r.RateSrc} /></td>
                    <td className={cx(td, 'num text-right')}>{fmtNum(r.DerivedRate, 4)}</td>
                    <td className="min-w-64 px-2 py-1.5 text-2xs"><div className="font-semibold">{bu.rule}</div><div className="num text-muted">{bu.steps.map((x) => `${x.k} ${fmtNum(x.v, 3)}`).join(' → ')}</div></td>
                    <td className={cx(td, 'num text-right')}>{r.OverrideRate ? fmtNum(r.OverrideRate, 4) : '—'}</td>
                    <td className={cx(td, 'num text-right')} title={r.FrtLines.length ? `Freight line items: ${freightText(r.FrtLines)}` : undefined}>{fmtNum(r.FrtTotal, 4)}</td><td className={cx(td, 'num text-right font-semibold')}>{fmtNum(r.LandedRate, 4)} {r.LandedCurr}</td><td className={td}><StatusBadge status={r.ApprStatus} /></td>
                    <td className={td}>{r.SubmittedBy ? `${r.SubmittedBy} ${showDate(r.SubmittedOn)}` : '—'}</td><td className={td}>{r.ApprovedBy ? `${r.ApprovedBy} ${showDate(r.ApprovedOn)}` : '—'}</td>
                    <td className={td}>{r.RejectedBy ? `${r.RejectedBy}${r.RejectionRsn ? ` — ${r.RejectionRsn}` : ''}` : '—'}</td>
                  </tr></Fragment>); })}</tbody>
              )}
            </table>
          </div>
        )}
      </Panel>

      {/* the rows an approval saves to ZCOMPONENT / ZCOMPONENT_N: validity and year as typed in the Approve panel */}
      <CompPreview gjahr={year} land1={land1} status={status} matnrs={mats}
        from={approving ? ap.validFrom : undefined} to={approving ? ap.validTo : undefined} year={approving && /^\d{4}$/.test(ap.year) ? ap.year : undefined} reloadKey={rows?.length ?? 0} />
    </div>
  );
}
