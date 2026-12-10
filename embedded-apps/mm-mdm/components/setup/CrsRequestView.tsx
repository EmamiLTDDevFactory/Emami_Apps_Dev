'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { CrsRequest, CrsTask, crsApprove, crsReject, fetchCrsRequest, fetchCrsTasks } from '@/lib/phApi';
import { IconFile } from '../icons';
import AttachmentPreview from './AttachmentPreview';
import { ErrorState, LoadingState } from '../ui';
import SuccessModal from './SuccessModal';

const odataDay = (v: string | null | undefined): string => {
  const s = String(v ?? '');
  const m = /\/Date\((-?\d+)/.exec(s);
  if (m) return new Date(Number(m[1])).toISOString().slice(0, 10);
  return /^\d{8}$/.test(s) ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : s.slice(0, 10);
};
const STEP: Record<string, string> = { A: 'Waiting for approval', C: 'Created' };

/** A CRS product grouping request: what the initiator filled (with the attached document's name and type), and Approve / Reject for the approver. */
export default function CrsRequestView({ transId }: { transId: string }) {
  const [success, setSuccess] = useState<{ title: string; message?: string } | null>(null);
  const [req, setReq] = useState<CrsRequest | null>(null);
  const [task, setTask] = useState<CrsTask | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [acting, setActing] = useState(false);
  const [actErr, setActErr] = useState('');

  const load = useCallback(() => {
    const key = transId.replace(/^0+/, '');
    setState('loading');
    Promise.all([fetchCrsRequest(transId), fetchCrsTasks().catch(() => [] as CrsTask[])])
      .then(([r, ts]) => {
        setReq(r);
        setTask(ts.find((t) => t.transactionId.replace(/^0+/, '') === key) ?? null);
        setError(''); setState('ready');
      })
      .catch((e: Error) => { setError(e.message); setState('error'); });
  }, [transId]);
  useEffect(load, [load]);

  async function run(what: 'approve' | 'reject') {
    if (!task || !req) return;
    setActing(true); setActErr('');
    try {
      const res = what === 'approve'
        ? await crsApprove(task.wiId, { skuSize: req.skuSize && Number(req.skuSize) > 0 ? req.skuSize : '', unit: req.unit ?? '', comments: req.comments ?? '' })
        : await crsReject(task.wiId);
      setSuccess({ title: what === 'approve' ? 'Approved' : 'Rejected', message: res.message });
      load();
    } catch (e) {
      setActErr(e instanceof Error ? e.message : 'The action failed.');
    } finally { setActing(false); }
  }

  if (state === 'loading') return <section className="card"><LoadingState /></section>;
  if (state === 'error' || !req) return <section className="card"><ErrorState message={error || 'The request could not be read.'} onRetry={load} /></section>;

  const rows: [string, string, string][] = [
    ['CRS product', req.crsProd, req.crsProdDesc], ['CRS group', req.prdGrp, req.prdGrpDesc], ['CRS SKU group', req.skuGrp, req.skuGrpDesc],
  ];
  const shown = rows.filter(([, c, d]) => c || d); // only the levels this request has
  return (
    <>
      {success && <SuccessModal title={success.title} message={success.message} onClose={() => setSuccess(null)} />}
      <section className="card crs-view-screen">
        <div className="card-bar">
          <div className="block-head"><h2>CRS group request {req.transactionId.replace(/^0+/, '')}</h2></div>
          <Link href="/admin/worklist" className="btn btn-ghost btn-sm">Back to Work Inbox</Link>
        </div>
        <p className="muted">{STEP[req.step] ?? req.step} · raised by {req.initiator}{req.createdOn ? ` on ${odataDay(req.createdOn)}` : ''}</p>
      </section>

      <section className="card card-flush crs-view-screen">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Level</th><th>Code</th><th>Description</th></tr></thead>
            <tbody>
              {shown.map(([n, c, d]) => (
                <tr key={n}><td>{n}</td><td className="mono">{c || <span className="muted">generated after approval</span>}</td><td>{d || '-'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="kv" style={{ padding: 16 }}>
          <div><dt>Business vertical</dt><dd>{req.busVert || '-'}</dd></div>
          <div><dt>SKU size</dt><dd>{req.skuSize && Number(req.skuSize) > 0 ? `${Number(req.skuSize)} ${req.unit}` : '-'}</dd></div>
          <div><dt>Comments</dt><dd>{req.comments || '-'}</dd></div>
          <div><dt>Document attached</dt><dd>{req.flName ? <><IconFile size={14} /> {req.flName} <span className="muted">· {req.flType}</span></> : <span className="muted">None</span>}</dd></div>
        </dl>
        {req.flName && <div style={{ padding: '0 16px 16px' }}><AttachmentPreview transId={req.transactionId} name={req.flName} type={req.flType} /></div>}
      </section>

      <section className="card crs-view-screen">
        {actErr && <p className="err small" role="alert" style={{ whiteSpace: 'pre-line' }}>{actErr}</p>}
        {!task ? (
          <p className="muted">This request is not waiting for your action.</p>
        ) : (
          <span className="su-actions" style={{ justifyContent: 'flex-start', gap: 8 }}>
            <button type="button" className="btn btn-primary" disabled={acting} onClick={() => run('approve')}>Approve</button>
            <button type="button" className="btn btn-ghost btn-danger-ghost" disabled={acting} onClick={() => run('reject')}>Reject</button>
          </span>
        )}
      </section>
    </>
  );
}
