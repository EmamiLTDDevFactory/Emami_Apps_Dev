'use client';
import React, { useCallback, useEffect, useState } from 'react';
import { liveApi, type DashDate, type DashLane, type Dashboard as Dash, type WatchItem } from '../../lib/liveApi';
import { useTms } from '../../lib/store';
import { PageHead } from '../ui';
import { askText } from '../../lib/dialog';

/* Dispatch dashboard: the day's released plan, seen from each dispatch plant and lane. Six steps from the PO to "truck left". Colours: green = every truck passed the step, amber = some did,
   grey = none yet, red = after the 9 pm cutoff and not complete. The SAP side (picking, goods issue) is read with "Refresh from SAP" and kept on the trip. */
const STEP_SHORT: Record<string, string> = { po: 'PO', obd: 'OBD', picked: 'Picked', loaded: 'Loaded', invoiced: 'Invoice + e-way', left: 'Left' };
const today = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);

function chipTone(done: number, total: number, late: boolean) {
  if (total > 0 && done >= total) return 'bg-green text-white';
  if (late) return 'bg-red text-white';
  if (done > 0) return 'bg-amber text-white';
  return 'bg-border/70 text-inkSoft';
}
const barColor = (done: number, total: number, late: boolean) => (total > 0 && done >= total ? 'bg-green' : late ? 'bg-red' : done > 0 ? 'bg-amber' : 'bg-border');

function Bar({ done, total, late }: { done: number; total: number; late: boolean }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return <div className="h-2.5 w-full overflow-hidden rounded-full bg-border/60"><div className={`h-full rounded-full transition-all ${barColor(done, total, late)}`} style={{ width: `${pct}%` }} /></div>;
}

export default function Dashboard() {
  const t = useTms();
  const [date, setDate] = useState(today()), [planId, setPlanId] = useState<number | undefined>();
  const [wl, setWl] = useState<WatchItem[]>([]);
  const [dates, setDates] = useState<DashDate[]>([]), [dateSet, setDateSet] = useState(false);
  const [d, setD] = useState<Dash | null>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [open, setOpen] = useState<string>(''), [plantFilter, setPlantFilter] = useState('');
  const live = t.mode === 'live';
  // the dates that have a released plan: open on today when today's plan is released, else on the latest released day
  useEffect(() => { if (!live) return; liveApi.planDashboardDates().then((r) => { setDates(r.dates); if (!dateSet) { setDateSet(true); if (r.dates.length && !r.dates.some((x) => x.date === r.today)) { setDate(r.dates[0].date); setPlanId(r.dates[0].planId); } } }).catch(() => null); }, [live]); // eslint-disable-line react-hooks/exhaustive-deps
  const at = planId ? dates.findIndex((x) => x.planId === planId) : dates.findIndex((x) => x.date === date);
  const step = (n: number) => { const k = at < 0 ? (n > 0 ? dates.length - 1 : 0) : at - n; const x = dates[Math.min(dates.length - 1, Math.max(0, k))]; if (x) { setDate(x.date); setPlanId(x.planId); } };
  const load = useCallback(() => { if (!live) return; liveApi.planDashboard(date, planId).then((x) => { setD(x); setErr(''); }).catch((e: Error) => setErr(e.message)); liveApi.planWatchlist(date).then((x) => setWl(x.items)).catch(() => setWl([])); }, [date, planId, live]);
  useEffect(() => { load(); const i = setInterval(load, 30000); return () => clearInterval(i); }, [load]);
  const refresh = async () => { setBusy(true); try { const r = await liveApi.planDashboardRefresh(date, planId); t.toast(`SAP status read for ${r.refreshed} trip(s)${r.failed ? `, ${r.failed} failed` : ''}`, r.failed ? 'err' : 'ok'); load(); } catch (e) { t.toast((e as Error).message, 'err'); } finally { setBusy(false); } };

  const detain = async (sin: string) => { const reason = await askText(`Why must truck ${sin} stay at the dispatch point? (HO has to approve)`, { title: 'Request detention', required: true, okLabel: 'Send to HO' }); if (!reason) return; const r = await t.cmd({ type: 'requestDetention', sin, reason }); if (r) { t.toast('Detention requested from HO'); load(); } };
  const decide = async (sin: string, approve: boolean) => { const remark = approve ? ((await askText('Remark (optional)', { title: 'Approve detention', okLabel: 'Approve' })) ?? '') : await askText('Reason for rejecting (required)', { title: 'Reject detention', required: true, okLabel: 'Reject' }); if (!approve && !remark) return; const r = await t.cmd({ type: 'decideDetention', sin, approve, remark }); if (r) { t.toast(approve ? 'Detention approved' : 'Detention rejected: dispatch the truck'); load(); } };
  const plants = (d?.plants ?? []).filter((p) => !plantFilter || p.plant === plantFilter);
  const lateAll = d?.late ?? 0;
  return (
    <div className="space-y-4">
      <PageHead title="Dispatch Dashboard" sub="Released plan of the day: progress at every dispatch plant and lane, from the PO to the truck leaving"
        right={<div className="flex flex-wrap items-center gap-2">
          <button className="btn-ghost !px-2 !py-1.5 text-xs" disabled={!dates.length || at === dates.length - 1} onClick={() => step(-1)} title="Earlier plan date">‹</button>
          <select className="input !w-auto !py-1.5 text-xs font-bold" value={at >= 0 ? String(dates[at].planId) : ''} onChange={(e) => { const x = dates.find((y) => String(y.planId) === e.target.value); if (x) { setDate(x.date); setPlanId(x.planId); } }} aria-label="Saved plan">
            {at < 0 && <option value="">{date} (no saved plan)</option>}
            {dates.map((x) => <option key={x.planId} value={x.planId}>{x.date} · plan #{x.planId}{x.name ? ` · ${x.name}` : ''} · {x.status ?? 'Draft'}</option>)}</select>
          <button className="btn-ghost !px-2 !py-1.5 text-xs" disabled={!dates.length || at <= 0} onClick={() => step(1)} title="Later plan date">›</button>
          <input type="date" className="input !w-auto !py-1.5 text-xs" value={date} onChange={(e) => { setDate(e.target.value); setPlanId(undefined); }} title="Any date" />
          <select className="input !w-auto !py-1.5 text-xs" value={plantFilter} onChange={(e) => setPlantFilter(e.target.value)}><option value="">All dispatch plants</option>{(d?.plants ?? []).map((p) => <option key={p.plant}>{p.plant}</option>)}</select>
          {live && <button className="btn-primary !py-1.5 !text-xs" disabled={busy || !d?.found} onClick={() => void refresh()}>{busy ? 'Reading SAP…' : 'Refresh from SAP'}</button>}</div>} />
      {!live && <div className="card border-amber p-3 text-sm text-amber">The dashboard follows real released plans and works in live mode only.</div>}
      {err && <div className="card border-red p-3 text-sm text-red">{err}</div>}
      {live && d && !d.found && <div className="card space-y-2 p-4 text-sm"><div>No plan is saved for <b>{d.date}</b>. Save a plan in Distribution Planning, create its POs and release it as the final plan.</div>{dates.length > 0 && <div className="flex flex-wrap items-center gap-2"><span className="hint">Saved plans:</span>{dates.slice(0, 10).map((x) => <button key={x.date} className="btn-ghost !py-0.5 text-xs" onClick={() => setDate(x.date)}>{x.date}</button>)}</div>}</div>}
      {d?.found && <>
        {!d.released && <div className="rounded-xl bg-amberBg px-4 py-2 text-sm font-bold text-amber">This plan is {String(d.planStatus ?? 'Draft').toLowerCase()}, not the released final plan of the day. Release it in Distribution Planning, Saved plans.</div>}
        <div className={`flex flex-wrap items-center gap-3 rounded-xl px-4 py-2 text-sm font-bold ${d.pastCutoff && lateAll ? 'bg-redBg text-red' : 'bg-greenBg text-green'}`}>
          <span>Plan #{d.planId}{d.name ? ` · ${d.name}` : ''} · {d.planDate}</span>
          <span className="flex-1" />
          {d.pastCutoff ? (lateAll ? `${lateAll} lane(s) not fully dispatched after the ${d.cutoff} cutoff` : `All lanes dispatched (cutoff ${d.cutoff} passed)`) : `Dispatch cutoff ${d.cutoff} IST`}
        </div>
        {wl.length > 0 && <div className="card overflow-hidden border-red/40">
          <div className="flex items-center gap-2 bg-redBg px-4 py-2 text-sm font-extrabold text-red">Watch list <span className="rounded-full bg-red px-2 py-0.5 text-[11px] text-white">{wl.length}</span><span className="flex-1" /><span className="text-xs font-bold">for the HO dispatch planner · cutoff {d.cutoff} IST</span></div>
          <table className="w-full text-sm"><thead><tr className="text-left text-xs text-inkSoft"><th className="px-3 py-1.5">Level</th><th>Plant</th><th>Lane / PO</th><th>Trip</th><th>Problem</th><th>Detention</th><th /></tr></thead><tbody>
            {wl.map((w, i) => <tr key={i} className="border-t border-border/60"><td className="px-3 py-1.5"><span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${w.level === 'late' ? 'bg-red text-white' : 'bg-amber text-white'}`}>{w.level === 'late' ? 'Late' : 'At risk'}</span></td>
              <td className="font-bold">{w.plant}</td><td>{w.lane} <span className="hint">PO {w.poNumber}</span></td><td>{w.sin ? `${w.sin} · ${w.vehicleNo}` : '—'}</td><td>{w.problem}</td>
              <td>{w.detention || '—'}</td>
              <td className="pr-3 text-right">{w.sin && w.detention !== 'Requested' && w.level === 'late' && t.can('trip.manage') && <button className="btn-ghost !py-0.5 text-xs" onClick={() => void detain(w.sin!)}>Request detention</button>}
                {w.sin && w.detention === 'Requested' && t.can('detention.approve') && <span className="inline-flex gap-1"><button className="btn-primary !py-0.5 text-xs" onClick={() => void decide(w.sin!, true)}>Approve</button><button className="btn-ghost !py-0.5 text-xs" onClick={() => void decide(w.sin!, false)}>Reject</button></span>}</td></tr>)}
          </tbody></table></div>}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {(d.steps ?? []).map((st, i) => { const k = d.kpi?.[st.key] ?? { done: 0, total: 0 }; const late = !!d.pastCutoff;
            return (<div key={st.key} className="card p-3">
              <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wide text-inkSoft"><span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${chipTone(k.done, k.total, late)}`}>{i + 1}</span>{st.label}</div>
              <div className="mt-1 text-3xl font-extrabold tabular-nums">{k.done}<span className="text-lg font-bold text-inkSoft">/{k.total}</span></div>
              <div className="mt-2"><Bar done={k.done} total={k.total} late={late} /></div></div>); })}
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          {plants.map((p) => (
            <div key={p.plant} className="card overflow-hidden">
              <div className={`flex items-center gap-3 px-4 py-2.5 ${p.late ? 'bg-redBg' : 'bg-appBg'}`}>
                <div className="text-lg font-extrabold">{p.plant}</div><div className="hint">dispatch plant · {p.lanes.length} lane(s)</div><span className="flex-1" />
                {p.late > 0 && <span className="rounded-full bg-red px-2 py-0.5 text-[11px] font-extrabold text-white">{p.late} LATE</span>}
                <div className="w-40"><Bar done={p.counts.left} total={p.totals.left} late={p.late > 0} /></div><div className="text-sm font-extrabold tabular-nums">{p.counts.left}/{p.totals.left} left</div>
              </div>
              <div className="divide-y divide-border/60">
                {p.lanes.map((l: DashLane) => { const late = l.state === 'late', k = `${p.plant}-${l.key}`; return (
                  <div key={l.key} className="px-4 py-2.5">
                    <button className="flex w-full flex-wrap items-center gap-2 text-left" onClick={() => setOpen(open === k ? '' : k)}>
                      <span className="text-sm font-extrabold">{l.from} → {l.to}</span><span className="hint">PO {l.poNumber}{l.docType ? ` (${l.docType})` : ''}</span>
                      <span className="flex-1" />
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${l.state === 'done' ? 'bg-greenBg text-green' : late ? 'bg-redBg text-red' : l.state === 'no-indent' ? 'bg-appBg text-inkSoft' : 'bg-amberBg text-amber'}`}>{l.state === 'no-indent' ? 'no indent yet' : l.state === 'running' ? 'in progress' : l.state}</span>
                      <span className="hint">{l.assigned}/{l.planned || l.trucks} trucks</span>
                    </button>
                    <div className="mt-1.5 grid grid-cols-6 gap-1.5">
                      {(d.steps ?? []).map((st) => { const dn = l.counts[st.key] ?? 0, tt = l.totals[st.key] ?? 0; return (
                        <div key={st.key} className={`rounded-lg px-1.5 py-1.5 text-center ${chipTone(dn, tt, late)}`} title={`${st.label}: ${dn} of ${tt}`}>
                          <div className="text-[9px] font-bold uppercase leading-tight opacity-90">{STEP_SHORT[st.key]}</div><div className="text-sm font-extrabold tabular-nums">{dn}/{tt}</div></div>); })}
                    </div>
                    {open === k && <div className="mt-2 overflow-x-auto rounded-lg bg-appBg p-2">
                      {l.trips.length === 0 ? <div className="hint">No truck yet for this PO.</div> : <table className="w-full text-xs"><thead><tr className="text-left text-inkSoft"><th className="py-1">Trip</th><th>Vehicle</th>{(d.steps ?? []).slice(1).map((st) => <th key={st.key} className="px-1 text-center">{STEP_SHORT[st.key]}</th>)}<th>Detention</th></tr></thead><tbody>
                        {l.trips.map((tr) => <tr key={tr.sin} className="border-t border-border/60"><td className="py-1 font-bold">{tr.sin}</td><td>{tr.vehicleNo}</td>
                          {[tr.obd, tr.picked, tr.loaded, tr.invoiced, tr.left].map((v, j) => <td key={j} className="text-center"><span className={`inline-block h-3 w-3 rounded-full ${v ? 'bg-green' : late ? 'bg-red' : 'bg-border'}`} /></td>)}
                          <td>{tr.detention || '—'}</td></tr>)}</tbody></table>}
                    </div>}
                  </div>); })}
              </div>
            </div>))}
        </div>
      </>}
    </div>
  );
}
