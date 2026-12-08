'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { liveApi } from '../lib/liveApi';
import { useTms } from '../lib/store';
import { Card, Pill } from './ui';
import { askConfirm } from '../lib/dialog';
import type { Shipment } from '../lib/types';

/* Receiving depot checklist of one trip: damage / shortage check, charges, shipment costing closure, goods receipt (MIGO, posted from here), POD.
   The server works the steps out (backend/tmsSenderFlow.js receiverSteps). The receipt and POD forms are the cards below. */
const MARK = { done: '✓', active: '●', todo: '○' } as const;
const TONE = { done: 'bg-green/10 text-green', active: 'bg-amber/10 text-amber', todo: 'bg-appBg text-inkSoft' } as const;

export default function ReceiverChecklist({ s, busy }: { s: Shipment; busy: boolean }) {
  const t = useTms();
  const [steps, setSteps] = useState<{ key: string; label: string; state: 'done' | 'active' | 'todo'; detail: string }[] | null>(null);
  const [wait, setWait] = useState(false);
  const stamp = `${s.status}|${s.log?.length ?? 0}|${s.receipt?.chargesApproval ?? ''}|${s.migo?.materialDocument ?? ''}|${s.costClosed?.at ?? ''}|${s.pod?.fileId ?? ''}`;
  const load = useCallback(() => { liveApi.tripSteps(s.sin).then((r) => setSteps(r.receiver)).catch(() => setSteps(null)); }, [s.sin]);
  useEffect(() => { if (!busy) load(); }, [load, busy, stamp]);
  if (!steps) return null;
  const done = steps.filter((x) => x.state === 'done').length;
  const ready = !!s.receipt && !['Pending', 'Rejected'].includes(s.receipt.chargesApproval);
  const run = async (c: Record<string, unknown>, ok: string) => { setWait(true); try { const r = await t.cmd(c) as { message?: string } | undefined; if (r !== undefined) t.toast(r?.message || ok); load(); } finally { setWait(false); } };
  const migo = async (test: boolean) => {
    if (!test && !(await askConfirm('Post the goods receipt (MIGO) for this PO in SAP? This books the stock at the receiving depot.', { okLabel: 'Post goods receipt' }))) return;
    await run({ type: 'postGoodsReceipt', sin: s.sin, test }, test ? 'Check passed' : 'Goods receipt posted');
  };
  return (
    <Card title="Receiving depot checklist" right={<Pill tone={done === steps.length ? 'green' : 'amber'}>{done}/{steps.length}</Pill>}>
      <ol className="grid gap-1.5 md:grid-cols-2">
        {steps.map((x, k) => <li key={x.key} className={`rounded-lg px-2.5 py-1.5 text-xs ${TONE[x.state]}`}>
          <b>{MARK[x.state]} {k + 1}. {x.label}</b><div className="font-normal opacity-90">{x.detail}</div>
          {x.key === 'costing' && x.state !== 'done' && ready && t.can('trip.manage') && <button className="btn-primary mt-1 !px-2 !py-0.5 text-xs" disabled={busy || wait} onClick={() => void run({ type: 'closeCosting', sin: s.sin }, 'Shipment costing closed')}>Close shipment costing</button>}
          {x.key === 'migo' && x.state !== 'done' && ready && t.can('trip.manage') && <div className="mt-1 flex gap-2"><button className="btn-ghost !px-2 !py-0.5 text-xs" disabled={busy || wait} onClick={() => void migo(true)}>Check in SAP</button><button className="btn-primary !px-2 !py-0.5 text-xs" disabled={busy || wait} onClick={() => void migo(false)}>Post goods receipt</button></div>}
          {x.key === 'pod' && x.state !== 'done' && s.receipt && <div className="mt-1 hint">Upload it in the Proof of delivery card below.</div>}
        </li>)}
      </ol>
    </Card>
  );
}
