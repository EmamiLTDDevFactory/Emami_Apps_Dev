'use client';
/**
 * "How stock is shared": the S/4HANA advanced ATP backorder-processing (BOP) model drawn for users, and where it sits
 * in Emami's ECC flow (retailer PO in the Z table -> background job -> sales order -> BOP run -> delivery).
 * Colours follow the strategy colours of the BOP monitor (SERIES order Win..Lose), so a colour means the same everywhere.
 */
import { ArrowDown, ArrowRight, ArrowUp, CornerUpLeft } from 'lucide-react';
import { SERIES } from './charts';
import { Badge, Card } from './ui';

const STEPS: { key: string; label: string; does: string; flow: 'in' | 'both' | 'out' | 'all-out'; flowText: string }[] = [
  { key: 'WIN', label: 'Win', does: 'Served first and must get the full quantity. If even all the stock cannot cover it, the plan flags it.', flow: 'in', flowText: 'takes stock' },
  { key: 'GAIN', label: 'Gain', does: 'Keeps what it already has confirmed, and gets more if stock is left after Win.', flow: 'in', flowText: 'keeps + takes' },
  { key: 'REDISTRIBUTE', label: 'Redistribute', does: 'Shares what is left fairly. May give some back (never more than the fairness cap of the variant) and may gain.', flow: 'both', flowText: 'gives or takes' },
  { key: 'FILL', label: 'Fill', does: 'Keeps at most what it had. May give some back; never gets more.', flow: 'out', flowText: 'may give back' },
  { key: 'LOSE', label: 'Lose', does: 'Gives everything it has back to the pool, for the strategies above.', flow: 'all-out', flowText: 'gives all back' },
];
const color = (i: number) => SERIES[i];

/** The five strategies as a top-down flow: stock goes down in this order, released stock goes back up to the pool. */
export function BopAllocationFlow() {
  return (
    <Card className="p-4">
      <h3 className="text-base font-bold">How a BOP run shares short stock</h3>
      <p className="mt-1 text-[13px] text-muted">Same model as S/4HANA advanced ATP. The run takes every open line of the material and plant, puts them in segments, and hands out the stock in the order of the variant.</p>
      <div className="mt-4 grid grid-cols-[1fr_auto] gap-x-3">
        <div className="space-y-1.5">
          <div className="rounded-xl border-2 border-dashed border-line bg-sunken px-3 py-2.5 text-sm">
            <b>Stock pool</b> = free stock + everything already confirmed to the lines in the run, by date (today, 1-2 days, 3-7, 8-14, later)
          </div>
          <div className="flex justify-center text-faint" aria-hidden><ArrowDown size={18} /></div>
          {STEPS.map((s, i) => (
            <div key={s.key}>
              <div className="flex items-start gap-3 rounded-xl border border-line bg-panel px-3 py-2.5" style={{ borderLeft: `6px solid ${color(i)}` }}>
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sunken text-2xs font-bold">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold">{s.label}</p>
                  <p className="text-[13px] text-muted">{s.does}</p>
                </div>
                <span className="shrink-0 self-center text-2xs font-semibold text-muted">
                  {s.flow === 'in' && <span className="inline-flex items-center gap-1"><ArrowDown size={14} /> {s.flowText}</span>}
                  {s.flow === 'both' && <span className="inline-flex items-center gap-1"><ArrowDown size={14} /><ArrowUp size={14} /> {s.flowText}</span>}
                  {(s.flow === 'out' || s.flow === 'all-out') && <span className="inline-flex items-center gap-1"><ArrowRight size={14} /> {s.flowText}</span>}
                </span>
              </div>
              {i < STEPS.length - 1 && <div className="flex justify-center text-faint" aria-hidden><ArrowDown size={16} /></div>}
            </div>
          ))}
        </div>
        {/* the return path: stock given back by Redistribute / Fill / Lose goes up to the pool and is handed out from the top again */}
        <div className="flex w-14 flex-col items-center rounded-xl bg-sunken py-2 text-center" aria-label="Released stock goes back to the pool">
          <CornerUpLeft size={18} className="text-accent" />
          <div className="my-1 w-0.5 flex-1 rounded bg-accent" />
          <ArrowUp size={16} className="text-accent" />
          <p className="mt-1 px-1 text-[10px] font-semibold leading-tight text-accent">given back, goes to Win first</p>
        </div>
      </div>
      <p className="mt-3 text-[13px] text-muted">Lines that fall in no segment of the variant are not touched. Nothing changes in SAP until a second person approves the plan.</p>
    </Card>
  );
}

const EX = [
  { who: 'Key account (Win)', i: 0, wants: 60, before: 30, after: 60 },
  { who: 'Regional chain (Gain)', i: 1, wants: 30, before: 20, after: 20 },
  { who: 'Small retailer (Fill)', i: 3, wants: 30, before: 30, after: 20 },
  { who: 'Old order, PO expired (Lose)', i: 4, wants: 20, before: 20, after: 0 },
];

/** A worked example with 100 PC: who had what, who gets what, and the arrows of stock moving. */
export function BopExample() {
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-bold">Example: 100 PC of one material at one plant</h3>
        <Badge>Illustration only - not SAP data</Badge>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[460px] text-sm">
          <thead><tr className="text-left text-2xs text-muted"><th className="py-1.5">Order line</th><th className="text-right">Wants</th><th className="text-right">Had (before)</th><th className="text-right">Gets (after)</th><th className="pl-3">Movement</th></tr></thead>
          <tbody>
            {EX.map((r) => {
              const d = r.after - r.before;
              return (
                <tr key={r.who} className="border-t border-line">
                  <td className="py-1.5"><span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: color(r.i) }} />{r.who}</span></td>
                  <td className="text-right tabular-nums">{r.wants}</td>
                  <td className="text-right tabular-nums">{r.before}</td>
                  <td className="text-right font-bold tabular-nums">{r.after}</td>
                  <td className="pl-3 text-[13px]">{d > 0 ? <Badge tone="good">+{d} received</Badge> : d < 0 ? <Badge tone="warn">{d} given back</Badge> : <Badge>kept</Badge>}</td>
                </tr>
              );
            })}
            <tr className="border-t border-line font-bold"><td className="py-1.5">Total</td><td className="text-right">140</td><td className="text-right">100</td><td className="text-right">100</td><td /></tr>
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
        <span className="rounded-lg px-2 py-1 font-semibold text-white" style={{ background: color(4) }}>Lose: 20</span><ArrowRight size={16} />
        <span className="rounded-lg px-2 py-1 font-semibold text-white" style={{ background: color(0) }}>Win</span>
        <span className="mx-2 text-faint">and</span>
        <span className="rounded-lg px-2 py-1 font-semibold text-white" style={{ background: color(3) }}>Fill: 10</span><ArrowRight size={16} />
        <span className="rounded-lg px-2 py-1 font-semibold text-white" style={{ background: color(0) }}>Win</span>
      </div>
      <p className="mt-2 text-[13px] text-muted">Demand is 140 against 100 PC. The key account is filled to 60 with the 20 PC of the expired order and 10 PC from the small retailer. The regional chain keeps its 20; nothing is left for it to gain.</p>
    </Card>
  );
}

const PATH: { title: string; text: string; state: 'live' | 'switch' | 'build' }[] = [
  { title: 'Retailer PO arrives', text: 'EDI, portal or mail file, stored in ZB2B_PO_HEADER and its lines (Z table).', state: 'live' },
  { title: 'Background job', text: 'ZMT_B2B_SO_CREATE on your SM36 schedule (every 15 or 30 minutes) picks the new POs.', state: 'live' },
  { title: 'Checks per line', text: 'Article mapping, price, MRP and freshness. Failures are rejected with a reason or sent to a queue in the app.', state: 'live' },
  { title: 'Supply protection', text: 'Before confirming, stock kept for priority retailers (the Win / Gain customers) is left alone.', state: 'switch' },
  { title: 'Sales order', text: 'Standard ATP confirms what is free; the ZOD1 order is created.', state: 'live' },
  { title: 'BOP run', text: 'At set times (e.g. before each delivery wave) the run re-shares confirmed stock by Win, Gain, Redistribute, Fill, Lose.', state: 'live' },
  { title: 'Approve and apply', text: 'A second person approves; the new confirmations are written to the sales orders.', state: 'build' },
  { title: 'Delivery', text: 'Deliveries are created for what is confirmed.', state: 'live' },
];
const STATE = { live: { label: 'Works today', tone: 'good' as const }, switch: { label: 'Built, to switch on', tone: 'warn' as const }, build: { label: 'SAP step being built', tone: 'info' as const } };

/** Where BOP sits in Emami's ECC order flow, from the Z-table PO to the delivery. */
export function BopInOurSap() {
  return (
    <Card className="p-4">
      <h3 className="text-base font-bold">From retailer PO to delivery in our SAP</h3>
      <p className="mt-1 text-[13px] text-muted">Two tools work together, as in S/4HANA: <b>supply protection</b> acts <i>before</i> a line is confirmed (inside the order job), <b>BOP</b> acts <i>after</i> (on orders that already exist).</p>
      <ol className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {PATH.map((p, i) => (
          <li key={p.title} className="relative rounded-xl border border-line bg-panel p-3">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-2xs font-bold text-white">{i + 1}</span>
              <p className="text-sm font-bold">{p.title}</p>
            </div>
            <p className="mt-1 text-[13px] text-muted">{p.text}</p>
            <Badge tone={STATE[p.state].tone} className="mt-2">{STATE[p.state].label}</Badge>
            {i < PATH.length - 1 && <ArrowRight size={16} className="absolute -right-2.5 top-1/2 hidden -translate-y-1/2 rounded-full bg-panel text-faint lg:block" aria-hidden />}
          </li>
        ))}
      </ol>
    </Card>
  );
}

export default function BopFlow() {
  return (
    <div className="space-y-4">
      <BopAllocationFlow />
      <BopExample />
      <BopInOurSap />
    </div>
  );
}
