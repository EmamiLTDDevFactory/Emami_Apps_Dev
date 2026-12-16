'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChangeLog, Detail, STATUS_CLS, dashChangeItems, dashChanges, dashDetail, fmtAge, fmtDur, fmtTs, levelLabel } from '@/lib/admin/dashApi';
import { CrsRequest, PhRequest, fetchCrsRequest, fetchRequest } from '@/lib/phApi';
import { PH_LEVELS } from '@/lib/valueHelps';
import { ErrorState, LoadingState } from '../../ui';
import AttachmentPreview from '../../setup/AttachmentPreview';
import { IconCheck, IconClock, IconRefresh, IconX } from '../../icons';

const PHASE_TEXT: Record<string, string> = { done: 'done', pending: 'waiting now', rejected: 'rejected', todo: 'not reached' };
const STEP_CLS: Record<string, string> = { I: 'badge-info', C: 'badge-success', R: 'badge-error', S: 'badge-warn', F: 'badge-forward', D: 'badge-neutral' };

/** Drill-down of one T-ID: header, phase stepper, timeline of the steps with the waiting step on top of it, change log */
export default function DetailDrawer({ transId, onClose }: { transId: string; onClose: () => void }) {
  const [d, setD] = useState<Detail | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [err, setErr] = useState('');
  const [tab, setTab] = useState<'steps' | 'log'>('steps');
  const closeRef = useRef<HTMLButtonElement>(null);
  const [ph, setPh] = useState<PhRequest | null>(null);
  const [crs, setCrs] = useState<CrsRequest | null>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const skipTabScroll = useRef(true);

  const load = useCallback(() => {
    setState('loading');
    dashDetail(transId).then((x) => { setD(x); setState('ready'); }).catch((e: Error) => { setErr(e.message); setState('error'); });
  }, [transId]);
  useEffect(() => { load(); setTab('steps'); }, [load]);
  useEffect(() => { closeRef.current?.focus(); }, []);
  // Auto refresh: status, workflow boxes and steps are read again every 15 s (and when the tab is shown again), without the loading flicker
  useEffect(() => {
    const silent = () => { if (!document.hidden) dashDetail(transId).then(setD).catch(() => undefined); };
    const t = setInterval(silent, 15000);
    document.addEventListener('visibilitychange', silent);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', silent); };
  }, [transId]);
  // Cleared only on a genuine transId change (switching which request is open) - not on every
  // 15s silent refresh of `d` above, which would otherwise blank this out and flicker each cycle.
  useEffect(() => {
    setPh(null); setCrs(null);
  }, [transId]);
  useEffect(() => {
    if (d?.request.appId === 'CR') fetchCrsRequest(transId).then(setCrs).catch(() => setCrs(null));
    if (d?.request.appId === 'PH') fetchRequest(transId).then(setPh).catch(() => setPh(null));
  }, [d, transId]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  // Steps and Change log hold very different amounts of content, so the drawer's own scroll
  // position would otherwise get silently clamped by the browser when switching to the shorter
  // one - that's the "buttons jump" effect. Anchoring the tab row to the top of the drawer's
  // scroll area on every switch keeps it in the same place no matter how long either tab's
  // content is, instead of only "usually" working like a reserved min-height would.
  useEffect(() => {
    if (skipTabScroll.current) { skipTabScroll.current = false; return; }
    tabsRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [tab]);

  const r = d?.request;
  return (
    <div className="overlay" onClick={onClose}>
      <aside className="drawer dd-drawer" role="dialog" aria-modal="true" aria-labelledby="dd-dt" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <h2 id="dd-dt"><span className="matno">{transId}</span> {r?.description || (r ? 'Request' : '')}</h2>
            {r && <p className="muted dd-dsub">{r.appId} · {r.appText}{r.objValue ? ` · SAP code ${r.objValue}` : ''}</p>}
          </div>
          <button ref={closeRef} type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close"><IconX size={16} /></button>
        </div>
        <div className="drawer-body">
          {state === 'loading' && <LoadingState text="Reading the request from SAP…" />}
          {state === 'error' && <ErrorState message={err} onRetry={load} />}
          {state === 'ready' && d && r && (
            <>
              <dl className="kv">
                <div><dt>Status</dt><dd><span className={`badge ${STATUS_CLS[r.status] ?? 'badge-neutral'}`}>{r.statusText}</span></dd></div>
                <div><dt>Workflow</dt><dd>{r.wfState || 'none'}</dd></div>
                <div><dt>Initiator</dt><dd>{r.initiatorName || r.initiator}{r.initiatorName && r.initiatorName !== r.initiator && <span className="muted"> ({r.initiator})</span>}</dd></div>
                <div><dt>Created</dt><dd>{fmtTs(r.created)}</dd></div>
                <div><dt>Last action</dt><dd>{r.lastAction ? fmtTs(r.lastAction) : '—'}</dd></div>
                <div><dt>Turnaround (first to last step)</dt><dd>{r.tatSeconds > 0 ? fmtDur(r.tatSeconds) : '—'}</dd></div>
                <div><dt>Material type</dt><dd>{r.materialType || '—'}</dd></div>
                <div><dt>Plant</dt><dd>{r.plant || '—'}</dd></div>
                <div><dt>Duplicate flag</dt><dd>{r.duplicate ? 'Yes' : 'No'}</dd></div>
              </dl>

              {r.appId === 'CR' && crs && <CrsFilled crs={crs} />}
              {r.appId === 'PH' && ph && ph.scheme && <PhStructure ph={ph} />}
              {r.appId === 'PH' && ph && !ph.scheme && (
                <PhFilled ph={ph} />
              )}

              {r.flags.length > 0 && (
                <div className="alert alert-warn" role="note">
                  <p><strong>Status and workflow do not agree.</strong> Shown for information only; this screen never changes a request.</p>
                  <ul className="dd-flaglist">{r.flags.map((f) => <li key={f}>{f.replace(/_/g, ' ').toLowerCase()}</li>)}</ul>
                </div>
              )}

              <ol className="dd-phases" aria-label="Phases">
                {d.phases.map((p) => (
                  <li key={p.type} className={`dd-phase dd-phase-${p.state}`}>
                    <span className="dd-phase-ic" aria-hidden>{p.state === 'done' ? <IconCheck size={14} /> : p.state === 'pending' ? <IconClock size={14} /> : p.state === 'rejected' ? <IconX size={14} /> : '·'}</span>
                    <span><strong>{p.type}</strong><small>{PHASE_TEXT[p.state] ?? p.state}</small></span>
                  </li>
                ))}
              </ol>

              <div className="dd-dactions">
                {r.route
                  ? <Link href={r.route} className="btn btn-primary btn-sm">Open request</Link>
                  : <span className="muted">This app opens in its own legacy screen, not in this application.</span>}
                <button type="button" className="btn btn-ghost btn-sm" onClick={load}><IconRefresh size={14} /> Refresh</button>
              </div>

              <div className="tabs" role="tablist" aria-label="Request details" ref={tabsRef}>
                <button role="tab" aria-selected={tab === 'steps'} className={`tab ${tab === 'steps' ? 'active' : ''}`} onClick={() => setTab('steps')}>Steps</button>
                <button role="tab" aria-selected={tab === 'log'} className={`tab ${tab === 'log' ? 'active' : ''}`} onClick={() => setTab('log')}>Change log</button>
              </div>

              {tab === 'steps' && (
                <>
                  <ol className="dd-timeline">
                    {d.steps.length === 0 && <li className="muted">No step has been logged yet.</li>}
                    {d.steps.map((s, i) => (
                      <li key={s.serial} className="dd-tl">
                        <span className="dd-tl-dot" aria-hidden />
                        <div className="dd-tl-main">
                          <div className="dd-tl-top">
                            <strong>{levelLabel(s.level)}</strong>
                            <span className="pill">{s.roleType}{s.dept ? ` · ${s.dept}` : ''}</span>
                            <span className={`badge ${STEP_CLS[s.status] ?? 'badge-neutral'}`}>{s.statusText}</span>
                          </div>
                          <div className="muted dd-tl-sub">
                            {s.userName || s.user} · {fmtTs(s.at)}{i > 0 && ` · ${s.stepSeconds > 0 ? `+${fmtDur(s.stepSeconds)} after the previous step` : 'same time as the previous step'}`}
                          </div>
                        </div>
                      </li>
                    ))}
                    {d.pending.length > 0 && (
                      <li className="dd-tl dd-tl-pending">
                        <span className="dd-tl-dot" aria-hidden />
                        <div className="dd-tl-main">
                          <div className="dd-tl-top">
                            <strong>{levelLabel(r.pendingLevel)}</strong>
                            <span className="pill pill-warn">{r.pendingType || 'Step'} · waiting now</span>
                            {r.stale && <span className="badge badge-neutral">stale</span>}
                          </div>
                          <ul className="dd-agentlist">
                            {d.pending.map((p) => (
                              <li key={`${p.wiId}-${p.agent}`}>
                                <span className="dd-chip">{p.agentName}{p.agent && p.agentName !== p.agent ? ` (${p.agent})` : ''}</span>
                                <span className="muted">{p.dept || p.task} · since {fmtTs(p.since)} · waiting {fmtAge(p.ageSeconds)}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </li>
                    )}
                  </ol>
                  <p className="muted dd-note">{d.levelSource}</p>
                </>
              )}
              {tab === 'log' && <ChangeLogPanel transId={transId} />}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

/** SAP change documents (CDHDR/CDPOS) of the posted object, read only */
function ChangeLogPanel({ transId }: { transId: string }) {
  const [log, setLog] = useState<ChangeLog | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [err, setErr] = useState('');
  const [sel, setSel] = useState('');
  const [items, setItems] = useState<ChangeLog | null>(null);
  const [itemsState, setItemsState] = useState<'idle' | 'loading' | 'error'>('idle');

  const load = useCallback(() => {
    setState('loading');
    dashChanges(transId).then((x) => { setLog(x); setState('ready'); }).catch((e: Error) => { setErr(e.message); setState('error'); });
  }, [transId]);
  useEffect(() => { load(); }, [load]);

  function pick(nr: string) {
    setSel(nr); setItems(null); setItemsState('loading');
    dashChangeItems(transId, nr).then((x) => { setItems(x); setItemsState('idle'); }).catch(() => setItemsState('error'));
  }

  if (state === 'loading') return <LoadingState text="Reading change documents…" />;
  if (state === 'error') return <ErrorState message={err} onRetry={load} />;
  if (!log) return null;
  if (!log.supported || log.note) return <div className="empty"><p className="muted">{log.note || 'No change log.'}</p></div>;
  if (!log.headers.length) return <div className="empty"><p className="muted">SAP has no change document for {log.objectClass} {log.objectId.replace(/^0+/, '')}.</p></div>;
  return (
    <div className="dd-log">
      <p className="muted dd-note">{log.objectClass} {log.objectId.replace(/^0+/, '')}: {log.total} change document{log.total === 1 ? '' : 's'}{log.truncated ? ' (newest 200 shown)' : ''}. Select one to see the changed fields.</p>
      <div className="table-wrap">
        <table className="table table-click">
          <thead><tr><th>Changed</th><th>By</th><th>Transaction</th><th>Change no.</th></tr></thead>
          <tbody>
            {log.headers.map((h) => (
              <tr key={h.changeNr} className={sel === h.changeNr ? 'dd-sel' : ''} onClick={() => pick(h.changeNr)}>
                <td className="nowrap"><button type="button" className="dd-linkbtn" onClick={(e) => { e.stopPropagation(); pick(h.changeNr); }} aria-pressed={sel === h.changeNr}>{fmtTs(h.at)}</button></td>
                <td>{h.userName || h.user}</td><td>{h.tcode || '—'}</td><td className="matno">{h.changeNr.replace(/^0+/, '')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {itemsState === 'loading' && <LoadingState text="Reading changed fields…" />}
      {itemsState === 'error' && <ErrorState message="The changed fields could not be read." onRetry={() => pick(sel)} />}
      {items && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Table</th><th>Field</th><th>Old</th><th>New</th><th>Type</th></tr></thead>
            <tbody>
              {items.items.map((c, i) => (
                <tr key={`${c.tabname}-${c.tabkey}-${c.fname}-${i}`}>
                  <td className="matno">{c.tabname}</td>
                  <td>{c.fieldText || c.fname}<small className="muted dd-fname"> {c.fname}</small></td>
                  <td>{c.valueOld || <span className="muted">—</span>}</td>
                  <td>{c.valueNew || <span className="muted">—</span>}</td>
                  <td>{{ I: 'Insert', U: 'Update', D: 'Delete', E: 'Delete (single)', J: 'Insert (single)' }[c.changeInd] ?? c.changeInd}</td>
                </tr>
              ))}
              {items.items.length === 0 && <tr><td colSpan={5} className="muted">No item.</td></tr>}
            </tbody>
          </table>
          {items.truncated && <p className="muted dd-note">First 500 of {items.total} items.</p>}
        </div>
      )}
    </div>
  );
}


const phRows = (ph: PhRequest) => [[ph.banner, ph.bannerDesc], [ph.brand, ph.brandDesc], [ph.product, ph.productDesc], [ph.sku, ph.skuDesc], [ph.variant, ph.variantDesc], [ph.scheme, ph.schemeDesc]];

/** Created hierarchy, laid out like T179: path, level no., description */
function PhStructure({ ph }: { ph: PhRequest }) {
  const rows = phRows(ph);
  return (
    <div className="table-wrap">
      <table className="table">
        <caption className="muted" style={{ textAlign: 'left' }}>Filled by the user</caption>
        <thead><tr><th>Product hierarchy</th><th>Level no.</th><th>Prod. desp.</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="mono">{rows.slice(0, i + 1).map((x) => x[0]).join('')}</td>
              <td>{String(i + 1).padStart(2, '0')}</td>
              <td>{r[1]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Before final approval the codes are not generated yet: levels with what was typed */
function PhFilled({ ph }: { ph: PhRequest }) {
  const rows = phRows(ph);
  return (
    <div className="table-wrap">
      <table className="table">
        <caption className="muted" style={{ textAlign: 'left' }}>Filled by the user (codes are generated at final approval)</caption>
        <thead><tr><th>Level</th><th>Code</th><th>Description</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}><td>{PH_LEVELS[i]}</td><td className="mono">{r[0] || '—'}</td><td>{r[1] || '—'}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

/** File type label of a mime type (SAP keeps the name and type only, so this is a type card, not a content preview) */
export const mimeLabel = (m: string): string => {
  const t = (m || '').toLowerCase();
  if (t.includes('pdf')) return 'PDF';
  if (t.startsWith('image/')) return 'Image';
  if (t.includes('sheet') || t.includes('excel') || t.includes('csv')) return 'Spreadsheet';
  if (t.includes('word') || t.includes('document')) return 'Document';
  if (t.includes('presentation') || t.includes('powerpoint')) return 'Presentation';
  if (t.startsWith('text/')) return 'Text';
  return 'File';
};

/** CRS request as created: only the levels that were filled, who raised it and when, the attached document (name and mime type only) */
function CrsFilled({ crs }: { crs: CrsRequest }) {
  const day = (v: string) => (/^\d{8}$/.test(v) ? `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}` : v);
  const levels = ([['CRS product', crs.crsProd, crs.crsProdDesc], ['CRS group', crs.prdGrp, crs.prdGrpDesc], ['CRS SKU group', crs.skuGrp, crs.skuGrpDesc]] as [string, string, string][])
    .filter(([, c, d]) => c || d);
  return (
    <>
      <h4 className="dd-sub">Created details</h4>
      <dl className="kv">
        {levels.map(([n, c, d]) => (
          <div key={n}><dt>{n}</dt><dd>{c ? <span className="mono">{c}</span> : <span className="muted">code after approval</span>}{d ? <> · {d}</> : null}</dd></div>
        ))}
        <div><dt>Raised by</dt><dd>{crs.initiator}{crs.createdOn ? ` · ${day(crs.createdOn)}${crs.createdAt ? ` ${crs.createdAt.slice(0, 2)}:${crs.createdAt.slice(2, 4)}` : ''}` : ''}</dd></div>
        <div><dt>Business vertical</dt><dd>{crs.busVert || '—'}</dd></div>
        <div><dt>SKU size</dt><dd>{crs.skuSize && Number(crs.skuSize) > 0 ? `${Number(crs.skuSize)} ${crs.unit}` : '—'}</dd></div>
        <div><dt>Comments</dt><dd>{crs.comments || '—'}</dd></div>
      </dl>
      <h4 className="dd-sub">Attachment</h4>
      {crs.flName ? (
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12 }}>
          <span aria-hidden style={{ display: 'grid', placeItems: 'center', width: 44, height: 52, borderRadius: 6, border: '1px solid currentColor', fontWeight: 700, fontSize: 11 }}>
            {mimeLabel(crs.flType)}
          </span>
          <span><strong>{crs.flName}</strong><br /><small className="muted">{crs.flType} · file stored in SAP AL11 (/sftproot/CRS_GRP)</small></span>
        </div>
      ) : <p className="muted">None</p>}
      {crs.flName && <AttachmentPreview transId={crs.transactionId} name={crs.flName} type={crs.flType} />}
    </>
  );
}
