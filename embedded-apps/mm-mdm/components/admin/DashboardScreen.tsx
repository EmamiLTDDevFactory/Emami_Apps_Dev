'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DashMeta, DashPage, DashQuery, DashRow, STATUS_CLS, dashList, dashMeta, daysAgo, exportRowsCsv, fmtAge, fmtDur, fmtTs, isoDay,
} from '@/lib/admin/dashApi';
import { ErrorState } from '../ui';
import { IconChart, IconFile, IconInbox, IconRefresh, IconSearch } from '../icons';
import DetailDrawer from './dash/DetailDrawer';

const PAGE = 25;

interface Form { transId: string; user: string; status: string; mtype: string; plant: string; genField2: string; objValue: string; text: string; duplicate: '' | 'Y' | 'N' }
const emptyForm = (): Form => ({ transId: '', user: '', status: '', mtype: '', plant: '', genField2: '', objValue: '', text: '', duplicate: '' });

type SortKey = 'transId' | 'created' | 'status' | 'app' | 'age';

/** MDM dashboard (rebuild of Web Dynpro /INOWITS/MDM_DB): where every request is waiting, who holds it, how long, and what changed. Live from SAP, read only. */
export default function DashboardScreen() {
  const [meta, setMeta] = useState<DashMeta | null>(null);
  const [metaErr, setMetaErr] = useState('');
  const [apps, setApps] = useState<string[]>([]);
  const [win, setWin] = useState({ from: daysAgo(30), to: isoDay(new Date()), all: false });

  const [form, setForm] = useState<Form>(emptyForm);
  const [applied, setApplied] = useState<Form>(emptyForm);
  const [sort, setSort] = useState<{ k: SortKey; dir: 'asc' | 'desc' }>({ k: 'transId', dir: 'desc' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<DashPage | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [err, setErr] = useState('');
  const [openId, setOpenId] = useState('');
  const listRef = useRef<HTMLElement>(null);
  const listSeq = useRef(0);

  useEffect(() => { dashMeta().then(setMeta).catch((e: Error) => setMetaErr(e.message)); }, []);

  const base = useMemo<DashQuery>(() => ({ apps, ...(win.all ? { allDates: true } : { dateFrom: win.from, dateTo: win.to }) }), [apps, win]);

  const query = useMemo<DashQuery>(() => {
    const q: DashQuery = { ...base, page, pageSize: PAGE, sort: sort.k, dir: sort.dir };
    if (applied.transId) q.transId = applied.transId;
    if (applied.user) q.user = applied.user;
    if (applied.status === 'inprogress') q.statusGroup = 'inprogress'; else if (applied.status) q.status = applied.status;
    if (applied.objValue) q.objValue = applied.objValue;
    if (applied.text) q.text = applied.text;
    if (applied.duplicate) q.duplicate = applied.duplicate;
    if (applied.transId || applied.objValue) { // T-ID / SAP code search ignores the date window
      // a T-ID or SAP code search finds the request whatever its creation date
      delete q.dateFrom; delete q.dateTo; q.allDates = true;
    }
    return q;
  }, [base, page, sort, applied]);

  const loadList = useCallback(() => {
    const n = ++listSeq.current;
    setState('loading');
    dashList(query).then((p) => { if (n === listSeq.current) { setData(p); setErr(''); setState('ready'); } })
      .catch((e: Error) => { if (n === listSeq.current) { setErr(e.message); setState('error'); } });
  }, [query]);
  useEffect(() => { loadList(); }, [loadList]);

  const statusLabel = useCallback((c: string) => meta?.statuses.find((s) => s.code === c)?.label ?? c, [meta]);
  const submit = (e?: React.FormEvent) => { e?.preventDefault(); setPage(1); setApplied(form); };
  const reset = () => { setForm(emptyForm()); setApplied(emptyForm()); setPage(1); };
  const onSort = (k: SortKey) => { setPage(1); setSort((s) => (s.k === k ? { k, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { k, dir: k === 'transId' || k === 'created' || k === 'age' ? 'desc' : 'asc' })); };
  const setF = <K extends keyof Form>(k: K, v: Form[K]) => setForm((o) => ({ ...o, [k]: v }));

  const scope = meta?.scope;
  const appOptions = useMemo(() => {
    const groups = new Map<string, DashMeta['apps']>();
    for (const a of meta?.apps ?? []) groups.set(a.group, [...(groups.get(a.group) ?? []), a]);
    return [...groups.entries()];
  }, [meta]);

  if (metaErr) return <section className="card"><ErrorState title="The dashboard is not available" message={metaErr} onRetry={() => { setMetaErr(''); dashMeta().then(setMeta).catch((e: Error) => setMetaErr(e.message)); }} /></section>;

  const total = data?.total ?? 0;
  const first = total ? (data!.page - 1) * data!.pageSize + 1 : 0;
  const last = data ? Math.min(data.page * data.pageSize, total) : 0;
  const pages = data ? Math.max(1, Math.ceil(total / data.pageSize)) : 1;
  const sortMark = (k: SortKey) => (sort.k === k ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : '');
  const th = (k: SortKey, text: string) => (
    <th aria-sort={sort.k === k ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button type="button" className="dd-th" onClick={() => onSort(k)}>{text}{sortMark(k)}</button>
    </th>
  );

  return (
    <>
      <section className="card dash-screen">
        <div className="card-bar">
          <div className="block-head"><span className="block-icon"><IconChart size={16} /></span><h2>Tracking details</h2></div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={loadList}><IconRefresh size={14} /> Refresh</button>
        </div>
        {scope?.message && <p className="muted dd-lead">{scope.message}</p>}
        <form className="dd-filters tdx-panel" onSubmit={submit}>
          <div className="dd-filter-group">
            <label>Application
              <select value={apps[0] ?? ''} onChange={(e) => { setPage(1); setApps(e.target.value ? [e.target.value] : []); }}>
                <option value="">All apps</option>
                {appOptions.map(([g, list]) => (
                  <optgroup key={g} label={g}>{list.map((a) => <option key={a.appId} value={a.appId}>{a.appId} · {a.label} ({a.total})</option>)}</optgroup>
                ))}
              </select>
            </label>
            <label>Created from<input type="date" value={win.from} disabled={win.all} max={win.to} onChange={(e) => { setPage(1); setWin((o) => ({ ...o, from: e.target.value })); }} /></label>
            <label>Created to<input type="date" value={win.to} disabled={win.all} min={win.from} onChange={(e) => { setPage(1); setWin((o) => ({ ...o, to: e.target.value })); }} /></label>
            <label className="dd-check"><input type="checkbox" checked={win.all} onChange={(e) => { setPage(1); setWin((o) => ({ ...o, all: e.target.checked })); }} /> All dates</label>
          </div>

          <div className="dd-filter-group">
            <label>T-ID<input inputMode="numeric" value={form.transId} onChange={(e) => setF('transId', e.target.value)} placeholder="e.g. 26713" /></label>
            {scope?.admin !== false && <label>Initiator<input value={form.user} onChange={(e) => setF('user', e.target.value)} placeholder="User or e-mail" disabled={scope?.restricted} /></label>}
            <label>Status
              <select value={form.status} onChange={(e) => setF('status', e.target.value)}>
                <option value="">Any</option>
                {(meta?.statuses ?? []).map((s) => <option key={s.code} value={s.code}>{s.code} {s.label}</option>)}
                <option value="inprogress">In progress (01+02+04)</option>
              </select>
            </label>
            <label>SAP code<input value={form.objValue} onChange={(e) => setF('objValue', e.target.value)} placeholder="Material number" /></label>
            <label>Description<input value={form.text} onChange={(e) => setF('text', e.target.value)} placeholder="Contains…" /></label>
            <label>Duplicate
              <select value={form.duplicate} onChange={(e) => setF('duplicate', e.target.value as Form['duplicate'])}>
                <option value="">All</option><option value="Y">Duplicates only</option><option value="N">No duplicates</option>
              </select>
            </label>
          </div>
          <div className="dd-factions flex-wrap">
            <button type="submit" className="btn btn-primary btn-sm"><IconSearch size={14} /> Search</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>Clear</button>
          </div>
        </form>
      </section>

      <section className="card card-flush dash-screen" ref={listRef} id="dd-list">
        <div className="card-bar">
          <div className="block-head"><span className="block-icon"><IconSearch size={16} /></span><h3>Requests</h3>{data && <span className="count-chip">{total}</span>}</div>
          <div className="dd-actions">
            {data && data.rows.length > 0 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => exportRowsCsv(data.rows, statusLabel)}><IconFile size={14} /> Export page (CSV)</button>}
          </div>
        </div>


        {state === 'loading' && !data && (
          <div className="table-wrap">
            <table className="table table-click dd-table">
              <thead>
                <tr>
                  {th('status', 'Status')}{th('transId', 'T-ID')}{th('app', 'Application')}<th className="dd-hide-sm">SAP code</th><th>Description</th><th className="dd-hide-sm">Type / plant</th>
                  <th className="dd-hide-sm">Initiator</th>{th('created', 'Created')}<th>Waiting at</th><th>Pending with</th>{th('age', 'Waiting for')}<th className="dd-hide-sm">Turnaround</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)}
              </tbody>
            </table>
          </div>
        )}
        {state === 'error' && <ErrorState message={err} onRetry={loadList} />}
        {data && state !== 'error' && (
          <div className={state === 'loading' ? 'dd-busy animate-pulse' : ''} aria-busy={state === 'loading'}>
            {data.message && <p className="alert alert-warn dd-pad">{data.message}</p>}
            {data.rows.length === 0 ? (
              <div className="empty"><span className="empty-icon" aria-hidden><IconInbox size={22} /></span><p><strong>No request found.</strong><br /><span className="muted">Change the filters or widen the date window.</span></p></div>
            ) : (
              <div className="table-wrap">
                <table className="table table-click dd-table">
                  <thead>
                    <tr>
                      {th('status', 'Status')}{th('transId', 'T-ID')}{th('app', 'Application')}<th className="dd-hide-sm">SAP code</th><th>Description</th><th className="dd-hide-sm">Type / plant</th>
                      <th className="dd-hide-sm">Initiator</th>{th('created', 'Created')}<th>Waiting at</th><th>Pending with</th>{th('age', 'Waiting for')}<th className="dd-hide-sm">Turnaround</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((r) => <Row key={`${r.transId}-${r.appId}`} r={r} open={() => setOpenId(r.transId)} />)}
                  </tbody>
                </table>
              </div>
            )}
            {total > 0 && (
              <div className="dd-pager">
                <span className="muted bg-[var(--subtle)] border border-[var(--line)] px-2.5 py-1 rounded-full">{first}–{last} of {total}</span>
                <div className="flex items-center gap-2">
                  <button type="button" className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
                  <span className="muted bg-[var(--subtle)] border border-[var(--line)] px-2.5 py-1 rounded-full">Page {page} of {pages}</span>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {openId && <DetailDrawer transId={openId} onClose={() => setOpenId('')} />}
    </>
  );
}

const SKEL_WIDTHS = [64, 48, 90, 70, 140, 80, 100, 90, 70, 90, 60, 60];
function SkeletonRow() {
  const bar = (w: number) => <span className="dd-skel-bar animate-pulse" style={{ width: w }} />;
  return (
    <tr>
      <td>{bar(SKEL_WIDTHS[0])}</td>
      <td className="nowrap">{bar(SKEL_WIDTHS[1])}</td>
      <td>{bar(SKEL_WIDTHS[2])}</td>
      <td className="dd-hide-sm">{bar(SKEL_WIDTHS[3])}</td>
      <td>{bar(SKEL_WIDTHS[4])}</td>
      <td className="dd-hide-sm">{bar(SKEL_WIDTHS[5])}</td>
      <td className="dd-hide-sm">{bar(SKEL_WIDTHS[6])}</td>
      <td className="nowrap">{bar(SKEL_WIDTHS[7])}</td>
      <td>{bar(SKEL_WIDTHS[8])}</td>
      <td>{bar(SKEL_WIDTHS[9])}</td>
      <td className="nowrap">{bar(SKEL_WIDTHS[10])}</td>
      <td className="dd-hide-sm nowrap">{bar(SKEL_WIDTHS[11])}</td>
    </tr>
  );
}

function Row({ r, open }: { r: DashRow; open: () => void }) {
  const waiting = r.pendingItems > 0
    ? <><strong>{r.pendingLevel || '?'}</strong> <span className="muted">{r.pendingType}{r.pendingDept ? ` · ${r.pendingDept}` : ''}</span></>
    : <span className="muted">—</span>;
  return (
    <tr onClick={open}>
      <td>
        <span className={`badge ${STATUS_CLS[r.status] ?? 'badge-neutral'}`}>{r.statusText}</span>
        {r.flags.length > 0 && <span className="dd-flag animate-pulse" title={r.flags.join(', ').replace(/_/g, ' ').toLowerCase()}><span aria-hidden>!</span><span className="dd-sr"> status and workflow disagree: {r.flags.join(', ').replace(/_/g, ' ').toLowerCase()}</span></span>}
        {r.stale && <span className="pill dd-stale-pill">stale</span>}
      </td>
      <td className="nowrap"><button type="button" className="dd-linkbtn matno" onClick={(e) => { e.stopPropagation(); open(); }}>{r.transId.replace(/^0+/, '')}</button>{r.duplicate && <span className="pill dd-dup animate-pulse" title="Flagged as duplicate">dup</span>}</td>
      <td><span className="pill">{r.appId}</span> <span className="muted dd-hide-sm">{r.appText}</span></td>
      <td className="dd-hide-sm matno">{r.objValue || <span className="muted">—</span>}</td>
      <td className="dd-desc">{r.description || <span className="muted">—</span>}</td>
      <td className="dd-hide-sm nowrap">{r.materialType || '—'}{r.plant ? ` / ${r.plant}` : ''}</td>
      <td className="dd-hide-sm">{r.initiatorName || r.initiator}</td>
      <td className="nowrap">{fmtTs(r.created)}</td>
      <td>{waiting}</td>
      <td className="dd-agentcell">{r.pendingNames || (r.pendingItems > 0 ? <span className="muted">no agent</span> : <span className="muted">—</span>)}</td>
      <td className="nowrap">{r.pendingItems > 0 ? <span title={`Waiting since ${fmtTs(r.pendingSince)}`}>{fmtAge(r.ageSeconds)}</span> : <span className="muted">—</span>}</td>
      <td className="dd-hide-sm nowrap">{r.tatSeconds > 0 ? fmtDur(r.tatSeconds) : <span className="muted">—</span>}</td>
    </tr>
  );
}
