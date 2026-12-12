export type Basis = 'Vehicle' | 'Weight' | 'Pallet';
export type OrderStatus = 'Open' | 'Active' | 'Fulfilled' | 'Cancelled';
export type ShipStatus =
  | 'Requested' | 'Accepted' | 'Assigned' | 'Towards Pickup' | 'At Pickup'
  | 'In Transit' | 'At Delivery' | 'Completed' | 'Cancelled' | 'Rejected';
export type Tracking = 'Active' | 'Passive' | 'Non-Tracking' | 'No GPS';
export type Consent = 'Granted' | 'Pending' | 'Expired' | 'Declined';
export type EPod = 'Pending' | 'Uploaded' | 'Verified';
export type InvStatus = 'Pending (Logistics)' | 'Pending (Finance)' | 'Approved' | 'Disapproved' | 'Billed' | 'Ready For Payment' | 'Paid';
export type ShipType = 'Primary' | 'Secondary' | 'LTL';

export interface Unit { id: string; code: string; name: string; division: string; city: string }
export interface Loc { id: string; city: string; state: string; zone: string; lat: number; lon: number; pincode: string; /** SAP route point (TVRAB) */ sapPoint?: string; source?: 'sap' }
export interface Carrier {
  id: string; name: string; code: string; type: string; shortName: string; paymentTerms: string;
  weightage: number; blocked: boolean; rating: number; fleet: number; lanes: string[]; rejectionPct: number; fulfilledPct: number;
  /** Transporter e-mail(s) for indent mails (one address or several separated by , or ;). Missing = the mail shows 'No e-mail'. */
  email?: string;
}
export interface Customer { id: string; name: string; rCode: string; zone: string; contact: string; csl: string; segment: string }
export interface Stop { type: 'P' | 'D'; locId: string; at: string; actual?: string }
export interface BidEntry { carrierId: string; price: number; at: string }
export interface Bid {
  startPrice: number; expiresAt: string; diffType: 'Percentage' | 'Amount'; diffValue: number; paymentTerms: string;
  vendors: string[]; bids: BidEntry[]; status: 'Open' | 'Awarded' | 'Expired'; winner?: string; awardedPrice?: number;
  /** Live mode, carrier users only: current lowest price (they see their own bids and this, never other vendors). */
  lowest?: number;
}
export interface Order {
  id: string; oin: string; unitId: string; customerId: string; mode: 'FTL' | 'BID'; basis: Basis; vehicleType: string; vehicles: number;
  stops: Stop[]; material: string; qty: number; uom: string; packages: number; po: string; so: string; project: string;
  segment: string; odc: boolean; tolerance: number; comments: string; status: OrderStatus; createdAt: string; createdBy: string;
  bid?: Bid; remarks: string[];
}
export interface Activity { at: string; actor: string; text: string }
export interface Shipment {
  sin: string; orderId: string; unitId: string; type: ShipType; direction: 'Outbound' | 'Inbound' | 'Others'; status: ShipStatus;
  carrierId: string; vehicleNo: string; vehicleType: string; driver: string; phone: string; provider: 'Jio' | 'Airtel' | 'Vi';
  consent: Consent; consentSince?: string; tracking: Tracking; ePod: EPod; freight: number; fromLocId: string; toLocId: string;
  pickupAt: string; progress: number; delayH: number; anomaly?: 'Tracking' | 'Speed' | 'Distance'; lr: string; km: number;
  ewayExpiry: string; ewayNo?: string;
  /** Outward tracking (live): trip fields */
  /** Billing documents on the vehicle (replaces Instavans / ZSMART_VEH); instavans = the Instavans vehicle holding it during the parallel run. */
  invoices?: TripInvoice[]; invoicePlant?: string; sapVehicle?: { ok: boolean; at: string; message: string; target?: string; simulated?: boolean };
  /** PO process (docs: Saved plans -> STO PO): SAP documents created or found for this trip, and the last status read from SAP. */
  loadList?: { lines: { delivery: string; item: string; matnr: string; desc: string; batch: string; qty: number; uom: string; cases: number; kg: number }[]; at: string; by: string };
  loadPlan?: { truck: { lengthCm: number; widthCm: number; heightCm: number; maxWeightKg: number }; utilizationPct: number; weightKg: number; weightPct: number; cartonsPlaced: number; cartonsRequested: number; status: string; frontSharePct: number; rearSharePct: number; byType: { name: string; requested: number; placed: number; weightKg: number; reason: string }[]; savedAt: string; by: string };
  watch?: { at: string; reason: string };
  detention?: { status: 'Requested' | 'Approved' | 'Rejected'; reason: string; requestedAt: string; by: string; until?: string; decidedAt?: string; decidedBy?: string; remark?: string };
  obd?: { number: string; items: { item: string; matnr: string; qty: number }[]; shipPoint?: string; at: string; by: string };
  sapShipment?: { number: string; route?: string; deliveries?: string[]; at: string; by: string };
  pgi?: { deliveries: { delivery: string; date: string; existing?: boolean }[]; complete: boolean; at: string; by: string };
  billing?: { number: string; numbers?: string[]; type?: string; existing?: boolean; at: string; by: string };
  sapStatus?: { at: string; po?: { ordered: number; onDelivery: number; received: number; receivedAll: boolean }; delivery?: { no: string; goodsIssued: boolean; goodsIssueDate?: string; route?: string }; billing?: { no: string; type?: string; odn?: string; value?: number; cancelled?: boolean }; shipment?: { no: string; route?: string; carrier?: string; stage?: string }; cost?: { no: string; net?: number; settled?: string; servicePo?: string; entrySheet?: string }; ses?: { no: string } };
  indentId?: string; indentItem?: number; freightRate?: { rate: number; per: string; currency: string }; shippingType?: string; deliveries?: Delivery[]; eccShipmentNo?: string; eccCost?: { net: number; tax: number; currency: string; status: string; at: string; source: string };
  loading?: Loading; sealNo?: string; departedAt?: string; arrivedAt?: string; plannedArrival?: string; etaAt?: string; delayFlag?: boolean; events?: TrackEvent[];
  receipt?: Receipt; pod?: { fileId: string; name: string; at: string; by: string }; driverConsent?: { at: string; by: string; version: string }; ulipCheck?: { ok: boolean; simulated: boolean; at: string };
  /** Dispatch notice to the transporter, prepared after the goods issue (sent only when mail is on) */ transporterNotice?: { to: string; carrier: string; subject: string; text: string; sent: boolean; simulated?: boolean; preparedAt: string; by: string };
  /** Shipment costing in SAP: pricing procedure, status phases done (pre = planning to loading start, post = loading end to shipment start) and the shipment cost document */ shipCost?: { pricing: string; pre?: { at: string; by: string }; post?: { at: string; by: string }; cost?: { no: string; net: number } };
  /** Reversals done in SAP from Logistic Hub (history) */ reversals?: { what: string; ref: string; reversal?: string; reason: string; at: string; by: string }[];
  /** Goods receipt (MIGO) the app posted in SAP for this trip's PO */ migo?: { materialDocument: string; year: string; existing?: boolean; at: string; by: string };
  /** The receiving depot closed the shipment costing */ costClosed?: { at: string; by: string };
  trackToken?: string; departPhoto?: string; pos?: { lat: number; lon: number; at: string; speed: number; source: string }; material: string; qty: number; customerId: string; log: Activity[]; gpsReason?: string; delayReason?: string;
}
export interface TripInvoice { no: string; plant: string; date: string; customer: string; cases: number; value: number; currency: string; grossKg: number; netKg: number; instavans?: { sin: string; vehicle: string };
  /** E-way bill from SAP table ZEWAY_BILL_LOG (mandatory): number, date, valid until, status (A active / C cancelled), vehicle on the bill. */
  ewbNo?: string; ewbDate?: string; ewbValid?: string; ewbValidTime?: string; ewbStatus?: string; ewbVehicle?: string; ewbMsg?: string; ewbManual?: boolean; ewbManualBy?: string }
export interface Delivery { no: string; plant?: string; shipTo: string; cartons: number; weightKg: number; volumeM3: number; source: 'sap' | 'manual'; irn?: string; ewbNo?: string; ewbValid?: string }
export interface Loading { weightKg: number; volumeM3: number; weightPct: number; volumePct: number; effectivePct: number; belowMin?: boolean; minPct: number; reason: string; approval: 'NotNeeded' | 'Pending' | 'Approved' | 'Rejected'; approvedBy?: string; at: string; by: string }
export interface TrackEvent { at: string; source: 'ULIP' | 'Manual' | 'System'; place: string; lat: number; lon: number; note?: string; by?: string }
export interface Receipt { arrivedAt: string; dispatched: number; cartonsReceived: number; damagedQty: number; shortage: number; unloadingCharge: number; detentionCharge: number; miscCharge?: number; remarks: string; chargesApproval: 'NotNeeded' | 'Pending' | 'Approved' | 'Rejected'; by: string; approvedBy?: string }
export interface VehicleType { code: string; name: string; maxWeightKg: number; maxVolumeM3: number; /** internal cargo size in cm (for the Loading Optimizer) */ lengthCm?: number; widthCm?: number; heightCm?: number; source?: 'sap' }
/** One transporter rate on a lane. SAP rows come from freight condition ZB00 (source 'sap'): mode = shippingType (VSART) + sapVehicle (ADD01);
 *  vehicleType is set only when ADD01 is a truck code, otherwise the rate applies to every vehicle. per = rate unit (KG = per kg gross weight). */
export interface LaneVendor {
  carrierId: string; priority: number; rate: number; currency?: string; per?: string; perQty?: number; vehicleType?: string; shippingType?: string;
  sapVehicle?: string; zdays?: string; validTo?: string; rateBasis?: string; sdabw?: string; shtyp?: string; route?: string; condTable?: string; condRecord?: string; source?: 'sap';
}
export interface Lane { id: string; fromLocId: string; toLocId: string; distanceKm: number; transitH: number; vendors: LaneVendor[]; sapRoutes?: string[]; syncedAt?: string }
export interface Offer { carrierId: string; offeredAt: string; expiresAt: string; response: 'Pending' | 'Accepted' | 'Rejected' | 'Timed out' | 'Withdrawn'; reason?: string; respondedAt?: string; rate: number; per?: string; currency?: string }
/** One driver / vehicle of an indent item (the vendor fills these three fields; `vehicles` rows per item). */
export interface IndentUnit { driver: string; phone: string; vehicleNo: string }
export type IndentItemStatus = 'Pending' | 'Submitted' | 'Rejected' | 'Expired' | 'Cancelled';
/** A transporter line of an indent: same indent number, item numbers 10, 20, 30 ... (shown IND123-10). docs/PHASE1_TRIP_TRAIL_DOC.md */
export interface IndentItem {
  itemNo: number; carrierId: string; cases: number; vehicles: number; qty: number; requiredAt: string; rate: number; per?: string; currency?: string;
  status: IndentItemStatus; expiresAt: string; units: IndentUnit[]; submittedAt?: string; rejectReason?: string; orderId?: string; sins?: string[];
  mail?: { to?: string; sent: boolean; simulated?: boolean; error?: string; at?: string };
  /** Set on a Rejected / Expired line HO has re-offered: the item number of the new line. The old line stops counting. */
  replacedBy?: number;
}
export interface Indent {
  id: string; unitId: string; laneId: string; fromLocId: string; toLocId: string; customerId: string; vehicleType: string; shippingType?: string; vehicles: number; requiredAt: string; deliveries: string[];
  material: string; qty: number; status: 'Draft' | 'Open' | 'Allocated' | 'Partly allocated' | 'Vehicle Assigned' | 'Cancelled'; offers: Offer[]; escalated?: boolean; orderId?: string; sin?: string; createdAt: string; createdBy: string; remarks: string[];
  /** Phase 1: total cases and the transporter items. Absent on legacy single-transporter indents. */
  cases?: number; items?: IndentItem[];
  /** The STO PO this indent serves (Distribution Planning: saved plan -> PO). */
  poRef?: { planId: number; poKey: string; poNumber: string };
}
export interface TmsSettings { offerTimeoutH: number; capacityMinPct: number; invoiceTolerancePct: number; delayMarginH: number; unlinkedAlertH: number; invoiceMailbox: string; p2pMailbox?: string; consentVersion: string; consentText: string }
export interface Invoice {
  id: string; sin: string; carrierId: string; unitId: string; status: InvStatus; amount: number; sapDoc?: string; miro: string;
  date: string; vehicleNo: string; history: Activity[]; simulated?: boolean;
  invoiceNo?: string; lrNo?: string; expected?: number; basis?: string; extras?: number; variancePct?: number; review?: 'OK' | 'Under Review' | 'Cleared' | 'Rejected'; fileId?: string; mailedAt?: string;
  /** HO Invoice Approver's check against the costing, with the comment */ check?: { decision: 'Approved' | 'Rejected'; comment: string; by: string; at: string; expected: number; basis: string; variancePct: number; tolerancePct: number; withinTolerance: boolean };
  /** Mail to P2P with the invoice attached: prepared, sent only when mail is on */ p2p?: { to: string; subject: string; text: string; sent: boolean; simulated?: boolean; preparedAt: string; by: string };
}
export interface Voucher { id: string; carrierId: string; amount: number; status: 'Draft' | 'Posted'; date: string; invoices: string[] }
export interface Note { id: string; kind: 'Debit' | 'Credit'; carrierId: string; amount: number; reason: string; date: string; sin: string }
export interface AppUser { id: string; name: string; email: string; designation: string; units: string[]; roles: string[]; lastSignin: string; carrierId?: string; /** SAP plant codes a depot user works for (Sender / Receiver Depot see only these) */ plants?: string[] }
export interface Notification { id: string; at: string; level: 'info' | 'warn' | 'crit'; text: string; read: boolean }
export interface Geofence { id: string; name: string; type: 'Pickup' | 'Delivery' | 'Warehouse'; locId: string; radiusM: number; completions: number }

export interface Db {
  units: Unit[]; locs: Loc[]; carriers: Carrier[]; customers: Customer[]; orders: Order[]; shipments: Shipment[];
  invoices: Invoice[]; vouchers: Voucher[]; notes: Note[]; users: AppUser[]; notifications: Notification[]; geofences: Geofence[];
  seq: number;
  vehicleTypes?: VehicleType[]; lanes?: Lane[]; indents?: Indent[]; settings?: Partial<TmsSettings>;
  /** Texts of SAP codes on lane rates: vehicle / rate method (ADD01) and shipping type (VSART). */
  sapTexts?: { vehicles: Record<string, string>; shipping: Record<string, string> };
}

export const ROLE_PERMS: Record<string, { label: string; perms: { key: string; label: string }[] }> = {
  'Allocation Executive': { label: 'Allocation Executive', perms: [
    { key: 'order.create', label: 'Post Order' }, { key: 'order.allocate', label: 'Allocate Order' },
    { key: 'order.cancel', label: 'Cancel / Delete Order' }, { key: 'bid.award', label: 'Award Bid' } ] },
  'Carrier Administrator': { label: 'Carrier Administrator', perms: [
    { key: 'carrier.add', label: 'Add Carrier Lanes' }, { key: 'carrier.block', label: 'Block Carrier' },
    { key: 'carrier.delete', label: 'Delete Carrier Lanes' }, { key: 'carrier.weightage', label: 'Edit Carrier Weightage' } ] },
  'Finance Executive': { label: 'Finance Executive', perms: [
    { key: 'inv.approve.l', label: 'Approve Invoice (Logistics)' }, { key: 'voucher.create', label: 'Create Payment Voucher' } ] },
  'Finance Administrator': { label: 'Finance Administrator', perms: [
    { key: 'inv.approve.f', label: 'Approve Invoice (Finance)' }, { key: 'inv.pay', label: 'Release Payment' }, { key: 'note.create', label: 'Raise Debit / Credit Note' } ] },
  'Marketing': { label: 'Marketing', perms: [{ key: 'customer.edit', label: 'Edit Customers' }, { key: 'report.view', label: 'View Reports' }] },
  'Control Tower': { label: 'Control Tower', perms: [
    { key: 'ship.update', label: 'Update Shipment / Delay Reasons' }, { key: 'sim.manage', label: 'Manage SIM Consent' }, { key: 'report.view', label: 'View Reports' } ] },
  'Carrier Vendor': { label: 'Carrier Vendor', perms: [{ key: 'bid.place', label: 'Place bids (own carrier)' }, { key: 'indent.respond', label: 'Accept / reject indents' }, { key: 'ship.assign.own', label: 'Assign vehicle, depart, POD, invoice (own trips)' }] },
  'Depot User': { label: 'Depot User', perms: [{ key: 'tasks.view', label: 'My tasks' }, { key: 'indent.create', label: 'Raise indents' }, { key: 'indent.cancel', label: 'Cancel indents' }, { key: 'trip.manage', label: 'Link deliveries, loading check, receipt, POD' }] },
  'Sender Depot': { label: 'Sender Depot', perms: [{ key: 'indent.create', label: 'Raise indents' }, { key: 'indent.cancel', label: 'Cancel indents' }, { key: 'trip.manage', label: 'OBD, shipment, loading, invoice, e-way bill, PGI' }, { key: 'tasks.view', label: 'My tasks (own plants)' }] },
  'Receiver Depot': { label: 'Receiver Depot', perms: [{ key: 'trip.manage', label: 'Receipt, damage / shortage, charges, POD, goods receipt' }, { key: 'tasks.view', label: 'My tasks (own plants)' }] },
  'HO Invoice Approver': { label: 'HO Invoice Approver', perms: [{ key: 'invoice.review', label: 'Check transporter invoices against costing' }, { key: 'report.view', label: 'View Reports' }, { key: 'tasks.view', label: 'My tasks' }] },
  'Depot Head': { label: 'Depot Head', perms: [{ key: 'tasks.view', label: 'My tasks' }, { key: 'trip.manage', label: 'Trip work' }, { key: 'loading.approve', label: 'Approve under-loaded vehicles' }, { key: 'charges.approve', label: 'Approve unloading / detention' }, { key: 'indent.create', label: 'Raise indents' }] },
  'HO Logistics': { label: 'HO Logistics', perms: [{ key: 'tasks.view', label: 'My tasks' }, { key: 'lane.manage', label: 'Lanes, vehicle types, SAP lane sync' }, { key: 'indent.override', label: 'Override capacity / offer to a vendor' }, { key: 'invoice.review', label: 'Review out-of-tolerance invoices' }, { key: 'settings.manage', label: 'Thresholds and mailbox' }, { key: 'trip.manage', label: 'Trip work' }] },
  'Distribution Planner': { label: 'Distribution Planner', perms: [{ key: 'tasks.view', label: 'My tasks' }, { key: 'plan.view', label: 'View Distribution Planning' }, { key: 'plan.run', label: 'Refresh from SAP, upload forecast' }, { key: 'plan.save', label: 'Save a plan' }, { key: 'plan.po', label: 'Check and create STO POs in SAP' }, { key: 'plan.release', label: 'Release the day\'s final plan' }, { key: 'detention.approve', label: 'Approve truck detention at dispatch' }] },
  'Admin': { label: 'Admin', perms: [{ key: 'user.manage', label: 'Manage Users' }, { key: '*', label: 'All permissions' }] },
};
