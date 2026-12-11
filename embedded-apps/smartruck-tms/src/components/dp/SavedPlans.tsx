'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { liveApi, type PlanDetail, type PlanPo, type PlanSummary, type PoAction, type PoStep } from '../../lib/liveApi';
import CreateIndent, { type IndentForPo } from '../indent/CreateIndent';
import { useTms } from '../../lib/store';
import { Card, Pill } from '../ui';
import { Bar, TableWrap, Td, Th, f0, small } from './common';
import { askConfirm, showInfo } from '../../lib/dialog';
const OWNER_TAG: Record<string, string> = { planner: 'HO planner', sender: 'Sender depot', receiver: 'Receiver depot', transporter: 'Transporter', approver: 'HO invoice approver' };

/* Plans the planner saved from the Raam Baan / Pinaka sheets, and the SAP stock transport orders that follow from them: ONE PO per supplying plant -> receiving plant pair, every
   planned material of the pair as an item. "Check in SAP" runs SAP's own validation and creates nothing; "Create" posts the PO and shows the PO number. */
const tone = (p: PlanPo) => (p.status === 'Created' ? 'green' : p.status === 'Failed' ? 'red' : p.check ? (p.check.ok ? 'blue' : 'amber') : 'gray');
const label = (p: PlanPo) => (p.status === 'Created' ? `PO ${p.poNumber}` : p.status === 'Failed' ? 'Failed' : p.check ? (p.check.ok ? 'Checked OK' : 'Check failed') : 'Not created');

const STEP_TONE: Record<PoStep['state'], string> = { done: 'bg-greenBg text-green', active: 'bg-amberBg text-amber', todo: 'bg-appBg text-inkSoft' };
const STEP_MARK: Record<PoStep['state'], string> = { done: '✓', active: '●', todo: '○' };

const PLAN_TONE: Record<string, string> = { Released: 'green', Superseded: 'gray', Draft: 'amber' };

export function SavedPlans({ canPo, canSave, canRelease, toast, refreshKey }: { canPo: boolean; canSave: boolean; canRelease?: boolean; toast: (m: string, kind?: 'ok' | 'err') => void; refreshKey: number }) {
  const t = useTms();
  const [track, setTrack] = useState<Record<string, PoStep[]>>({}), [ind, setInd] = useState<IndentForPo | null>(null);
  const [list, setList] = useState<PlanSummary[]>([]), [open, setOpen] = useState<PlanDetail | null>(null), [busy, setBusy] = useState(''), [err, setErr] = useState(''), [show, setShow] = useState<Record<string, boolean>>({}), [q, setQ] = useState('');
  const load = useCallback(() => { liveApi.planList().then((r) => { setList(r.plans); setErr(''); }).catch((e: Error) => setErr(e.message)); }, []);
  useEffect(() => { load(); }, [load, refreshKey]);
  const loadTrack = useCallback((id: number) => { liveApi.planTracker(id).then((r) => setTrack(Object.fromEntries(r.pos.map((p) => [p.key, p.steps])))).catch(() => null); }, []);
  const openPlan = async (id: number) => { try { setOpen(await liveApi.planGet(id)); setShow({}); setTrack({}); loadTrack(id); } catch (e) { toast((e as Error).message, 'err'); } };
  // the tracker follows the indents, trucks, invoices and PODs, so it is read again every 20 seconds while a plan is open
  useEffect(() => { if (!open) return; const i = setInterval(() => loadTrack(open.id), 20000); return () => clearInterval(i); }, [open?.id, loadTrack]); // eslint-disable-line react-hooks/exhaustive-deps
  // Check in SAP / Create for one trip's SAP step (OBD, shipment, goods issue, invoice) straight from the tracker
  const stepRun = async (ac: PoAction, test: boolean) => {
    if (!test && !(await askConfirm(`${ac.label} for ${ac.vehicleNo} in SAP now? This posts a real document.`, { title: `${ac.label} in SAP`, okLabel: 'Create in SAP' }))) return;
    setBusy('step');
    try { const r = await t.cmd<{ message?: string }>({ type: ac.type, sin: ac.sin, ...(test ? { test: true } : {}) }); if (r !== undefined) toast(test ? (r?.message || 'Check passed') : `${ac.label}: done`); if (open) loadTrack(open.id); } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(''); }
  };
  const run = async (keys: string[] | undefined, test: boolean) => {
    if (!open) return;
    const todo = (keys ?? open.pos.filter((p) => p.status !== 'Created').map((p) => p.key)).length;
    if (!test && !(await askConfirm(`Create ${todo} stock transport order${todo === 1 ? '' : 's'} in SAP now?\n\nThis posts real documents. Use "Check in SAP" first to validate.`, { title: 'Create stock transport orders', okLabel: 'Create in SAP' }))) return;
    setBusy(test ? 'check' : 'create');
    try {
      const r = await liveApi.planSto(open.id, { keys, test });
      setOpen({ ...open, ...r, lines: open.lines });
      const n = r.pos.filter((p) => p.status === 'Created' && (!keys || keys.includes(p.key))).length, f = r.pos.filter((p) => p.status === 'Failed').length;
      loadTrack(open.id);
      toast(test ? `${r.processed} PO${r.processed === 1 ? '' : 's'} checked in SAP` : `${n} PO${n === 1 ? '' : 's'} created${f ? `, ${f} failed - see the message` : ''}`, !test && f ? 'err' : 'ok'); load();
    } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(''); }
  };
  const release = async () => {
    if (!open) return;
    if (!(await askConfirm(`Release plan #${open.id} as the FINAL plan for ${open.planDate}?\n\nA plan released earlier for the same day is superseded, and each dispatch plant gets its summary mail with PO numbers and line items.`, { title: 'Release final plan', okLabel: 'Release' }))) return;
    setBusy('release');
    try { const r = await liveApi.planRelease(open.id); setOpen({ ...open, ...r, lines: open.lines }); toast(`Plan #${open.id} released: ${r.dispatchMail?.length ?? 0} dispatch plant summary mail(s) prepared`); load(); } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(''); }
  };
  const del = async () => { if (!open || !(await askConfirm('Delete this saved plan?', { danger: true, okLabel: 'Delete' }))) return; try { await liveApi.planDelete(open.id); setOpen(null); toast('Plan deleted'); load(); } catch (e) { toast((e as Error).message, 'err'); } };

  if (open) {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean), pos = open.pos.filter((p) => !words.length || words.every((w) => `${p.from} ${p.to} ${p.ref} ${p.poNumber ?? ''} ${p.items.map((i) => `${i.matnr} ${i.desc}`).join(' ')}`.toLowerCase().includes(w)));
    const created = open.pos.filter((p) => p.status === 'Created').length, failed = open.pos.filter((p) => p.status === 'Failed').length, left = open.pos.length - created;
    return (
      <div className="space-y-3">
        <Bar><button className="btn-ghost !py-1.5 !text-xs" onClick={() => { setOpen(null); load(); }}>← All saved plans</button>
          <b className="text-sm text-ink">Plan #{open.id}{open.name ? ` · ${open.name}` : ''}</b><Pill tone={PLAN_TONE[open.status] ?? 'gray'}>{open.status}</Pill><span className="font-normal">for {open.planDate} · {open.division || 'CCD + HCD'} · saved {new Date(open.savedAt).toLocaleString('en-IN')} by {open.by}</span></Bar>
        <Card>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span><b>{open.lineCount}</b> plan lines</span><span><b>{open.pos.length}</b> POs <span className="hint">(one per supplying → receiving plant)</span></span>
            <Pill tone="green">{created} created</Pill>{failed > 0 && <Pill tone="red">{failed} failed</Pill>}<Pill tone="gray">{left} to create</Pill>
            <span className="flex-1" />
            <input type="search" className={small + ' w-56'} placeholder="Plant, material or PO" value={q} onChange={(e) => setQ(e.target.value)} />
            {canPo && <><button className="btn-ghost !py-1.5 !text-xs" disabled={!!busy || left === 0} onClick={() => void run(undefined, true)}>{busy === 'check' ? 'Checking…' : 'Check all in SAP'}</button>
              <button className="btn-primary !py-1.5 !text-xs" disabled={!!busy || left === 0} onClick={() => void run(undefined, false)}>{busy === 'create' ? 'Creating…' : `Create ${left} PO${left === 1 ? '' : 's'} in SAP`}</button></>}
            {open.status === 'Draft' && <button className="btn-primary !py-1.5 !text-xs" disabled={!!busy || left > 0 || !canRelease} onClick={() => void release()}>{busy === 'release' ? 'Releasing…' : 'Release as final plan'}</button>}
            {canSave && created === 0 && open.status === 'Draft' && <button className="btn-ghost !py-1.5 !text-xs text-red" disabled={!!busy} onClick={() => void del()}>Delete plan</button>}
          </div>
          {!canPo && <div className="hint mt-2">Your role can view saved plans but not create POs in SAP.</div>}
          {open.status === 'Draft' && (left > 0 || !canRelease) && <div className="mt-2 rounded-lg bg-amberBg px-3 py-1.5 text-xs font-bold text-amber">Release is not available yet: {left > 0 ? `${left} PO${left === 1 ? '' : 's'} of this plan ${left === 1 ? 'is' : 'are'} not created in SAP (the dispatch mail carries the PO numbers). Press "Create … PO in SAP" first.` : ''}{left > 0 && !canRelease ? ' ' : ''}{!canRelease ? 'Your role cannot release plans: it needs HO Logistics, Distribution Planner or Admin.' : ''}</div>}

        </Card>
        {open.status !== 'Draft' && (open.dispatchMail?.length ?? 0) > 0 && <Card title={`Dispatch summary mail (${open.status === 'Released' ? 'released' : 'superseded'} ${open.releasedAt ? new Date(open.releasedAt).toLocaleString('en-IN') : ''})`}>
          <p className="hint mb-2">One mail per dispatch plant with its POs and line item numbers. Prepared only: it is sent when mail is switched on.</p>
          <TableWrap max="30vh"><thead><tr><Th>Dispatch plant</Th><Th>To</Th><Th n>POs</Th><Th n>Pieces</Th><Th>Status</Th><Th /></tr></thead><tbody>
            {open.dispatchMail!.map((m) => <tr key={m.plant}><Td><b>{m.plant}</b></Td><Td>{m.to || '—'}</Td><Td n>{m.pos}</Td><Td n>{f0(m.pieces)}</Td><Td>{m.sent ? <Pill tone="green">Sent</Pill> : m.error ? <Pill tone="amber">{m.error}</Pill> : <Pill tone="blue">Prepared (not sent)</Pill>}</Td>
              <Td><button className="rounded-lg border border-border px-2 py-0.5 text-[11px] font-bold" onClick={() => void showInfo(`${m.subject}\n\n${m.text}`, 'Mail preview')}>Preview</button></Td></tr>)}
          </tbody></TableWrap></Card>}
        <TableWrap max="68vh"><thead><tr><Th>#</Th><Th>From</Th><Th>To</Th><Th>Type</Th><Th>PO type</Th><Th n>Materials</Th><Th n>Pieces</Th><Th>Status</Th><Th>Progress</Th><Th>SAP message</Th><Th>{canPo ? 'Action' : ''}</Th></tr></thead><tbody>
          {pos.map((p) => { const qty = p.items.reduce((a, i) => a + i.qty, 0), msg = p.status === 'Created' ? p.message : p.status === 'Failed' ? p.message : p.check?.message; return (
            <React.Fragment key={p.key}>
              <tr className="cursor-pointer hover:bg-appBg/60" onClick={() => setShow({ ...show, [p.key]: !show[p.key] })}>
                <Td>{show[p.key] ? '▾' : '▸'} {p.n}</Td><Td><b>{p.from}</b></Td><Td><b>{p.to}</b></Td><Td>{p.kind}</Td><Td>{p.docType || p.check?.docType ? <Pill tone={(p.docType || p.check?.docType) === 'ZUB' ? 'teal' : 'violet'}>{p.docType || p.check?.docType}</Pill> : <span className="hint">—</span>}</Td><Td n>{p.items.length}</Td><Td n>{f0(qty)}</Td>
                <Td><Pill tone={tone(p)}>{label(p)}</Pill></Td><Td>{(() => { const st = track[p.key]; if (!st) return <span className="hint">—</span>; const a = st.find((x) => x.state === 'active'); return <span className="text-xs"><b>{st.filter((x) => x.state === 'done').length}/{st.length}</b>{a ? <span className="hint"> · next: {a.label}</span> : <span className="text-green"> · complete</span>}</span>; })()}</Td><Td className={p.status === 'Failed' || p.check?.ok === false ? 'text-red' : 'text-inkSoft'}>{msg}</Td>
                <Td>{canPo && p.status !== 'Created' && <span className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                  <button className="rounded-lg border border-border px-2 py-0.5 text-[11px] font-bold" disabled={!!busy} onClick={() => void run([p.key], true)}>Check</button>
                  <button className="rounded-lg border border-border bg-rust px-2 py-0.5 text-[11px] font-bold text-white" disabled={!!busy} onClick={() => void run([p.key], false)}>Create</button></span>}</Td>
              </tr>
              {show[p.key] && <tr><td colSpan={11} className="bg-appBg/50 p-3">
                {track[p.key] && <div className="mb-3"><div className="mb-1 text-xs font-extrabold uppercase tracking-wide text-inkSoft">Where this PO is in the process</div>
                  <ol className="grid gap-1.5 md:grid-cols-2">{track[p.key].map((st, k) => <li key={st.key} className={`rounded-lg px-2.5 py-1.5 text-xs ${STEP_TONE[st.state]}`}><b>{STEP_MARK[st.state]} {k + 1}. {st.label}</b>{st.owner && <span className="ml-2 rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-inkSoft">{OWNER_TAG[st.owner]}</span>}<div className="font-normal opacity-90">{st.detail}</div>{st.key === 'po' && canPo && p.status !== 'Created' && <div className="mt-1 flex flex-wrap gap-2"><button className="btn-ghost !px-2 !py-0.5 text-xs" disabled={!!busy} onClick={() => void run([p.key], true)}>Check in SAP</button><button className="btn-primary !px-2 !py-0.5 text-xs" disabled={!!busy} onClick={() => void run([p.key], false)}>Create PO</button></div>}{st.key === 'indent' && p.status === 'Created' && canPo && t.can('indent.create') && (() => { const live = (t.db.indents ?? []).some((x) => x.poRef && x.poRef.poKey === p.key && x.poRef.planId === open.id && x.status !== 'Cancelled'); return <div className="mt-1 flex flex-wrap items-center gap-2"><button className="btn-primary !px-2 !py-0.5 text-xs" disabled={live} onClick={() => setInd({ planId: open.id, key: p.key, poNumber: p.poNumber ?? '', from: p.from, to: p.to, docType: p.docType, cases: p.items.reduce((a, i) => a + i.cases, 0), pieces: p.items.reduce((a, i) => a + i.qty, 0), materials: p.items.length })}>Create indent</button>{live && <span className="hint">Already raised for this PO.</span>}</div>; })()}{st.actions?.map((ac) => <div key={ac.sin + ac.type} className="mt-1 flex flex-wrap items-center gap-2 rounded-md bg-white/70 px-2 py-1 text-ink"><span className="min-w-[9rem] font-bold">{ac.label} · {ac.vehicleNo}</span>{ac.done ? <Pill tone="green">Done</Pill> : <><button className="btn-ghost !px-2 !py-0.5 text-xs" disabled={!!busy || !ac.can} title={ac.can ? '' : ac.why} onClick={() => void stepRun(ac, true)}>Check in SAP</button><button className="btn-primary !px-2 !py-0.5 text-xs" disabled={!!busy || !ac.can} title={ac.can ? '' : ac.why} onClick={() => void stepRun(ac, false)}>Create</button>{!ac.can && <span className="hint">{ac.why}</span>}</>}</div>)}</li>)}</ol></div>}
                <div className="mb-1 text-xs text-inkSoft">Reference in SAP: <b>{p.ref}</b>{p.createdAt ? ` · created ${new Date(p.createdAt).toLocaleString('en-IN')} by ${p.createdBy}` : ''}{p.existing ? ' · already existed' : ''}</div>
                <TableWrap max="30vh"><thead><tr><Th>Material</Th><Th>Description</Th><Th n>Cases</Th><Th n>Pieces</Th></tr></thead><tbody>
                  {p.items.map((i) => <tr key={i.matnr}><Td><b>{i.matnr}</b></Td><Td>{i.desc}</Td><Td n>{f0(i.cases)}</Td><Td n>{f0(i.qty)}</Td></tr>)}
                </tbody></TableWrap></td></tr>}
            </React.Fragment>); })}
        </tbody></TableWrap>
        {pos.length === 0 && <div className="hint">No PO matches.</div>}
        {ind && <CreateIndent po={ind} onClose={() => setInd(null)} onDone={(id) => { setInd(null); toast(`Indent ${id} raised for PO ${ind.poNumber}`); loadTrack(open.id); }} />}
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {err && <div className="card border-red p-3 text-sm text-red">{err}</div>}
      <p className="text-xs text-inkSoft">Plans saved from the planning sheets. Open one to see the SAP stock transport orders it makes (one PO per supplying → receiving plant, all materials as items) and to create them in SAP.</p>
      <TableWrap max="68vh"><thead><tr><Th>Plan</Th><Th>Plan date</Th><Th>Status</Th><Th>Saved</Th><Th>By</Th><Th>Division</Th><Th n>Lines</Th><Th n>POs</Th><Th n>Created</Th><Th n>Failed</Th></tr></thead><tbody>
        {list.map((p) => (
          <tr key={p.id} className="cursor-pointer hover:bg-appBg/60" onClick={() => void openPlan(p.id)}>
            <Td><b>#{p.id}</b>{p.name ? ` · ${p.name}` : ''}</Td><Td>{p.planDate}</Td><Td><Pill tone={PLAN_TONE[p.status] ?? 'gray'}>{p.status}</Pill></Td><Td>{new Date(p.savedAt).toLocaleString('en-IN')}</Td><Td>{p.by}</Td><Td>{p.division || 'CCD + HCD'}</Td>
            <Td n>{f0(p.lineCount)}</Td><Td n>{p.pos}</Td><Td n className={p.created ? 'text-green' : ''}>{p.created}</Td><Td n className={p.failed ? 'font-bold text-red' : ''}>{p.failed}</Td>
          </tr>))}
      </tbody></TableWrap>
      {list.length === 0 && !err && <div className="hint">No plan saved yet. Plan in the sheets, then press “Save plan” at the top.</div>}
    </div>
  );
}
