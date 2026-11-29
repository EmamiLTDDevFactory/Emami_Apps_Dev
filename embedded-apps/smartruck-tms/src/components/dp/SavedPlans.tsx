'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { liveApi, type PlanDetail, type PlanPo, type PlanSummary } from '../../lib/liveApi';
import { Card, Pill } from '../ui';
import { Bar, TableWrap, Td, Th, f0, small } from './common';

/* Plans the planner saved from the Raam Baan / Pinaka sheets, and the SAP stock transport orders that follow from them: ONE PO per supplying plant -> receiving plant pair, every
   planned material of the pair as an item. "Check in SAP" runs SAP's own validation and creates nothing; "Create" posts the PO and shows the PO number. */
const tone = (p: PlanPo) => (p.status === 'Created' ? 'green' : p.status === 'Failed' ? 'red' : p.check ? (p.check.ok ? 'blue' : 'amber') : 'gray');
const label = (p: PlanPo) => (p.status === 'Created' ? `PO ${p.poNumber}` : p.status === 'Failed' ? 'Failed' : p.check ? (p.check.ok ? 'Checked OK' : 'Check failed') : 'Not created');

export function SavedPlans({ canPo, canSave, toast, refreshKey }: { canPo: boolean; canSave: boolean; toast: (m: string, kind?: 'ok' | 'err') => void; refreshKey: number }) {
  const [list, setList] = useState<PlanSummary[]>([]), [open, setOpen] = useState<PlanDetail | null>(null), [busy, setBusy] = useState(''), [err, setErr] = useState(''), [show, setShow] = useState<Record<string, boolean>>({}), [q, setQ] = useState('');
  const load = useCallback(() => { liveApi.planList().then((r) => { setList(r.plans); setErr(''); }).catch((e: Error) => setErr(e.message)); }, []);
  useEffect(() => { load(); }, [load, refreshKey]);
  const openPlan = async (id: number) => { try { setOpen(await liveApi.planGet(id)); setShow({}); } catch (e) { toast((e as Error).message, 'err'); } };
  const run = async (keys: string[] | undefined, test: boolean) => {
    if (!open) return;
    const todo = (keys ?? open.pos.filter((p) => p.status !== 'Created').map((p) => p.key)).length;
    if (!test && !window.confirm(`Create ${todo} stock transport order${todo === 1 ? '' : 's'} in SAP now?\n\nThis posts real documents. Use "Check in SAP" first to validate.`)) return;
    setBusy(test ? 'check' : 'create');
    try {
      const r = await liveApi.planSto(open.id, { keys, test });
      setOpen({ ...open, ...r, lines: open.lines });
      const n = r.pos.filter((p) => p.status === 'Created' && (!keys || keys.includes(p.key))).length, f = r.pos.filter((p) => p.status === 'Failed').length;
      toast(test ? `${r.processed} PO${r.processed === 1 ? '' : 's'} checked in SAP` : `${n} PO${n === 1 ? '' : 's'} created${f ? `, ${f} failed - see the message` : ''}`, !test && f ? 'err' : 'ok'); load();
    } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(''); }
  };
  const del = async () => { if (!open || !window.confirm('Delete this saved plan?')) return; try { await liveApi.planDelete(open.id); setOpen(null); toast('Plan deleted'); load(); } catch (e) { toast((e as Error).message, 'err'); } };

  if (open) {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean), pos = open.pos.filter((p) => !words.length || words.every((w) => `${p.from} ${p.to} ${p.ref} ${p.poNumber ?? ''} ${p.items.map((i) => `${i.matnr} ${i.desc}`).join(' ')}`.toLowerCase().includes(w)));
    const created = open.pos.filter((p) => p.status === 'Created').length, failed = open.pos.filter((p) => p.status === 'Failed').length, left = open.pos.length - created;
    return (
      <div className="space-y-3">
        <Bar><button className="btn-ghost !py-1.5 !text-xs" onClick={() => { setOpen(null); load(); }}>← All saved plans</button>
          <b className="text-sm text-ink">Plan #{open.id}{open.name ? ` · ${open.name}` : ''}</b><span className="font-normal">for {open.planDate} · {open.division || 'CCD + HCD'} · saved {new Date(open.savedAt).toLocaleString('en-IN')} by {open.by}</span></Bar>
        <Card>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span><b>{open.lineCount}</b> plan lines</span><span><b>{open.pos.length}</b> POs <span className="hint">(one per supplying → receiving plant)</span></span>
            <Pill tone="green">{created} created</Pill>{failed > 0 && <Pill tone="red">{failed} failed</Pill>}<Pill tone="gray">{left} to create</Pill>
            <span className="flex-1" />
            <input type="search" className={small + ' w-56'} placeholder="Plant, material or PO" value={q} onChange={(e) => setQ(e.target.value)} />
            {canPo && <><button className="btn-ghost !py-1.5 !text-xs" disabled={!!busy || left === 0} onClick={() => void run(undefined, true)}>{busy === 'check' ? 'Checking…' : 'Check all in SAP'}</button>
              <button className="btn-primary !py-1.5 !text-xs" disabled={!!busy || left === 0} onClick={() => void run(undefined, false)}>{busy === 'create' ? 'Creating…' : `Create ${left} PO${left === 1 ? '' : 's'} in SAP`}</button></>}
            {canSave && created === 0 && <button className="btn-ghost !py-1.5 !text-xs text-red" disabled={!!busy} onClick={() => void del()}>Delete plan</button>}
          </div>
          {!canPo && <div className="hint mt-2">Your role can view saved plans but not create POs in SAP.</div>}
        </Card>
        <TableWrap max="68vh"><thead><tr><Th>#</Th><Th>From</Th><Th>To</Th><Th>Type</Th><Th n>Materials</Th><Th n>Pieces</Th><Th>Status</Th><Th>SAP message</Th><Th>{canPo ? 'Action' : ''}</Th></tr></thead><tbody>
          {pos.map((p) => { const qty = p.items.reduce((a, i) => a + i.qty, 0), msg = p.status === 'Created' ? p.message : p.status === 'Failed' ? p.message : p.check?.message; return (
            <React.Fragment key={p.key}>
              <tr className="cursor-pointer hover:bg-appBg/60" onClick={() => setShow({ ...show, [p.key]: !show[p.key] })}>
                <Td>{show[p.key] ? '▾' : '▸'} {p.n}</Td><Td><b>{p.from}</b></Td><Td><b>{p.to}</b></Td><Td>{p.kind}</Td><Td n>{p.items.length}</Td><Td n>{f0(qty)}</Td>
                <Td><Pill tone={tone(p)}>{label(p)}</Pill></Td><Td className={p.status === 'Failed' || p.check?.ok === false ? 'text-red' : 'text-inkSoft'}>{msg}</Td>
                <Td>{canPo && p.status !== 'Created' && <span className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                  <button className="rounded-lg border border-border px-2 py-0.5 text-[11px] font-bold" disabled={!!busy} onClick={() => void run([p.key], true)}>Check</button>
                  <button className="rounded-lg border border-border bg-rust px-2 py-0.5 text-[11px] font-bold text-white" disabled={!!busy} onClick={() => void run([p.key], false)}>Create</button></span>}</Td>
              </tr>
              {show[p.key] && <tr><td colSpan={9} className="bg-appBg/50 p-3">
                <div className="mb-1 text-xs text-inkSoft">Reference in SAP: <b>{p.ref}</b>{p.createdAt ? ` · created ${new Date(p.createdAt).toLocaleString('en-IN')} by ${p.createdBy}` : ''}{p.existing ? ' · already existed' : ''}</div>
                <TableWrap max="30vh"><thead><tr><Th>Material</Th><Th>Description</Th><Th n>Cases</Th><Th n>Pieces</Th></tr></thead><tbody>
                  {p.items.map((i) => <tr key={i.matnr}><Td><b>{i.matnr}</b></Td><Td>{i.desc}</Td><Td n>{f0(i.cases)}</Td><Td n>{f0(i.qty)}</Td></tr>)}
                </tbody></TableWrap></td></tr>}
            </React.Fragment>); })}
        </tbody></TableWrap>
        {pos.length === 0 && <div className="hint">No PO matches.</div>}
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {err && <div className="card border-red p-3 text-sm text-red">{err}</div>}
      <p className="text-xs text-inkSoft">Plans saved from the planning sheets. Open one to see the SAP stock transport orders it makes (one PO per supplying → receiving plant, all materials as items) and to create them in SAP.</p>
      <TableWrap max="68vh"><thead><tr><Th>Plan</Th><Th>Plan date</Th><Th>Saved</Th><Th>By</Th><Th>Division</Th><Th n>Lines</Th><Th n>POs</Th><Th n>Created</Th><Th n>Failed</Th></tr></thead><tbody>
        {list.map((p) => (
          <tr key={p.id} className="cursor-pointer hover:bg-appBg/60" onClick={() => void openPlan(p.id)}>
            <Td><b>#{p.id}</b>{p.name ? ` · ${p.name}` : ''}</Td><Td>{p.planDate}</Td><Td>{new Date(p.savedAt).toLocaleString('en-IN')}</Td><Td>{p.by}</Td><Td>{p.division || 'CCD + HCD'}</Td>
            <Td n>{f0(p.lineCount)}</Td><Td n>{p.pos}</Td><Td n className={p.created ? 'text-green' : ''}>{p.created}</Td><Td n className={p.failed ? 'font-bold text-red' : ''}>{p.failed}</Td>
          </tr>))}
      </tbody></TableWrap>
      {list.length === 0 && !err && <div className="hint">No plan saved yet. Plan in the sheets, then press “Save plan” at the top.</div>}
    </div>
  );
}
