'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useMdm } from '@/lib/store';
import {
  PhRequest, PhTask, PhCostCenter, PhLevelRow, fetchCostCenters, fetchLevel, fetchRequest, fetchTasks, phApprove, phAssignCostCenter, phFieldsOf, phReject, phSendBack,
} from '@/lib/phApi';
import { PH_LEVELS } from '@/lib/valueHelps';
import { ErrorState, LoadingState } from '../ui';

/** OData v2 dates arrive as "/Date(1796083200000)/" */
const odataDay = (v: string | null): string => {
  const m = /\/Date\((-?\d+)/.exec(String(v ?? ''));
  if (m) return new Date(Number(m[1])).toISOString().slice(0, 10);
  return String(v ?? '').slice(0, 10);
};

const STEP: Record<string, string> = { I: 'Raised', A: 'Waiting for approval', C: 'Waiting for cost centre', D: 'Done' };

/** A product hierarchy request: what the initiator filled, and (for the approver) approve / send back / reject / assign cost centre. */
export default function PhRequestView({ transId }: { transId: string }) {
  const { notify } = useMdm();
  const [req, setReq] = useState<PhRequest | null>(null);
  const [task, setTask] = useState<PhTask | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [acting, setActing] = useState(false);
  const [cost, setCost] = useState('');
  const [actErr, setActErr] = useState('');
  const [made, setMade] = useState<Record<string, PhLevelRow | null>>({});
  const [ccs, setCcs] = useState<PhCostCenter[]>([]);

  const load = useCallback(() => {
    const key = transId.replace(/^0+/, '');
    setState('loading');
    Promise.all([fetchRequest(transId), fetchTasks().catch(() => [] as PhTask[])])
      .then(([r, ts]) => {
        setReq(r);
        setTask(ts.find((t) => t.transactionId.replace(/^0+/, '') === key) ?? null);
        setError(''); setState('ready');
      })
      .catch((e: Error) => { setError(e.message); setState('error'); });
  }, [transId]);
  useEffect(load, [load]);
  useEffect(() => {
    // what exists in T179 for this request's codes (level rows, path = codes of the levels so far)
    setMade({});
    if (!req || !req.scheme) return;
    const codes = [req.banner, req.brand, req.product, req.sku, req.variant, req.scheme];
    let path = '';
    codes.forEach((c, i) => {
      const parent = path; path += c;
      const full = path;
      fetchLevel(i, parent).then((rs) => setMade((m) => ({ ...m, [full]: rs.find((r) => r.prodh === full) ?? null })))
        .catch(() => undefined);
    });
  }, [req]);
  useEffect(() => {
    if (task?.mode === 'C') fetchCostCenters("", 500).then(setCcs).catch(() => setCcs([]));
  }, [task?.mode]);

  async function run(what: 'approve' | 'cost' | 'reject' | 'back') {
    if (!req || !task) return;
    setActing(true); setActErr('');
    try {
      let res: PhRequest;
      if (what === 'approve') {
        res = await phApprove(task.wiId, phFieldsOf([
          { code: req.banner, text: req.bannerDesc }, { code: req.brand, text: req.brandDesc }, { code: req.product, text: req.productDesc },
          { code: req.sku, text: req.skuDesc }, { code: req.variant, text: req.variantDesc }, { code: req.scheme, text: req.schemeDesc }]));
      } else if (what === 'cost') {
        const cc = cost.trim().toUpperCase();
        if (!cc) throw new Error('Enter the cost centre first.');
        res = await phAssignCostCenter(task.wiId, cc);
      } else res = what === 'reject' ? await phReject(task.wiId) : await phSendBack(task.wiId);
      notify('success', res.message || 'Done');
      load();
    } catch (e) {
      setActErr(e instanceof Error ? e.message : 'The action failed.');
    } finally { setActing(false); }
  }

  if (state === 'loading') return <section className="card"><LoadingState /></section>;
  if (state === 'error' || !req) return <section className="card"><ErrorState message={error || 'The request could not be read.'} onRetry={load} /></section>;

  const rows = [
    [req.banner, req.bannerDesc], [req.brand, req.brandDesc], [req.product, req.productDesc],
    [req.sku, req.skuDesc], [req.variant, req.variantDesc], [req.scheme, req.schemeDesc],
  ];
  return (
    <>
      <section className="card ph-view-screen">
        <div className="card-bar">
          <div className="block-head"><h2>Product hierarchy request {req.transactionId.replace(/^0+/, '')}</h2></div>
          <Link href="/admin/worklist" className="btn btn-ghost btn-sm">Back to Work Inbox</Link>
        </div>
        <p className="muted">
          {STEP[req.step] ?? req.step} · raised by {req.initiator}{req.createdOn ? ` on ${odataDay(req.createdOn)}` : ''}
          {req.hierarchy ? ` · hierarchy ${req.hierarchy}` : ''}{req.costCenter ? ` · cost centre ${req.costCenter}${req.costCenterDesc ? ` (${req.costCenterDesc})` : ''}` : ''}
        </p>
      </section>

      <section className="card card-flush ph-view-screen">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Level</th><th>Code</th><th>Description</th></tr></thead>
            <tbody>
              {PH_LEVELS.map((name, i) => (
                <tr key={name}>
                  <td>{name}</td>
                  <td className="mono">{rows[i][0] || <span className="muted">generated after final approval</span>}</td>
                  <td>{rows[i][1] || <span className="muted">-</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {req.scheme && (
        <section className="card card-flush ph-view-screen">
          <div className="card-bar"><div className="block-head"><h2>Created in the SAP hierarchy (T179)</h2></div></div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Product hierarchy</th><th>Level no.</th><th>Prod. desp.</th><th>In SAP</th></tr></thead>
              <tbody>
                {rows.map((r, i) => {
                  const part = rows.slice(0, i + 1);
                  // a level whose code is not generated yet (or any level above it) has no real path: never show a shortened one
                  const complete = part.every((x) => !!x[0]);
                  const path = complete ? part.map((x) => x[0]).join('') : '';
                  const hit = complete ? made[path] : undefined;
                  return (
                    <tr key={PH_LEVELS[i]}>
                      <td className="mono">{complete ? path : <span className="muted">new · code after final approval</span>}</td>
                      <td>{String(i + 1).padStart(2, '0')}</td>
                      <td>{hit?.text || r[1]}</td>
                      <td>{!complete ? <span className="muted">to be created</span> : hit ? 'Yes' : hit === null ? <span className="muted">not found</span> : <span className="muted">checking…</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="card ph-view-screen">
        {actErr && <p className="err small" role="alert" style={{ whiteSpace: 'pre-line' }}>{actErr}</p>}
        {!task ? (
          <p className="muted">This request is not waiting for your action.</p>
        ) : task.mode === 'C' ? (
          <span className="su-actions" style={{ justifyContent: 'flex-start', gap: 8 }}>
            <input aria-label="Cost centre" placeholder="BEH…" list="ph-ccs" value={cost} style={{ width: 200 }} onChange={(e) => setCost(e.target.value)} />
            <datalist id="ph-ccs">{ccs.filter((c) => c.kostl.startsWith('BEH')).map((c) => <option key={c.kostl} value={c.kostl}>{c.text}</option>)}</datalist>
            <button type="button" className="btn btn-primary" disabled={acting} onClick={() => run('cost')}>Assign cost centre</button>
          </span>
        ) : (
          <span className="su-actions" style={{ justifyContent: 'flex-start', gap: 8 }}>
            <button type="button" className="btn btn-primary" disabled={acting} onClick={() => run('approve')}>Approve</button>
            <button type="button" className="btn btn-ghost" disabled={acting} onClick={() => run('back')}>Send back</button>
            <button type="button" className="btn btn-ghost btn-danger-ghost" disabled={acting} onClick={() => run('reject')}>Reject</button>
          </span>
        )}
      </section>
    </>
  );
}
