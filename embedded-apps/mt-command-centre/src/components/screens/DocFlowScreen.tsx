'use client';
/**
 * Document flow - type any SAP document number (sales order, memo, delivery, invoice, STO) and open it with its whole
 * chain; the drawer links onward (order -> deliveries -> invoices; delivery -> orders, invoice; invoice -> delivery,
 * order). The number range tells the kind; when it is ambiguous, all candidates are offered. Recent documents below.
 */
import { useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '@/lib/api';
import { day, inr } from '@/lib/format';
import { Named } from '@/lib/names';
import { DocLink, StatusBadge, useDoc, type DocRef } from '../Documents';
import { Button, Card, ListSkeleton, inputCls, useLoad } from '../ui';

/** Demo / standard Emami number ranges: 0... / 1... sales, 8... delivery, 9... billing, 45... purchasing (STO). */
function guess(no: string): DocRef['kind'][] {
  if (/^45\d{8}$/.test(no)) return ['sto'];
  if (/^8\d{7,9}$/.test(no)) return ['delivery'];
  if (/^9\d{7,9}$/.test(no)) return ['billing'];
  if (/^\d{1,10}$/.test(no)) return ['sales', 'delivery', 'billing'];
  return [];
}
const LABEL: Record<DocRef['kind'], string> = { sales: 'Sales document', delivery: 'Delivery', billing: 'Billing document', sto: 'Stock transport order' };

export default function DocFlowScreen() {
  const open = useDoc();
  const [no, setNo] = useState('');
  const [choices, setChoices] = useState<DocRef['kind'][]>([]);
  const { data, loading } = useLoad(() => api.salesDocuments(''), []);
  const find = () => {
    const n = no.trim();
    const kinds = guess(n);
    if (kinds.length === 1) { open({ kind: kinds[0], no: n }); setChoices([]); } else setChoices(kinds);
  };
  return (
    <div className="space-y-4">
      <Card title="Find a document" sub="Sales order, memo request, return, delivery, invoice or STO number">
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); find(); }}>
          <input className={`${inputCls} max-w-xs`} inputMode="numeric" value={no} onChange={(e) => setNo(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="e.g. 4500012001" aria-label="Document number" />
          <Button variant="primary" type="submit" icon={<Search size={14} />} disabled={!no}>Open</Button>
        </form>
        {choices.length > 1 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
            <span className="text-muted">Which one is {no}?</span>
            {choices.map((k) => <Button key={k} size="sm" variant="secondary" onClick={() => open({ kind: k, no })}>{LABEL[k]}</Button>)}
          </div>
        )}
        {no && choices.length === 0 && guess(no).length === 0 && <p className="mt-2 text-2xs text-bad">Type digits only.</p>}
      </Card>
      <Card title="Latest sales documents" sub="Click to see the whole chain">
        {loading && !data && <ListSkeleton rows={5} />}
        {data && (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead><tr className="border-b border-line text-2xs uppercase tracking-wide text-muted">{['Document', 'Customer', 'Customer PO', 'Created', 'Value', 'Status'].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 font-bold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {data.slice(0, 25).map((o) => (
                  <tr key={o.salesOrder} className="cursor-pointer hover:bg-sunken/60" onClick={() => open({ kind: 'sales', no: o.salesOrder })}>
                    <td className="px-3 py-2"><DocLink kind="sales" no={o.salesOrder} /></td>
                    <td className="px-3 py-2"><Named name={o.soldToName} code={o.soldTo} /></td>
                    <td className="px-3 py-2">{o.customerPo || '-'}</td>
                    <td className="px-3 py-2">{day(o.createdOn)}</td>
                    <td className="num px-3 py-2">{inr(o.netValue, true)}</td>
                    <td className="px-3 py-2"><StatusBadge s={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
