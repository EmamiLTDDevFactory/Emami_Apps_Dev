'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { CrsRequest, CrsTask, PhComment, crsApprove, crsReject, crsResubmit, crsSendBack, fetchCrsRequest, fetchCrsTasks, fetchPhComments } from '@/lib/phApi';
import { IconFile } from '../icons';
import AttachmentPreview from './AttachmentPreview';
import { ErrorState, LoadingState } from '../ui';
import SuccessModal from './SuccessModal';
import ErrorModal from './ErrorModal';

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
  const [note, setNote] = useState('');
  const [comments, setComments] = useState<PhComment[]>([]);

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
  const loadComments = useCallback(() => { fetchPhComments(transId).then(setComments).catch(() => setComments([])); }, [transId]);
  useEffect(loadComments, [loadComments]);

  async function run(what: 'approve' | 'reject' | 'back' | 'resubmit') {
    if (!task || !req) return;
    setActing(true); setActErr('');
    try {
      const n = { note: note.trim(), transactionId: req.transactionId };
      const res = what === 'resubmit' ? await crsResubmit(task.wiId, n) : what === 'approve'
        ? await crsApprove(task.wiId, { skuSize: req.skuSize && Number(req.skuSize) > 0 ? req.skuSize : '', unit: req.unit ?? '', comments: req.comments ?? '', ...n })
        : what === 'reject' ? await crsReject(task.wiId, n) : await crsSendBack(task.wiId, n);
      setSuccess({ title: what === 'approve' ? 'Approved' : what === 'reject' ? 'Rejected' : what === 'resubmit' ? 'Resubmitted' : 'Sent back', message: res.message });
      if (res.commentError) setActErr(res.commentError);
      setNote('');
      load();
      loadComments();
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
      {actErr && <ErrorModal message={actErr} onClose={() => setActErr('')} />}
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

      {comments.length > 0 && (
        <section className="card card-flush crs-view-screen">
          <div className="card-bar"><div className="block-head"><h2>Comments</h2></div></div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>When</th><th>By</th><th>Action</th><th>Comment</th></tr></thead>
              <tbody>
                {comments.map((c) => (
                  <tr key={c.seq}>
                    <td>{c.at ? `${c.at.slice(0, 4)}-${c.at.slice(4, 6)}-${c.at.slice(6, 8)} ${c.at.slice(8, 10)}:${c.at.slice(10, 12)}` : ''}</td>
                    <td>{c.author}</td>
                    <td>{({ A: 'Approved', B: 'Sent back', R: 'Rejected', C: 'Cost centre', S: 'Resubmitted' } as Record<string, string>)[c.action] ?? c.action}</td>
                    <td style={{ whiteSpace: 'pre-wrap' }}>{c.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="card crs-view-screen">
        {task && (
          <label className="field" style={{ marginBottom: 12 }}>
            <span className="field-label">Comment (optional) <span className="muted">{note.length}/255</span></span>
            <textarea rows={2} maxLength={255} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason or remark, saved with your action" style={{ width: '100%' }} />
          </label>
        )}
        {!task ? (
          <p className="muted">This request is not waiting for your action.</p>
        ) : task.mode === 'S' ? (
          <>
            <p className="muted" style={{ marginBottom: 8 }}>This request was sent back to you. Send it to the reviewers again, or withdraw it.</p>
            <span className="su-actions" style={{ justifyContent: 'flex-start', gap: 8 }}>
              <button type="button" className="btn btn-primary" disabled={acting} onClick={() => run('resubmit')}>Resubmit</button>
              <button type="button" className="btn btn-ghost btn-danger-ghost" disabled={acting} onClick={() => run('reject')}>Reject (withdraw)</button>
            </span>
          </>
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
