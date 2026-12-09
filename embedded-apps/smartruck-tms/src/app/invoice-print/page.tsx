'use client';

import React, { useEffect, useState } from 'react';
import { useTms } from '../../lib/store';
import { fmtDT } from '../../components/ui';

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/** Printable invoice copy for the gate and the driver: one A4 page per billing document on the trip (or one, with &no=), with the e-way bill and the vehicle. Shows what Logistic Hub holds; the statutory tax invoice stays in SAP. */
export default function InvoicePrint() {
  const t = useTms();
  const [sin, setSin] = useState(''), [no, setNo] = useState('');
  useEffect(() => { try { const q = new URLSearchParams(window.location.search); setSin(q.get('sin') ?? ''); setNo(q.get('no') ?? ''); } catch { /* ignore */ } }, []);
  const s = t.db.shipments.find((x) => x.sin === sin);
  const carrier = t.db.carriers.find((c) => c.id === s?.carrierId), loc = (id?: string) => t.db.locs.find((l) => l.id === id)?.city ?? id ?? '';
  if (!sin) return <p className="p-4 text-sm">Open this page from a trip: it needs ?sin=&lt;trip&gt;.</p>;
  if (!s) return <p className="p-4 text-sm">Trip {sin} was not found.</p>;
  const list = (s.invoices ?? []).filter((i) => !no || i.no === no);
  if (!list.length) return <p className="p-4 text-sm">No invoice{no ? ` ${no}` : ''} on trip {sin}.</p>;
  return (
    <div className="mx-auto max-w-3xl bg-white p-4 text-ink print:p-0">
      <style>{`@media print { aside, header, nav, .no-print { display: none !important; } body { background: #fff !important; } .inv-page { break-after: page; } .inv-page:last-child { break-after: auto; } }`}</style>
      <div className="no-print mb-3 flex gap-2"><button className="btn-primary" onClick={() => window.print()}>Print {list.length > 1 ? `${list.length} invoices` : 'invoice'}</button></div>
      {list.map((i) => (
        <section key={i.no} className="inv-page mb-6 space-y-3 border-2 border-ink p-5">
          <div className="flex items-start justify-between border-b-2 border-ink pb-2">
            <div><div className="text-2xl font-extrabold">INVOICE COPY</div><div className="text-sm">Dispatch copy for transport · tax invoice is held in SAP</div></div>
            <div className="text-right"><div className="text-xl font-extrabold">{i.no}</div><div className="text-sm">Dated {i.date}</div></div>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-base">
            <div><b>Dispatch plant:</b> {i.plant || loc(s.fromLocId)}</div><div><b>Customer:</b> {i.customer}</div>
            <div><b>From:</b> {loc(s.fromLocId)}</div><div><b>To:</b> {loc(s.toLocId)}</div>
            <div><b>Transporter:</b> {carrier?.name}</div><div><b>Vehicle:</b> {s.vehicleNo}</div>
            <div><b>Driver:</b> {s.driver || '—'}</div><div><b>Driver phone:</b> {s.phone || '—'}</div>
            <div><b>Trip:</b> {s.sin}</div><div><b>Indent:</b> {s.indentId || '—'}</div>
          </div>
          <table className="w-full border-collapse text-base"><tbody>
            <tr><td className="border border-ink px-2 py-1 font-bold">Cases</td><td className="border border-ink px-2 py-1 text-right">{i.cases}</td><td className="border border-ink px-2 py-1 font-bold">Invoice value</td><td className="border border-ink px-2 py-1 text-right">{inr(i.value)}</td></tr>
            <tr><td className="border border-ink px-2 py-1 font-bold">Gross weight</td><td className="border border-ink px-2 py-1 text-right">{i.grossKg} kg</td><td className="border border-ink px-2 py-1 font-bold">Net weight</td><td className="border border-ink px-2 py-1 text-right">{i.netKg} kg</td></tr>
          </tbody></table>
          <div className="border border-ink p-2 text-base"><b>E-way bill:</b> {i.ewbNo || 'not available'}{i.ewbValid ? ` · valid till ${i.ewbValid}${i.ewbValidTime ? ' ' + i.ewbValidTime : ''}` : ''}{i.ewbVehicle ? ` · on vehicle ${i.ewbVehicle}` : ''}</div>
          <div className="grid grid-cols-3 gap-6 pt-8 text-sm"><div className="border-t-2 border-ink pt-1">Dispatch / gate</div><div className="border-t-2 border-ink pt-1">Driver</div><div className="border-t-2 border-ink pt-1">Receiver (stamp)</div></div>
          <div className="text-[11px] text-inkSoft">Printed {fmtDT(Date.now())} from Logistic Hub</div>
        </section>
      ))}
    </div>
  );
}
