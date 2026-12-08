'use strict';
/* Sender depot checklist of one trip (truck), in the order the depot works. Pure: shipment in, steps out.
   Each step: { key, label, state: done | active | todo, detail, why } - the first step not done is the active one. */

const ewbOk = (i, nowMs) => !!i.ewbNo && !['C', 'X', 'R'].includes(String(i.ewbStatus || '').toUpperCase()) && !(i.ewbValid && Date.parse(`${i.ewbValid}T${String(i.ewbValidTime || '235959').replace(/(\d\d)(\d\d)(\d\d)/, '$1:$2:$3')}+05:30`) < nowMs);
const hasObd = (s) => !!(s.obd || (s.deliveries || []).length);
const left = (s) => !!s.departedAt || ['In Transit', 'At Delivery', 'Completed'].includes(s.status);

function senderSteps(s, nowMs = Date.now()) {
    const invs = s.invoices || [], shipNo = (s.sapShipment && s.sapShipment.number) || s.eccShipmentNo;
    const pgi = !!((s.pgi && s.pgi.complete) || (s.sapStatus && s.sapStatus.delivery && s.sapStatus.delivery.goodsIssued));
    const n = s.loadPlan ? `${Math.round(s.loadPlan.utilizationPct || 0)}% volume` : '';
    const steps = [
        { key: 'truck', label: 'Truck assigned to the trip', done: !!s.vehicleNo && s.status !== 'Requested' && s.status !== 'Accepted', detail: s.vehicleNo ? `${s.vehicleNo}${s.driver ? ` · ${s.driver}` : ''}` : 'Waiting for the transporter' },
        { key: 'obd', label: 'Outbound delivery (OBD)', done: hasObd(s), detail: hasObd(s) ? [...new Set([s.obd && s.obd.number, ...(s.deliveries || []).map((d) => d.no)].filter(Boolean))].join(', ') : 'Not created yet' },
        { key: 'shipment', label: 'Shipment and shipment costing', done: !!shipNo, detail: shipNo ? `Shipment ${shipNo}${s.sapStatus && s.sapStatus.cost ? ' · costing started' : ''}` : 'Not created yet' },
        { key: 'loadplan', label: 'Load optimizer plan and loading check', done: !!s.loadPlan && !!s.loading && !['Pending', 'Rejected'].includes(s.loading.approval), detail: !s.loadPlan ? 'Loading plan not saved yet' : !s.loading ? `Plan saved (${n}); loading check not run` : s.loading.approval === 'Pending' ? 'Waiting for the depot head to approve the load' : s.loading.approval === 'Rejected' ? 'Load rejected' : `Plan saved (${n}); load ${s.loading.effectivePct}%` },
        { key: 'invoice', label: 'Invoice created', done: !!(s.billing && s.billing.number), detail: s.billing && s.billing.number ? `Billing ${s.billing.number}` : 'Not created yet' },
        { key: 'ewb', label: 'E-way bill attached', done: invs.length > 0 && invs.every((i) => ewbOk(i, nowMs)), detail: invs.length ? `${invs.filter((i) => ewbOk(i, nowMs)).length} of ${invs.length} invoice(s) with an active e-way bill` : 'No invoice on the vehicle yet' },
        { key: 'pgi', label: 'Goods issue (PGI)', done: pgi, detail: pgi ? 'Posted' : 'Not posted yet' },
        { key: 'intimate', label: 'Transporter informed of the dispatch', done: !!s.transporterNotice, detail: s.transporterNotice ? `${s.transporterNotice.sent ? 'Sent' : 'Prepared (not sent)'}${s.transporterNotice.to ? ` to ${s.transporterNotice.to}` : ''}` : 'Not prepared yet' },
    ];
    let active = false;
    return steps.map((x) => ({ key: x.key, label: x.label, detail: x.detail, state: x.done ? 'done' : !active ? (active = true, 'active') : 'todo' }));
}

module.exports = { senderSteps, ewbOk, hasObd, left };
