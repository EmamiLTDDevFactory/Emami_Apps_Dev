'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { liveApi } from '../lib/liveApi';
import { useTms } from '../lib/store';
import { Card, Pill } from './ui';
import type { Shipment } from '../lib/types';

/* Sender depot checklist of one trip, in working order: truck, OBD, shipment + costing, load plan and check, invoice, e-way bill, goods issue, dispatch notice to the transporter.
   The server works the steps out (backend/tmsSenderFlow.js); the work itself is done in the cards below. The notice is only prepared, never sent from here. */
const MARK = { done: '✓', active: '●', todo: '○' } as const;
const TONE = { done: 'bg-green/10 text-green', active: 'bg-amber/10 text-amber', todo: 'bg-appBg text-inkSoft' } as const;

export default function SenderChecklist({ s, busy }: { s: Shipment; busy: boolean }) {
  const t = useTms();
  const [steps, setSteps] = useState<{ key: string; label: string; state: 'done' | 'active' | 'todo'; detail: string }[] | null>(null);
  const [wait, setWait] = useState(false);
  const stamp = `${s.status}|${s.vehicleNo}|${s.log?.length ?? 0}|${s.invoices?.length ?? 0}|${s.transporterNotice?.preparedAt ?? ''}`;
  const load = useCallback(() => { liveApi.tripSteps(s.sin).then((r) => setSteps(r.steps)).catch(() => setSteps(null)); }, [s.sin]);
  useEffect(() => { if (!busy) load(); }, [load, busy, stamp]);
  if (!steps) return null;
  const done = steps.filter((x) => x.state === 'done').length;
  const prepare = async () => { setWait(true); try { const r = await t.cmd({ type: 'intimateTransporter', sin: s.sin }); if (r !== undefined) t.toast('Dispatch notice prepared (not sent)'); load(); } finally { setWait(false); } };
  return (
    <Card title="Sender depot checklist" right={<Pill tone={done === steps.length ? 'green' : 'amber'}>{done}/{steps.length}</Pill>}>
      <ol className="grid gap-1.5 md:grid-cols-2">
        {steps.map((x, k) => <li key={x.key} className={`rounded-lg px-2.5 py-1.5 text-xs ${TONE[x.state]}`}>
          <b>{MARK[x.state]} {k + 1}. {x.label}</b><div className="font-normal opacity-90">{x.detail}</div>
          {x.key === 'intimate' && x.state === 'active' && t.can('trip.manage') && <button className="btn-primary mt-1 !px-2 !py-0.5 text-xs" disabled={busy || wait} onClick={() => void prepare()}>Prepare notice to the transporter</button>}
        </li>)}
      </ol>
      {s.transporterNotice && <details className="mt-2 text-xs"><summary className="cursor-pointer font-bold text-inkSoft">Notice to {s.transporterNotice.to || s.transporterNotice.carrier || 'the transporter'} (prepared, not sent)</summary><pre className="mt-1 whitespace-pre-wrap rounded-lg bg-appBg p-2 font-sans">{s.transporterNotice.subject}{'\n\n'}{s.transporterNotice.text}</pre></details>}
    </Card>
  );
}
