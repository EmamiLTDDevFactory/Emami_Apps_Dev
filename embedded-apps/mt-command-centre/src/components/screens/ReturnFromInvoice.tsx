'use client';
/**
 * Customer return with reference to an invoice - SAP standard (VA01, order type RE "create with reference" to the
 * billing document; BAPI_CUSTOMERRETURN_CREATE):
 *   - the invoice is the starting point: customer, sales area, material, plant, batch and price are copied from it;
 *   - each line can return at most what was invoiced minus what earlier returns already took back;
 *   - the return order is saved with billing block 08: the goods are received first (returns delivery + goods
 *     receipt into blocked returns stock), a second person approves, and the credit covers only what came back;
 *   - GST: the credit note must be issued by 30 November after the financial year of the invoice (CGST s.34).
 */
import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { day, inr, qty } from '@/lib/format';
import { Named, named } from '@/lib/names';
import type { Me, ReturnInvoice } from '@/lib/types';
import { SapAction, useDoc } from '../Documents';
import { Badge, Button, Card, ErrorBox, Field, ValuePicker, cx, inputBase, inputCls, textareaCls } from '../ui';

const STEPS = [
  ['Return order', 'Created from the invoice, with billing block 08'],
  ['Goods received', 'Returns delivery and goods receipt at the plant (blocked returns stock)'],
  ['Credit approved', 'A second person (finance) releases the billing block'],
  ['Credit note', 'Only for the quantity actually received, with IRN'],
] as const;

export default function ReturnFromInvoice({ me, initialInvoice = '' }: { me: Me; initialInvoice?: string }) {
  const open = useDoc();
  const [no, setNo] = useState(initialInvoice);
  const [inv, setInv] = useState<ReturnInvoice | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [want, setWant] = useState<Record<string, string>>({});
  const [reason, setReason] = useState<string[]>([]);
  const [po, setPo] = useState('');
  const [note, setNote] = useState('');

  const load = async (n = no) => {
    const v = n.replace(/\D/g, '');
    if (!v) { setErr('Give the invoice number'); return; }
    setBusy(true); setErr(''); setInv(null); setWant({});
    try { setInv(await api.returnable(v)); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  useEffect(() => { if (initialInvoice) void load(initialInvoice); }, [initialInvoice]); // eslint-disable-line react-hooks/exhaustive-deps

  const picked = useMemo(() => (inv?.lines || []).map((l) => ({ l, q: Number(want[l.refItem]) || 0 })).filter((x) => x.q > 0), [inv, want]);
  const over = picked.find((x) => x.q > x.l.returnableQty);
  const cases = picked.reduce((a, x) => a + x.q, 0);
  const value = picked.reduce((a, x) => a + x.q * x.l.unitPrice, 0);
  const missing = !inv ? 'Find the invoice first' : inv.blocked || (!picked.length ? 'Give a return quantity on at least one line'
    : over ? `Line ${Number(over.l.refItem)}: at most ${qty(over.l.returnableQty)} ${over.l.uom} can come back` : !reason[0] ? 'Choose why the goods are coming back' : '');
  const body = () => ({
    category: 'RETURN', salesOrg: inv!.salesOrg, distChannel: inv!.distChannel, division: inv!.division, soldTo: inv!.soldTo, orderReason: reason[0], referenceDoc: inv!.billingDoc,
    customerPo: po.trim(), note,
    items: picked.map(({ l, q }) => ({ refItem: l.refItem, material: l.material, plant: l.plant, batch: l.batch, quantity: q })),
  });
  const setAll = (full: boolean) => setWant(Object.fromEntries((inv?.lines || []).map((l) => [l.refItem, full && l.returnableQty > 0 ? String(l.returnableQty) : ''])));

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="min-w-0 space-y-4 lg:col-span-2">
        <Card title="1. Which invoice is the return against?" sub="Everything else - customer, products, batch and price - is copied from it">
          <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); void load(); }}>
            <Field label="Invoice number" className="min-w-[180px] flex-1"><input className={inputCls} inputMode="numeric" value={no} onChange={(e) => setNo(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="90xxxxxx" /></Field>
            <Button type="submit" variant="primary" icon={<Search size={14} />} busy={busy}>Find invoice</Button>
          </form>
          <p className="mt-2 text-2xs text-faint">Tip: open any invoice in the app and tap <b>Return goods</b> - it lands here with the invoice filled in.</p>
          {err && <div className="mt-3"><ErrorBox text={err} /></div>}
          {inv && (
            <div className="mt-3 space-y-2">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-sunken/40 p-3 text-[13px] sm:grid-cols-4">
                <div className="min-w-0"><p className="text-2xs font-bold uppercase text-muted">Customer</p><p className="truncate font-semibold"><Named name={inv.soldToName} code={inv.soldTo} /></p></div>
                <div><p className="text-2xs font-bold uppercase text-muted">Invoice date</p><p className="font-semibold">{day(inv.billingDate)}</p></div>
                <div className="min-w-0"><p className="text-2xs font-bold uppercase text-muted">Customer PO</p><p className="truncate font-semibold">{inv.customerPo || '-'}</p></div>
                <div><p className="text-2xs font-bold uppercase text-muted">Invoice</p><button type="button" className="font-semibold text-accent hover:underline" onClick={() => open({ kind: 'billing', no: inv.billingDoc })}>{inv.billingDoc}</button></div>
              </div>
              {inv.blocked && <p className="flex items-start gap-2 rounded-lg bg-bad/10 px-3 py-2 text-[13px] text-bad"><AlertTriangle size={15} className="mt-0.5 shrink-0" /> {inv.blocked}</p>}
              {!inv.blocked && (inv.gstLate
                ? <p className="flex items-start gap-2 rounded-lg bg-warn/10 px-3 py-2 text-[13px] text-warn"><AlertTriangle size={15} className="mt-0.5 shrink-0" /> GST: the credit note for this invoice was due by {day(inv.gstCreditNoteBy)} (CGST section 34). A return is still possible, but the credit cannot reduce GST - check with finance.</p>
                : <p className="text-2xs text-muted">GST: the credit note must be issued by {day(inv.gstCreditNoteBy)} (CGST section 34).</p>)}
            </div>
          )}
        </Card>

        {inv && !inv.blocked && (
          <Card title="2. What is coming back?" sub="Never more than invoiced, minus earlier returns"
            actions={<div className="flex gap-2"><Button size="sm" onClick={() => setAll(true)}>Return all</Button><Button size="sm" variant="ghost" onClick={() => setAll(false)}>Clear</Button></div>}>
            {/* phones: one card per invoice line, the quantity box always in view */}
            <ul className="space-y-2 sm:hidden">
              {inv.lines.map((l) => {
                const q = Number(want[l.refItem]) || 0;
                return (
                  <li key={l.refItem} className={cx('rounded-xl border border-line p-3', !l.returnableQty && 'opacity-50')}>
                    <p className="text-[13px] font-semibold"><Named name={l.materialText} code={l.material} /></p>
                    <p className="text-2xs text-muted">Item {Number(l.refItem)} · batch {l.batch || '-'}{l.expiryDate ? ` · exp ${day(l.expiryDate)}` : ''}</p>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <span className="text-2xs text-muted">Invoiced {qty(l.invoicedQty)} · returned {qty(l.returnedQty)}<b className="block text-[13px] text-ink">Can return {qty(l.returnableQty)} {l.uom}</b></span>
                      <input type="number" min={0} max={l.returnableQty} disabled={!l.returnableQty} aria-label={`Return quantity for item ${Number(l.refItem)}`}
                        className={cx('h-9 w-24 shrink-0', inputBase, q > l.returnableQty && 'border-bad ring-1 ring-bad')} value={want[l.refItem] ?? ''} onChange={(e) => setWant((w) => ({ ...w, [l.refItem]: e.target.value }))} />
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="scroll-thin -mx-1 hidden overflow-x-auto sm:block">
              <table className="w-full text-left text-[13px]">
                <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">{['Item', 'Product', 'Batch', 'Invoiced', 'Returned', 'Can return', 'Return qty', 'Credit (net)'].map((h) => <th key={h} className="whitespace-nowrap px-2 py-2 font-bold">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-line">
                  {inv.lines.map((l) => {
                    const q = Number(want[l.refItem]) || 0;
                    const bad = q > l.returnableQty;
                    return (
                      <tr key={l.refItem} className={cx(!l.returnableQty && 'opacity-50')}>
                        <td className="px-2 py-2">{Number(l.refItem)}</td>
                        <td className="max-w-[220px] px-2 py-2"><Named name={l.materialText} code={l.material} /></td>
                        <td className="whitespace-nowrap px-2 py-2 font-mono text-2xs">{l.batch || '-'}{l.expiryDate && <span className="block text-faint">exp {day(l.expiryDate)}</span>}</td>
                        <td className="num px-2 py-2">{qty(l.invoicedQty)} {l.uom}</td>
                        <td className="num px-2 py-2">{l.returnedQty ? qty(l.returnedQty) : '-'}</td>
                        <td className="num px-2 py-2 font-semibold">{qty(l.returnableQty)}</td>
                        <td className="px-2 py-2">
                          <input type="number" min={0} max={l.returnableQty} disabled={!l.returnableQty} aria-label={`Return quantity for item ${Number(l.refItem)}`}
                            className={cx('h-9 w-24', inputBase, bad && 'border-bad ring-1 ring-bad')} value={want[l.refItem] ?? ''} onChange={(e) => setWant((w) => ({ ...w, [l.refItem]: e.target.value }))} />
                        </td>
                        <td className="num px-2 py-2">{q ? inr(q * l.unitPrice, true) : '-'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {inv && !inv.blocked && (
          <Card title="3. Why is it coming back?">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Return reason" required><ValuePicker field="orderReason" label="Return reason" value={reason} multi={false} onChange={setReason} /></Field>
              <Field label="Retailer reference" hint="Their debit note or return note number"><input className={inputCls} value={po} onChange={(e) => setPo(e.target.value)} maxLength={35} /></Field>
              <Field label="Note" className="sm:col-span-2"><textarea className={textareaCls} rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={255} /></Field>
            </div>
          </Card>
        )}
      </div>

      <div className="space-y-4">
        <Card title="Check and create" sub="SAP checks the quantities against the invoice first">
          <ul className="mb-4 space-y-1.5 text-[13px]">
            <li className="flex justify-between gap-2"><span className="text-muted">Customer</span><b className="truncate">{inv ? named(inv.soldToName, inv.soldTo) : '-'}</b></li>
            <li className="flex justify-between"><span className="text-muted">Lines</span><b>{picked.length}</b></li>
            <li className="flex justify-between"><span className="text-muted">Cases coming back</span><b>{qty(cases)}</b></li>
            <li className="flex justify-between"><span className="text-muted">Credit at invoice price (net)</span><b>{inr(value, true)}</b></li>
          </ul>
          <SapAction me={me} size="md" action="CREATE_MEMO" doc={body} label="Create return order" why={missing || false}
            confirm={`Create a return for ${inv ? named(inv.soldToName, inv.soldTo) : ''} against invoice ${inv?.billingDoc}: ${picked.length} line(s), ${qty(cases)} cases. It waits for the goods (billing block 08); the credit note follows the goods receipt and a second person's approval.`}
            onDone={(r) => { setWant({}); setNote(''); setPo(''); void load(); if (r.salesOrder) open({ kind: 'sales', no: r.salesOrder }); }} />
        </Card>
        <Card title="What happens next">
          <ol className="space-y-2.5">
            {STEPS.map(([t, d], i) => (
              <li key={t} className="flex gap-2.5 text-[13px]">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent/10 text-2xs font-bold text-accent">{i + 1}</span>
                <span><b>{t}</b><span className="block text-2xs text-muted">{d}</span></span>
              </li>
            ))}
          </ol>
          <p className="mt-3 flex items-start gap-1.5 text-2xs text-faint"><CheckCircle2 size={12} className="mt-0.5 shrink-0" /> Returned stock stays blocked until quality decides: back to free stock or scrap.</p>
        </Card>
        {me.demo && <Badge tone="muted">Demo data - the same screen reads SAP once ZMT_O2C_SRV is live</Badge>}
      </div>
    </div>
  );
}
