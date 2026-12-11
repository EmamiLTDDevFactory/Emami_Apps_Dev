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
        { key: 'costing', label: 'Shipment costing (pricing procedure) and status up to loading start', done: !!(s.shipCost && s.shipCost.pre), detail: s.shipCost && s.shipCost.pre ? `Pricing procedure ${s.shipCost.pricing}; planned, checked in, loading started${s.shipCost.cost ? ` · shipment cost ${s.shipCost.cost.no}` : ''}` : 'Give the pricing procedure' },
        { key: 'loadplan', label: 'Load optimizer plan and loading check (optional)', optional: true, blocked: !!s.loading && ['Pending', 'Rejected'].includes(s.loading.approval), done: !!s.loadPlan && !!s.loading && !['Pending', 'Rejected'].includes(s.loading.approval), detail: !s.loadPlan ? 'Loading plan not saved yet' : !s.loading ? `Plan saved (${n}); loading check not run` : s.loading.approval === 'Pending' ? 'Waiting for the depot head to approve the load' : s.loading.approval === 'Rejected' ? 'Load rejected' : `Plan saved (${n}); load ${s.loading.effectivePct}%${s.loading.belowMin ? ' (below the minimum, allowed)' : ''}` },
        { key: 'pgi', label: 'Goods issue (PGI)', done: pgi, detail: pgi ? 'Posted' : 'Not posted yet' },
        { key: 'shipstart', label: 'Loading end, shipment completion and shipment start', done: !!(s.shipCost && s.shipCost.post), detail: s.shipCost && s.shipCost.post ? `Done${s.shipCost.cost ? ` · shipment cost ${s.shipCost.cost.no} (${s.shipCost.cost.net})` : ' · no shipment cost document yet'}` : 'After the goods issue' },
        { key: 'invoice', label: 'Invoice created', done: !!(s.billing && s.billing.number), detail: s.billing && s.billing.number ? `Billing ${s.billing.number}` : 'Not created yet' },
        { key: 'ewb', label: 'E-way bill attached', done: invs.length > 0 && invs.every((i) => ewbOk(i, nowMs)), detail: invs.length ? `${invs.filter((i) => ewbOk(i, nowMs)).length} of ${invs.length} invoice(s) with an active e-way bill` : 'No invoice on the vehicle yet' },
        { key: 'intimate', label: 'Transporter informed of the dispatch', done: !!s.transporterNotice, detail: s.transporterNotice ? `${s.transporterNotice.sent ? 'Sent' : 'Prepared (not sent)'}${s.transporterNotice.to ? ` to ${s.transporterNotice.to}` : ''}` : 'Not prepared yet' },
    ];
    // an optional step never holds back the ones after it (unless it was run and is waiting for / refused by the depot head)
    let active = false;
    return steps.map((x) => ({ key: x.key, label: x.label, detail: x.detail, ...(x.optional ? { optional: true } : {}), ...(x.optional && !x.done && !x.blocked ? { skippable: true } : {}),
        state: x.done ? 'done' : x.optional && !x.blocked ? 'todo' : !active ? (active = true, 'active') : 'todo' }));
}

/** Receiver depot checklist of one trip, in the order the depot works. Same shape as senderSteps. */
function receiverSteps(s, nowMs = Date.now()) {
    const r = s.receipt, chargesOpen = r && ['Pending', 'Rejected'].includes(r.chargesApproval);
    const sum = r ? (r.unloadingCharge || 0) + (r.detentionCharge || 0) + (r.miscCharge || 0) : 0;
    const got = !!s.migo || !!(s.sapStatus && s.sapStatus.po && s.sapStatus.po.receivedAll);
    const steps = [
        { key: 'check', label: 'Physical check: damage and shortage', done: !!r, detail: r ? `${r.cartonsReceived} of ${r.dispatched} received${r.damagedQty ? `, ${r.damagedQty} damaged` : ''}${r.shortage ? `, ${r.shortage} short` : ''}` : left(s) ? 'Truck is on its way; record the receipt on arrival' : 'Not dispatched yet' },
        { key: 'charges', label: 'Unloading, detention and other charges', done: !!r && !chargesOpen, detail: !r ? '—' : r.chargesApproval === 'NotNeeded' ? 'No charges' : `Rs ${sum} · ${r.chargesApproval === 'Pending' ? 'waiting for the depot head' : r.chargesApproval === 'Rejected' ? 'rejected, enter again' : 'approved'}` },
        { key: 'costing', label: 'Shipment costing closed', done: !!s.costClosed, detail: s.costClosed ? `Closed by ${s.costClosed.by}` : r && !chargesOpen ? 'Ready to close' : 'After the charges are settled' },
        { key: 'migo', label: 'Goods receipt (MIGO) posted in SAP', done: got, detail: s.migo ? `Material document ${s.migo.materialDocument}/${s.migo.year}` : got ? 'Posted in SAP' : 'Not posted yet' },
        { key: 'pod', label: 'POD uploaded', done: !!s.pod, detail: s.pod ? s.pod.name : 'Not uploaded yet' },
    ];
    let active = false;
    return steps.map((x) => ({ key: x.key, label: x.label, detail: x.detail, state: x.done ? 'done' : !active ? (active = true, 'active') : 'todo' }));
}

module.exports = { receiverSteps, senderSteps, ewbOk, hasObd, left };
