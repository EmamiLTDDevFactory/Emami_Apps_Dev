'use client';
/**
 * Customer ledger in T format - the statement of account finance sends to a retailer (SAP FBL5N / F.27 view):
 *   Dr side: "To" opening balance b/d, invoices, debit notes        Cr side: "By" receipts, credit notes, returns credits,
 *   the smaller side carries "Balance c/d" so both totals agree.      cancellations, opening balance b/d if in credit.
 * A second view lists the same entries date-wise with a running balance. Excel export (the app's own xlsx) and PDF
 * through the browser's "Save as PDF" (print stylesheet prints only this statement) - no extra package, no server cost.
 */
import { useEffect, useMemo, useState } from 'react';
import { FileSpreadsheet, Printer, Scale } from 'lucide-react';
import { api } from '@/lib/api';
import { writeBook, type Cell } from '@/lib/excel';
import { inr } from '@/lib/format';
import { Named, named } from '@/lib/names';
import type { Ledger, LedgerLine } from '@/lib/types';
import { DocLink } from '../Documents';
import { Badge, Button, Card, Empty, ErrorBox, Field, ListSkeleton, Tabs, ValuePicker, cx, inputCls, useLoad, useNav } from '../ui';

const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export function presets(): { id: string; label: string; from: string; to: string }[] {
  const t = new Date();
  const y = t.getFullYear(), m = t.getMonth();
  const fy = m >= 3 ? y : y - 1;
  const q0 = Math.floor(((m + 9) % 12) / 3); // financial quarter: Apr-Jun = 0
  const qStart = new Date(fy, 3 + q0 * 3, 1);
  return [
    { id: 'month', label: 'This month', from: iso(new Date(y, m, 1)), to: iso(t) },
    { id: 'last-month', label: 'Last month', from: iso(new Date(y, m - 1, 1)), to: iso(new Date(y, m, 0)) },
    { id: 'quarter', label: 'This quarter', from: iso(qStart), to: iso(t) },
    { id: 'fy', label: 'This financial year', from: `${fy}-04-01`, to: iso(t) },
    { id: 'last-fy', label: 'Last financial year', from: `${fy - 1}-04-01`, to: `${fy}-03-31` },
  ];
}
/** Statement date: always absolute, with the year (12 Apr 2026) - a statement is kept and sent, "Today" means nothing there. */
export const dt = (d: string | null | undefined) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');
const drcr = (n: number) => (Math.abs(n) < 0.005 ? inr(0, true) : `${inr(Math.abs(n), true)} ${n > 0 ? 'Dr' : 'Cr'}`);

export default function CustomerLedger({ initialCustomer = '' }: { initialCustomer?: string }) {
  const { go } = useNav();
  const P = useMemo(presets, []);
  const [customer, setCustomer] = useState<string[]>(initialCustomer ? [initialCustomer] : []);
  const [preset, setPreset] = useState('fy');
  const [from, setFrom] = useState(P.find((p) => p.id === 'fy')!.from);
  const [to, setTo] = useState(P.find((p) => p.id === 'fy')!.to);
  const [view, setView] = useState<'t' | 'statement'>('t');
  // Ledger button in Receivables while this screen is open: follow the address, keep the chosen period
  useEffect(() => { if (initialCustomer && initialCustomer !== customer[0]) setCustomer([initialCustomer]); }, [initialCustomer]); // eslint-disable-line react-hooks/exhaustive-deps
  const c = customer[0] || '';
  const { data, error, loading, reload } = useLoad<Ledger | null>(() => (c ? api.ledger(c, from, to) : Promise.resolve(null)), [c, from, to]);
  const pick = (id: string) => { const p = P.find((x) => x.id === id); setPreset(id); if (p) { setFrom(p.from); setTo(p.to); } };

  return (
    <div className="space-y-4">
      <Card className="no-print" title="Customer ledger (T format)" sub="Statement of account from SAP accounting: invoices, receipts, credit notes and returns, with opening and closing balance">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)]">
          <Field label="Customer" required>
            <ValuePicker field="soldTo" label="Customer" value={customer} multi={false}
              onChange={(v) => { setCustomer(v); go('/reports', { id: 'customer-ledger', ...(v[0] ? { customer: v[0] } : {}) }); }} />
          </Field>
          <Field label="Period">
            <div className="flex flex-wrap gap-1.5">
              {P.map((p) => (
                <button key={p.id} type="button" onClick={() => pick(p.id)} className={cx('h-9 rounded-full px-3 text-[13px] font-medium', preset === p.id ? 'bg-accent text-white' : 'border border-line bg-panel hover:border-accent/40')}>{p.label}</button>
              ))}
              <button type="button" onClick={() => setPreset('custom')} className={cx('h-9 rounded-full px-3 text-[13px] font-medium', preset === 'custom' ? 'bg-accent text-white' : 'border border-line bg-panel hover:border-accent/40')}>Custom</button>
            </div>
          </Field>
        </div>
        {preset === 'custom' && (
          <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
            <Field label="From"><input type="date" className={inputCls} value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} /></Field>
            <Field label="To"><input type="date" className={inputCls} value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} /></Field>
          </div>
        )}
      </Card>

      {!c && <Empty icon={<Scale />} title="Choose a customer" text="The ledger shows every invoice, receipt, credit note and return of the period in Dr / Cr format, with the balance brought forward and carried down." />}
      {c && error && <ErrorBox text={error} retry={reload} />}
      {c && loading && !data && <ListSkeleton rows={6} />}
      {data && <Statement l={data} view={view} setView={setView} />}
    </div>
  );
}

function Statement({ l, view, setView }: { l: Ledger; view: 't' | 'statement'; setView: (v: 't' | 'statement') => void }) {
  const [busy, setBusy] = useState(false);
  const toExcel = async () => {
    setBusy(true);
    try {
      const rows: Cell[][] = [
        ['Customer ledger - statement of account'], [`Customer: ${named(l.customerName, l.customer)}`], [`Period: ${dt(l.from)} to ${dt(l.to)}`, '', '', '', '', '', `Currency: ${l.currency}`], [],
        ['Date', 'Particulars', 'Document', 'Invoice / billing doc', 'Reference', 'Debit', 'Credit', 'Balance', 'Dr/Cr', 'Status'],
        [dt(l.from), 'Opening balance b/d', '', '', '', l.opening > 0 ? l.opening : 0, l.opening < 0 ? -l.opening : 0, Math.abs(l.opening), l.opening >= 0 ? 'Dr' : 'Cr', ''],
        ...l.statement.map((x) => [dt(x.postingDate), x.typeText, x.document, x.billingDoc, x.reference, x.debit || 0, x.credit || 0, Math.abs(x.balance), x.balance >= 0 ? 'Dr' : 'Cr', x.open ? 'Unpaid' : x.clearingDoc ? `Cleared ${x.clearingDoc}` : '']),
        [dt(l.to), 'Closing balance c/d', '', '', '', '', '', Math.abs(l.closing), l.closing >= 0 ? 'Dr' : 'Cr', ''],
        [], ['Totals', '', '', '', '', l.debits, l.credits],
      ];
      await writeBook(`Ledger_${l.customer}_${l.from}_${l.to}.xlsx`, [{ name: 'Ledger', rows, widths: [12, 24, 13, 14, 20, 14, 14, 14, 6, 20], freeze: { rows: 5 } }]);
    } finally { setBusy(false); }
  };
  const closingText = l.closing > 0.005 ? 'Receivable from the customer' : l.closing < -0.005 ? 'Payable to the customer (credit balance)' : 'Settled';
  return (
    <div className="print-area space-y-4">
      <Card>
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="print-only text-xs text-muted">Statement of account · printed {dt(new Date().toISOString().slice(0, 10))}</p>
            <p className="text-lg font-bold"><Named name={l.customerName} code={l.customer} /></p>
            <p className="text-[13px] text-muted">Customer ledger · {dt(l.from)} to {dt(l.to)} · amounts in {l.currency} incl. GST</p>
          </div>
          <div className="no-print flex gap-2">
            <Button size="sm" icon={<FileSpreadsheet size={14} />} busy={busy} onClick={() => void toExcel()}>Excel</Button>
            <Button size="sm" icon={<Printer size={14} />} onClick={() => window.print()} title="Opens the print window - choose Save as PDF">PDF</Button>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[['Opening balance', drcr(l.opening), ''], ['Debits (invoices, debit notes)', inr(l.debits, true), ''], ['Credits (receipts, credit notes)', inr(l.credits, true), ''], ['Closing balance', drcr(l.closing), closingText]].map(([k, v, s]) => (
            <div key={k} className="rounded-xl border border-line bg-sunken/40 p-3">
              <p className="text-2xs font-bold uppercase tracking-wide text-muted">{k}</p>
              <p className="num text-base font-bold">{v}</p>
              {s && <p className="text-2xs text-muted">{s}</p>}
            </div>
          ))}
        </div>
        {l.summary.openCount > 0 && <p className="mt-2 text-2xs text-muted">{l.summary.openCount} invoice(s) of this period still unpaid: {inr(l.summary.openInPeriod, true)}.</p>}
      </Card>

      <div className="no-print"><Tabs tabs={[{ id: 't' as const, label: 'T format (Dr / Cr)' }, { id: 'statement' as const, label: 'Date-wise with balance' }]} value={view} onChange={setView} /></div>
      {view === 't' ? <TAccount l={l} /> : <DateWise l={l} />}
      <p className="text-2xs text-faint">The closing balance is what is still open on the account (unpaid invoices less unadjusted credits). Entries come from SAP accounting (customer line items, open and cleared).</p>
    </div>
  );
}

/** One side of the T account. */
function Side({ title, lines, word, open, close, total }: { title: string; lines: LedgerLine[]; word: 'To' | 'By'; open: number | null; close: number | null; total: number }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <p className="border-b-2 border-ink px-3 py-2 text-center text-sm font-bold">{title}</p>
      <table className="w-full text-left text-[13px]">
        <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted"><th className="px-3 py-1.5 font-bold">Date</th><th className="px-2 py-1.5 font-bold">Particulars</th><th className="px-3 py-1.5 text-right font-bold">Amount</th></tr></thead>
        <tbody className="divide-y divide-line">
          {open !== null && (
            <tr className="bg-sunken/40 font-semibold"><td className="whitespace-nowrap px-3 py-1.5">{''}</td><td className="px-2 py-1.5 italic">{word} Balance b/d</td><td className="num px-3 py-1.5 text-right">{inr(open, true)}</td></tr>
          )}
          {lines.map((x) => (
            <tr key={`${x.document}-${x.postingDate}-${x.amount}`}>
              <td className="whitespace-nowrap px-3 py-1.5 align-top">{dt(x.postingDate)}</td>
              <td className="px-2 py-1.5">
                <span>{word} {x.typeText} </span>
                {x.billingDoc ? <DocLink kind="billing" no={x.billingDoc} /> : <span className="font-mono text-2xs">{x.document}</span>}
                {x.open && <Badge tone="warn" className="ml-1.5">Unpaid</Badge>}
                {x.reference && <span className="block text-2xs text-muted">{x.reference}</span>}
              </td>
              <td className="num whitespace-nowrap px-3 py-1.5 text-right align-top">{inr(x.debit || x.credit, true)}</td>
            </tr>
          ))}
          {close !== null && (
            <tr className="bg-sunken/40 font-semibold"><td className="px-3 py-1.5" /><td className="px-2 py-1.5 italic">{word} Balance c/d</td><td className="num px-3 py-1.5 text-right">{inr(close, true)}</td></tr>
          )}
        </tbody>
      </table>
      <div className="mt-auto flex justify-between border-y-[3px] border-double border-ink px-3 py-2 text-sm font-bold"><span>Total</span><span className="num">{inr(total, true)}</span></div>
    </div>
  );
}

function TAccount({ l }: { l: Ledger }) {
  if (!l.statement.length && Math.abs(l.opening) < 0.005) return <Empty icon={<Scale />} title="No entries in this period" text="Choose a longer period." />;
  return (
    <div className="grid overflow-hidden rounded-2xl border border-line bg-panel md:grid-cols-2 md:divide-x-2 md:divide-ink print:grid-cols-2 print:divide-x-2 print:divide-ink print:text-[11px]">
      <Side title="Dr (debit)" lines={l.debit} word="To" open={l.opening > 0.005 ? l.opening : null} close={l.closing < -0.005 ? -l.closing : null} total={l.totals.dr} />
      <div className="flex flex-col border-t-2 border-ink md:border-t-0 print:border-t-0">
        <Side title="Cr (credit)" lines={l.credit} word="By" open={l.opening < -0.005 ? -l.opening : null} close={l.closing > 0.005 ? l.closing : null} total={l.totals.cr} />
      </div>
    </div>
  );
}

function DateWise({ l }: { l: Ledger }) {
  return (
    <div className="scroll-thin overflow-x-auto rounded-2xl border border-line bg-panel">
      <table className="w-full text-left text-[13px]">
        <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">{['Date', 'Particulars', 'Document', 'Reference', 'Debit', 'Credit', 'Balance'].map((h) => <th key={h} className={cx('whitespace-nowrap px-3 py-2 font-bold', ['Debit', 'Credit', 'Balance'].includes(h) && 'text-right')}>{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">
          <tr className="bg-sunken/40 font-semibold"><td className="px-3 py-1.5">{dt(l.from)}</td><td className="px-3 py-1.5 italic" colSpan={5}>Opening balance</td><td className="num px-3 py-1.5 text-right">{drcr(l.opening)}</td></tr>
          {l.statement.map((x) => (
            <tr key={`${x.document}-${x.postingDate}-${x.amount}`}>
              <td className="whitespace-nowrap px-3 py-1.5">{dt(x.postingDate)}</td>
              <td className="px-3 py-1.5">{x.typeText}{x.open && <Badge tone="warn" className="ml-1.5">Unpaid</Badge>}</td>
              <td className="px-3 py-1.5">{x.billingDoc ? <DocLink kind="billing" no={x.billingDoc} /> : <span className="font-mono text-2xs">{x.document}</span>}</td>
              <td className="px-3 py-1.5 text-muted">{x.reference || '-'}</td>
              <td className="num px-3 py-1.5 text-right">{x.debit ? inr(x.debit, true) : ''}</td>
              <td className="num px-3 py-1.5 text-right">{x.credit ? inr(x.credit, true) : ''}</td>
              <td className="num whitespace-nowrap px-3 py-1.5 text-right">{drcr(x.balance)}</td>
            </tr>
          ))}
          <tr className="border-t-2 border-ink font-bold"><td className="px-3 py-2">{dt(l.to)}</td><td className="px-3 py-2" colSpan={3}>Totals and closing balance</td><td className="num px-3 py-2 text-right">{inr(l.debits, true)}</td><td className="num px-3 py-2 text-right">{inr(l.credits, true)}</td><td className="num px-3 py-2 text-right">{drcr(l.closing)}</td></tr>
        </tbody>
      </table>
    </div>
  );
}
