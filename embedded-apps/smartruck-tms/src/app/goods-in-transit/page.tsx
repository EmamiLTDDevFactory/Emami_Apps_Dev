'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { liveApi, type GitRow } from '../../lib/liveApi';
import { Card, PageHead, Pill } from '../../components/ui';
import { TableWrap, Td, Th } from '../../components/dp/common';

/* Goods in transit (GIT): trucks that have left a plant and are not yet received. Planner roles see all; depots only their plants. */
export default function Page() {
  const [rows, setRows] = useState<GitRow[] | null>(null), [late, setLate] = useState(0), [err, setErr] = useState(''), [q, setQ] = useState('');
  const load = useCallback(() => { setErr(''); liveApi.planGit().then((r) => { setRows(r.rows); setLate(r.late); }).catch((e: Error) => { setErr(e.message); setRows([]); }); }, []);
  useEffect(() => { load(); }, [load]);
  const shown = (rows ?? []).filter((r) => !q || `${r.from} ${r.to} ${r.vehicleNo} ${r.poNumber} ${r.sin}`.toLowerCase().includes(q.toLowerCase()));
  const fmt = (x: string) => (x ? new Date(x).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }) : '—');
  return (
    <div className="space-y-3">
      <PageHead title="Goods in Transit" sub="Trucks that left the plant and are not received yet" right={<button className="btn-ghost" onClick={load}>Refresh</button>} />
      {err && <div className="card border-red p-3 text-sm text-red">{err}</div>}
      <div className="flex flex-wrap items-center gap-3 text-sm"><span><b>{rows?.length ?? 0}</b> truck(s) on the road</span>{late > 0 && <Pill tone="red">{late} past ETA</Pill>}<span className="flex-1" /><input type="search" className="input w-56" placeholder="Plant, vehicle or PO" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Card pad={false}>
        <TableWrap max="70vh"><thead><tr><Th>From</Th><Th>To</Th><Th>PO</Th><Th>Vehicle</Th><Th>Left</Th><Th n>Hours on road</Th><Th>ETA</Th><Th>Status</Th></tr></thead><tbody>
          {shown.map((r) => <tr key={r.sin}><Td><b>{r.from}</b></Td><Td><b>{r.to}</b></Td><Td>{r.poNumber || '—'}</Td><Td>{r.vehicleNo || r.sin}</Td><Td>{fmt(r.departedAt)}</Td><Td n>{r.hours ?? '—'}</Td><Td>{fmt(r.etaAt)}</Td>
            <Td>{r.late ? <Pill tone="red">Past ETA{r.delayH ? ` · ${r.delayH} h` : ''}</Pill> : <Pill tone="blue">{r.status}</Pill>}</Td></tr>)}
        </tbody></TableWrap>
        {rows && shown.length === 0 && !err && <div className="p-4 text-sm text-inkSoft">No goods in transit.</div>}
        {rows === null && <div className="p-4 text-sm text-inkSoft">Loading…</div>}
      </Card>
    </div>
  );
}
