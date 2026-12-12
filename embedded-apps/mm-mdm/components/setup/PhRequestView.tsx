'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useMdm } from '@/lib/store';
import {
  PhRequest, PhTask, PhCostCenter, fetchCostCenters, fetchRequest, fetchTasks, phApprove, phAssignCostCenter, phResubmit, fetchPhComments, PhComment, phFieldsOf, phReject, phSendBack,
} from '@/lib/phApi';
import { PH_LEVELS } from '@/lib/valueHelps';
import { ErrorState, LoadingState } from '../ui';
import SuccessModal from './SuccessModal';
import ErrorModal from './ErrorModal';

/** OData v2 dates arrive as "/Date(1796083200000)/" */
const odataDay = (v: string | null): string => {
  const m = /\/Date\((-?\d+)/.exec(String(v ?? ''));
  if (m) return new Date(Number(m[1])).toISOString().slice(0, 10);
  return String(v ?? '').slice(0, 10);
};

const STEP: Record<string, string> = { I: 'Raised', A: 'Waiting for approval', C: 'Waiting for cost centre', D: 'Done' };

/** Title shown on the success popup per action - same "shared smooth success popup" the initiator's
 * own submit already shows (see HierarchyCrs.tsx), now wired into the reviewer/approver actions here too. */
const ACTION_TITLE: Record<string, string> = {
  approve: 'Approved', resubmit: 'Resubmitted', cost: 'Cost centre assigned', reject: 'Rejected', back: 'Sent back',
};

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
  const [note, setNote] = useState('');
  const [comments, setComments] = useState<PhComment[]>([]);
  const [ccs, setCcs] = useState<PhCostCenter[]>([]);
  const [success, setSuccess] = useState<{ title: string; message?: string } | null>(null);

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
  const loadComments = useCallback(() => { fetchPhComments(transId).then(setComments).catch(() => setComments([])); }, [transId]);
  useEffect(loadComments, [loadComments]);
  useEffect(() => {
    if (task?.mode === 'C') fetchCostCenters("", 500).then(setCcs).catch(() => setCcs([]));
  }, [task?.mode]);

  async function run(what: 'approve' | 'cost' | 'reject' | 'back' | 'resubmit') {
    if (!req || !task) return;
    setActing(true); setActErr('');
    try {
      let res: PhRequest & { commentError?: string };
      const n = { comment: note.trim(), transactionId: req.transactionId };
      if (what === 'approve') {
        res = await phApprove(task.wiId, phFieldsOf([
          { code: req.banner, text: req.bannerDesc }, { code: req.brand, text: req.brandDesc }, { code: req.product, text: req.productDesc },
          { code: req.sku, text: req.skuDesc }, { code: req.variant, text: req.variantDesc }, { code: req.scheme, text: req.schemeDesc }]), n);
      } else if (what === 'resubmit') {
        res = await phResubmit(task.wiId, n) as unknown as PhRequest & { commentError?: string };
      } else if (what === 'cost') {
        const cc = cost.trim().toUpperCase();
        if (!cc) throw new Error('Enter the cost centre first.');
        res = await phAssignCostCenter(task.wiId, cc, n);
      } else res = what === 'reject' ? await phReject(task.wiId, n) : await phSendBack(task.wiId, n);
      if (res.commentError) notify('error', res.commentError); else setSuccess({ title: ACTION_TITLE[what] ?? 'Done', message: res.message });
      setNote('');
      load();
      loadComments();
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


      {comments.length > 0 && (
        <section className="card card-flush ph-view-screen">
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

      <section className="card ph-view-screen">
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
      {actErr && <ErrorModal message={actErr} onClose={() => setActErr('')} />}
      {success && <SuccessModal title={success.title} message={success.message} onClose={() => setSuccess(null)} />}
    </>
  );
}
