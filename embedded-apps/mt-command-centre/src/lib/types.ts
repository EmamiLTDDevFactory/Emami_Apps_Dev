export interface Me { email: string; roles: string[]; scope: { salesOrgs?: string[]; plants?: string[] }; system: string; demo: boolean; writes: string; checkOnly?: boolean }
export interface Action { label: string; to: string; query?: Record<string, string> }
export interface Insight { id: string; kind: string; severity: 'critical' | 'high' | 'medium' | 'info'; title: string; detail: string; impact: number; count: number; action: Action }
export interface Kpis { openOrders: number; openValue: number; fillRate: number; dispatchedToday: number; toInvoice: number; overdue: number; receivable: number }
export interface Home { system: string; demo: boolean; kpis: Kpis; insights: Insight[]; todo: { id: string; title: string; action: Action }[]; running: { id: string; label: string; progress: { done: number; total: number } }[] }
export interface VhValue { code: string; text: string; extra?: Record<string, string | number> }

export interface Order {
  salesOrder: string; orderType: string; salesOrg: string; distChannel: string; soldTo: string; soldToName: string; shipTo: string; customerPo: string; createdOn: string;
  source: string; netValue: number; currency: string; orderedQty: number; confirmedQty: number; deliveredQty: number; status: string; creditBlocked: boolean; deliveryBlock: string; plants: string[];
  category?: string; billingBlock?: string; orderReason?: string; referenceDoc?: string; createdBy?: string;
}
export interface Line {
  salesOrder: string; item: string; scheduleLine: string; salesOrg: string; plant: string; material: string; materialText: string; soldTo: string; soldToName: string; shipTo: string; shipToName: string;
  customerGroup: string; requestedQty: number; confirmedQty: number; deliveredQty: number; requestedDate: string; unitPrice: number; uom: string; customerPo: string; poValidTo?: string;
  appointmentAt?: string | null; creditBlocked?: boolean; deliveryBlock?: string; promotion?: boolean;
}
export interface Flow {
  order?: Order; items?: { item: string; material: string; materialText: string; qty: number; confirmed: number; delivered: number; unitPrice: number }[];
  deliveries: Delivery[]; billing: Invoice[]; accounting: { document: string; billingDoc: string; amount: number; cleared: boolean }[];
}
export interface NewOrder { ref: string; salesOrg: string; distChannel: string; division: string; soldTo: string; shipTo: string; customerPo: string; requestedDate: string; items: { material: string; plant: string; quantity: number }[] }
export interface DocResult { ref: string; ok: boolean; po?: string; salesOrder?: string; delivery?: string; materialDoc?: string; billingDoc?: string; messages: { type: string; text: string }[]; unknown?: boolean; simulated?: { netValue: number; tax?: number } }
export type DocAction = 'CREATE_SO' | 'CREATE_DELIVERY' | 'POST_GI' | 'CREATE_BILLING';
export interface BatchSummary { total: number; ok: number; failed: number; unknown: number }
export interface Batch { id: string; status: string; action: string; label: string; progress: { done: number; total: number }; results?: DocResult[]; summary?: BatchSummary; createdAt?: string; createdBy?: string; error?: string }

// short stock
export interface FieldDef { label: string; type: 'code' | 'bool' | 'number'; vh?: string; options?: string[] }
export interface BopMeta { fields: Record<string, FieldDef>; ops: Record<string, string[]>; sortable: Record<string, string>; strategies: string[] }
export interface Condition { field: string; op: string; values: (string | number)[] }
export interface SegmentInput { name: string; description?: string; groups: Condition[][]; sort: { field: string; dir: 'asc' | 'desc' }[] }
export interface Segment extends SegmentInput { id: string; version: number; status: string; demo?: boolean; updatedAt?: string }
export interface SegmentPreview { count: number; orders: number; customers: number; value: number }
export interface VariantSettings { maxReductionPct: number; fairnessCapPct: number; highValueImpact: number; protectAppointmentHours: number; freezeExpiredPo: boolean }
export interface VariantInput { name: string; description?: string; steps: { segmentId: string; strategy: string }[]; settings: VariantSettings }
export interface Variant extends VariantInput { id: string; version: number; status: string }
export interface RunLine {
  key: string; salesOrder: string; item: string; plant: string; material: string; materialText: string; soldTo: string; soldToName: string; demand: number; baseline: number; proposed: number;
  delta: number; strategy: string | null; segment: string; rank: number | null; score: number; status: string; reason: string; approval: string; flags: string[]; explanation: string; outcome?: string; sapMessage?: string; unitPrice: number;
  customerGroup?: string; requestedDate?: string; protection?: string | null;
}
export interface RunGroup { key: string; plant: string; material: string; materialText: string; status: string; exceptions: string[]; freeAtp: number; pool?: number; demand: number; baseline: number; proposed: number; lines: number; changed: number; fillBefore: number; fillAfter: number; benefit: number; harm: number }
export interface Run {
  id: string; version: number; status: string; variantId: string; variantName: string; createdBy: string; createdAt: string;
  totals: { lines: number; groups: number; changed: number; gained: number; lost: number; infeasible: number; elevated: number; approval: string; benefit: number; harm: number };
  groups?: RunGroup[]; lines?: RunLine[]; history: { at: string; by: string; what: string }[]; staleReason?: string; approvalExpiresAt?: string; outcome?: { applied: number; failed: number }; filter?: { plants: string[]; materials: string[] };
}

// dispatch
export interface ReadyLine { salesOrder: string; item: string; plant: string; material: string; materialText: string; qty: number; uom: string; requestedDate: string; customerPo: string; appointmentAt?: string | null; value: number }
export interface ReadyGroup { key: string; plant: string; shipTo: string; shipToName: string; soldToName: string; lines: ReadyLine[]; value: number; earliest: string }
export interface Delivery {
  delivery: string; createdOn: string; plant: string; soldTo: string; soldToName: string; shipTo: string; shipToName: string; customerPo: string; goodsIssued: boolean; goodsIssueDate: string | null;
  billed: boolean; billingDoc?: string; items: { item: string; material: string; materialText: string; qty: number; uom: string; batch: string; expiryDate: string | null; salesOrder: string }[]; asn?: { id: string; status: string } | null;
}
export interface Billable { delivery: string; soldTo: string; soldToName: string; plant: string; goodsIssued: boolean; createdOn: string; customerPo: string; items: number; blocked: string }
export interface Asn { id: string; version: number; status: string; delivery: string; shipToName: string; soldToName: string; customerPo: string; appointmentAt: string | null; vehicleNo: string; transporter: string; totalQty: number; items: { material: string; materialText: string; ean: string; qty: number; batch: string; expiryDate: string | null }[]; grn?: { no: string; shortQty: number; outcome?: GrnOutcome | null } }

// money
export interface Invoice { billingDoc: string; billingDate: string; soldTo: string; soldToName: string; netValue: number; tax: number; currency: string; irn?: string; customerPo?: string; deliveries: string[] }
export interface OpenItem { billingDoc: string; customer: string; customerName: string; amount: number; dueDate: string; documentDate: string }
export interface Receivable { customer: string; customerName: string; open: number; overdue: number; items: number; oldestDue: string }
export interface CashMatch { payer: string | null; caseType: string; caseLabel: string; severity: string; band: string; score: number; hardBlock: boolean; flags: { code: string; severity: string; text: string }[]; best: { kind: string; invoices: string[]; invoiceTotal: number; difference: number; parts: Record<string, number> } | null; exposure: number }
export interface CashCase { id: string; version: number; status: string; amount: number; receipt: { remitter: string; narrative: string; utr: string; valueDate: string }; match: CashMatch; slaDueAt: string; proposedBy?: string; history: { at: string; by: string; what: string }[]; demo?: boolean }
export interface Claim { id: string; version: number; status: string; reason: string; reasonLabel: string; amount: number; customer: string; customerName?: string; customerRef: string; invoices: string[]; flags: string[]; evidence: { name: string; provided: boolean }[]; note: string; createdBy: string; createdAt: string; acceptedAmount?: number; customerPo?: string; contest?: string; chaseBy?: string; asn?: string }

// customer PO upload
export interface PoLine { casePack?: number; row: number; material: string; materialText: string; article: string; ean: string; matchedBy: string; qty: number; uom: string; price: number | null; plant: string; issues: string[]; sapPrice?: number; variancePct?: number | null; confirmedQty?: number }
export interface CustomerPo {
  id: string; version: number; status: string; poNumber: string; soldTo: string; soldToName?: string; shipTo: string; shipToName?: string; shipToFrom?: string; poDate: string; poValidTo: string; deliveryDate: string; lines: PoLine[]; lineCount: number;
  issues: string[]; warnings: string[]; sapIssues?: string[]; value: number; sapValue?: number | null; checkedAt?: string | null; salesOrder?: string | null; fileName: string; createdAt: string;
}

// admin
export interface Member { email: string; roles: string[]; scope: { salesOrgs?: string[]; plants?: string[] }; updatedBy?: string; updatedAt?: string }
export interface AuditEntry { id: number; at: string; actor: string; action: string; object: string; detail: Record<string, unknown> }
export interface Health { system: string; source: string; writes: string; sap: { active: number; waiting: number; max: number }; store: string; cache: number }

// stock pick rules (batch determination)
export interface BatchFieldDef { label: string; type: 'code' | 'number' | 'date' | 'bool'; unit?: string; vh?: string; options?: string[]; help?: string }
export interface StockRuleMeta {
  scopeFields: Record<string, FieldDef>; batchFields: Record<string, BatchFieldDef>; ops: Record<string, string[]>; scopeOps: Record<string, string[]>;
  sortFields: Record<string, string>; sortModes: Record<string, string>;
}
export interface StockRuleInput {
  name: string; description?: string; priority: number; active: boolean; validFrom?: string; validTo?: string;
  scope: Condition[][]; requirements: Condition[]; sortMode: string; sort: { field: string; dir: 'asc' | 'desc' }[];
  split: { maxBatches: number; minQtyPerBatch: number; wholeCases: boolean; allowPartial: boolean };
  options: { matchPoMrp: boolean; noOlderThanLastShipped: boolean };
}
export interface StockRule extends StockRuleInput { id: string; version: number; status: string; demo?: boolean; updatedAt?: string; updatedBy?: string }
export interface BatchPick { batch: string; qty: number; expiryDate: string; mfgDate: string; mrp: number; remainingShelfLifePct: number; storageLocation?: string }
export interface StockPreview {
  available: boolean; note?: string; keyDate?: string;
  line?: { salesOrder: string; item: string; material: string; materialText: string; plant: string; soldToName: string; qty: number };
  pick?: { ruleName: string; picks: BatchPick[]; excluded: { batch: string; expiryDate: string; remainingShelfLifePct: number; qty: number; reasons: string[] }[]; pickedQty: number; shortQty: number; ok: boolean; explanation: string };
  batches?: { batch: string; qty: number; mfgDate: string; expiryDate: string; mrp: number; batchStatus: string; remainingShelfLifePct: number; remainingShelfLifeDays: number }[];
}

// supply protection
export type SpMode = 'LOG' | 'ENFORCE' | 'OFF';
export type SpChar = 'soldTo' | 'customerGroup' | 'salesOrg' | 'distChannel';
export interface SpGroup { id?: string; name: string; priority?: number; qty: number; match: Partial<Record<SpChar, string[]>>; byBucket?: Record<string, number> }
export interface SpGroupFigures { id: string; name: string; priority: number; protected: number; consumed: number; remaining: number; demand: number }
export interface SpObject { id: string; material: string; plant: string; bucket: 'WEEK' | 'MONTH'; mode: SpMode; validFrom: string; validTo: string; note?: string; groups: SpGroup[];
  active: boolean; buckets: { bucket: string; ends: string; groups: SpGroupFigures[] }[]; alerts: { tone: 'bad' | 'warn' | 'info'; text: string }[] }
export interface SpCheck { confirmable: number; wouldConfirm?: number; held: number; group: string | null; mode: SpMode | null; enforce: boolean; object: string | null; bucket: string | null; holders: { name: string; priority: number; qty: number }[] }

// retailer scorecard
export interface ScoreFigures { orders: number; fillRate: number | null; lineFillRate: number | null; lines: number; inFullPct: number | null; onTimePct: number | null; otifPct: number | null; value: number; missReasons: { reason: string; count: number }[] }
export interface ScoreRow extends ScoreFigures {
  soldTo: string; soldToName: string; targets: { fillRate: number; lineFill: number; otif: number }; asnOnTimePct: number | null; grnShortPct: number | null; penalties: number; penaltyValue: number; below: string[];
  dcs: (ScoreFigures & { shipTo: string; shipToName: string })[];
}
export interface RetailerTerms { fillRateTarget: number; lineFillTarget: number; otifTarget: number; grnTolerancePct: number; transitDays: number; chaseDays: number }
export interface Scorecard { from: string; until: string; days: number; overall: ScoreFigures; rows: ScoreRow[]; terms: { default: RetailerTerms; customers: Record<string, Partial<RetailerTerms>> } }
export interface GrnOutcome { kind: string; text: string; shortPct?: number; value?: number; claimId?: string }

// ---------------------------------------------------------------- rev 2: documents, STO, overview, reports
export type DocKind = 'sales' | 'delivery' | 'billing';
export type Msg = { type: string; text: string };
/** A SAP document as displayed (sales document / delivery / billing): header fields + items; shapes differ by kind. */
export type AnyDoc = Record<string, any> & { items: Record<string, any>[] };
/** Return with reference to an invoice: one invoice item and how much of it can still come back. */
export interface ReturnLine { refItem: string; material: string; materialText: string; plant: string; batch: string; expiryDate: string | null; uom: string; invoicedQty: number; returnedQty: number; returnableQty: number; unitPrice: number }
export interface ReturnInvoice {
  billingDoc: string; billingType: string; billingDate: string; soldTo: string; soldToName: string; salesOrg: string; distChannel: string; division: string; customerPo: string;
  blocked: string; gstCreditNoteBy: string; gstLate: boolean; lines: ReturnLine[];
}
export interface StoStep { key: string; label: string; state: 'done' | 'active' | 'todo'; detail: string }
export interface StoItem { item: string; material: string; materialText: string; qty: number; uom: string; issued: number; received: number; openQty: number; inTransit: number; transferPrice: number }
export interface Sto {
  po: string; docType: string; supplyingPlant: string; receivingPlant: string; createdOn: string; createdBy: string; deliveryDate: string; note: string; status: string;
  gstTreatment: string; leadTimeDays: number; distanceKm: number; netValue: number; delivery: string | null; giDoc: string | null; giDate: string | null; billingDoc: string | null;
  irn: string | null; ewayBill: string | null; ewbValidTo: string | null; ewbStatus: string; grDocs: string[]; grDate: string | null; dueDate: string; late: boolean; transitLoss: number;
  items: StoItem[]; steps: StoStep[];
}
export interface StoLane { supplyingPlant: string; receivingPlant: string; leadTimeDays: number; docType: string; gstTreatment: string; transferPricePct: number; ewbThreshold: number; distanceKm: number; active: boolean; supplyingState?: string; receivingState?: string; route?: string; lastUsed?: string | null; orderCount?: number }
export interface StoProposal { receivingPlant: string; supplyingPlant: string; material: string; materialText: string; shortQty: number; inTransit: number; proposedQty: number; leadTimeDays: number; docType: string; value: number; supplierFree: number }
export interface OvKpi { id: string; label: string; value: number; type: 'money' | 'num' | 'pct'; sub: string; to: string; query: Record<string, string>; tone: 'accent' | 'good' | 'warn' | 'bad'; formula: string }
export interface Overview {
  kpis: OvKpi[]; steps: { id: string; label: string; count: number; errors?: number; errorsLabel?: string; to: string; query: Record<string, string> }[];
  watch: { kind: string; tone: 'bad' | 'warn'; title: string; detail: string; to: string; query: Record<string, string> }[];
  trend: { day: string; ordered: number; invoiced: number }[]; ageing: { label: string; value: number }[]; topCustomers: { key: string; label: string; value: number }[];
  service: { key: string; label: string; fillRate: number | null; otif: number | null; target?: number }[]; system: string; demo: boolean;
}
export interface Task { id: string; type: string; title: string; detail: string; to: string; query: Record<string, string>; late?: boolean }
export interface ReportDef { id: string; group: string; title: string; hint: string; screen?: string }
/** Customer ledger (statement of account): one FI line item; debit or credit is filled, balance runs. */
export interface LedgerLine {
  postingDate: string; docType: string; typeText: string; document: string; billingDoc: string; reference: string; amount: number; debit: number; credit: number; balance: number;
  dueDate: string | null; clearingDoc: string | null; clearingDate: string | null; open: boolean;
}
export interface CreditExposure {
  customer: string; customerName: string; currency: string; limit: number | null; creditArea: string; riskCategory: string;
  totals: { receivables: number; invoices: number; credits: number; overdue: number; deliveries: number; orders: number; exposure: number };
  headroom: number | null; usedPct: number | null; rule: string;
  openOrders: { salesOrder: string; createdOn: string; customerPo: string; creditBlocked: boolean; openValue: number }[];
  openDeliveries: { delivery: string; createdOn: string; goodsIssued: boolean; customerPo: string; value: number }[];
  openInvoices: { document: string; documentDate: string; dueDate: string; amount: number; overdueDays: number }[];
}
export interface Ledger {
  customer: string; customerName: string; currency: string; from: string; to: string; opening: number; debits: number; credits: number; closing: number;
  totals: { dr: number; cr: number; balanced: boolean }; debit: LedgerLine[]; credit: LedgerLine[]; statement: LedgerLine[];
  summary: { invoices: number; receipts: number; openInPeriod: number; openCount: number };
}
export interface ReportCol { key: string; label: string; type: 'text' | 'code' | 'num' | 'money' | 'date' | 'status'; doc?: 'sales' | 'delivery' | 'billing' | 'sto' }
/** How a report tile is made: rows = indexes into Report.rows it counts / adds up / averages. */
export interface KpiBasis { how: 'count' | 'sum' | 'avg'; field: string | null; count: number; rows: number[]; text: string }
export interface Report { id: string; title: string; hint: string; group: string; dateField: string | null; columns: ReportCol[]; rows: Record<string, string | number | null>[]; total: number; kpis: { label: string; value: number; type: string; tone?: 'good' | 'warn' | 'bad'; basis?: KpiBasis }[] }
/** Basis of a figure: the rule, the working with real numbers, and the documents it is built from (misses first). */
export interface Basis {
  id: string; title: string; rule: string; formula?: string; equation: string; period?: string; note?: string;
  parts: { label: string; value: number; type: string }[]; result: { label: string; value: number | null; type: string; share?: number | null };
  columns: { key: string; label: string; type: string; doc?: string }[]; rows: (Record<string, string | number | boolean | null> & { miss?: boolean })[];
  count: number; truncated: boolean; total?: string; action?: { label: string; to: string; query: Record<string, string> } | null;
}

// ---------------------------------------------------------------- retailer POs (ZB2B staging -> sales orders, engine ZCL_MT_B2B_SO_ENGINE)
export type B2bQueue = 'MAPPING' | 'PRICE' | 'STOCK' | 'BLOCKED';
export type B2bQueueState = 'OPEN' | 'WAITING_APPROVAL' | 'WAITING_RETAILER' | 'CLOSED' | 'RESOLVED';
export interface B2bCheck { id: string; label: string; ok: boolean; detail: string }
export interface B2bPrice { mode: 'E' | 'Z' | 'T'; zslp: number; zcmt: number | null; diff: number | null; tol: number; zcmtAmount: number | null; zmdfAmount: number | null; zdo5Amount: number }
export interface B2bBatch { batch: string; storageLocation: string; mrp: number; mfgDate: string; expiryDate: string; remainingPct: number; freeQty: number }
export interface B2bResult { outcome: 'ON_ORDER' | 'REJECTED' | 'NOT_ON_ORDER'; reason: { code: string; text: string } | null; queue: B2bQueue | null; checks: B2bCheck[]; warnings: string[];
  createMrpRecord: boolean; fefo: B2bBatch[]; freshQty: number; price: B2bPrice | null;
  /** SAP order simulation (check runs / simulate): net value, tax, confirmed quantity and date. Rejected lines: as if accepted. */
  sapNetValue?: number; sapTax?: number; sapConfirmed?: number; sapConfDate?: string }
/** One PO of a check run or a simulation (messages are SAP / engine texts). */
export interface B2bRun { poNo: string; ok: boolean; salesOrder?: string; status?: string; remarks?: string; testRun?: boolean; lines?: (B2bResult & { poItem: string })[];
  messages?: string[]; simulated?: boolean; sapOk?: boolean; sapNetValue?: number; sapTax?: number }
export interface B2bNote { id: string; type: string; status: string; reason: string; by: string; at: string | null; decidedBy: string; decidedAt: string | null; material: string }
export interface B2bLine {
  poItem: string; article: string; ean: string; description: string; material: string; materialText: string; plant: string; qty: number; uom: string; mrp: number; netValue: number;
  status: string; remarks: string; salesItem: string; result: B2bResult | null; resolution: { type: string; by: string; at: string; to?: string; zdo5?: number; approvedBy?: string } | null;
  mrpRecord: { mrp: number } | null; orderItem: { material: string; rejection: string; qty: number; confirmed: number; inDelivery: boolean; zdo5: number } | null;
  notes: B2bNote[]; queueState: B2bQueueState | null;
}
export interface B2bRule { soldTo: string; soldToName?: string; hasRule?: boolean; channel: string; mrpCheck: boolean; priceMode: 'E' | 'Z' | 'T'; tolPerPc: number; poInclGst: boolean;
  validFrom: string; validTo: string; freshness: number | null; transitDays: number | null; changedBy?: string; changedOn?: string }
export interface B2bPo {
  poNo: string; source: string; docType: string; salesOrg: string; channel: string; division: string; soldTo: string; soldToName: string; shipTo: string; shipToName: string;
  poDate: string; validTo: string; documentName: string; status: '' | 'R' | 'S' | 'O' | 'E'; remarks: string; salesOrder: string; entryAt: string; processedAt: string | null; processedBy: string;
  rule: B2bRule & { source?: string }; cust: { freshness: number; transitDays: number } | null; lines: B2bLine[];
  /** header fields SAP needs that this PO lacks (an EDI file that failed mapping) */
  missing?: string[];
}
export interface B2bRun { at: string; by: string; pos: number; created: number; partial: number; errors: number }
export interface B2bList { pos: B2bPo[]; runs: B2bRun[]; counts: { waiting: number; price: number; stock: number; mapping: number; blocked: number; approvals: number };
  reasons: Record<string, { code: string; text: string }>; queues: Record<B2bQueue, string>; priceModes: Record<string, string>; schedule: string;
  /** period in days (0 = all POs), the periods offered, and the MT channels the filter always lists */
  days?: number; periods?: number[]; channels?: { code: string; name: string }[] }
export interface B2bSubstitute { material: string; text: string; crs: string; level: 'SAME_CRS' | 'ALT_CRS'; freshQty: number; enough: boolean; batch: string; mrp: number | null; remainingPct: number | null }

// ---------------------------------------------------------------- finished goods stock + material ledger
export type ExpiryBand = 'EXPIRED' | 'D30' | 'D60' | 'D90' | 'D180' | 'OK' | 'NONE';
export interface FgBatch { plant: string; plantName: string; storageLocation: string; storageLocationName: string; material: string; materialText: string; materialType: string; scheme: boolean;
  materialGroup: string; materialGroupText: string; division: string; brand: string; brandName: string; productLine: string; productLineName: string; zBrandCode: string; zBrand: string; salesBrand: string; subBrand: string; skuGroupCode: string; skuGroup: string; skuGroupCodeCrs: string; skuGroupCrs: string; schemeFlag: string; business: string; batch: string; batchRestricted: boolean; uom: string;
  unrestricted: number; quality: number; blocked: number; restricted: number; inTransfer: number; returnsBlocked: number; total: number; openDelivery: number; deliveryCount: number; availableInBatch: number;
  mfgDate: string | null; expiryDate: string | null; batchCreatedOn: string | null; ageDays: number | null; daysToExpiry: number | null; shelfLifePct: number | null; expiryBand: ExpiryBand;
  totalShelfLife: number | null; minShelfLife: number | null; belowMinShelfLife: boolean; cases: number | null; perCase: number | null; mrp: number | null; mrpType: string | null; unitPrice: number; value: number }
export interface FgMaterial { plant: string; plantName: string; material: string; materialText: string; materialType: string; scheme: boolean; brand: string; brandName: string; productLine: string; productLineName: string; zBrandCode: string; zBrand: string; salesBrand: string; subBrand: string; skuGroupCode: string; skuGroup: string; skuGroupCodeCrs: string; skuGroupCrs: string; schemeFlag: string; business: string;
  materialGroup: string; materialGroupText: string; uom: string; perCase: number | null; unrestricted: number; quality: number; blocked: number; restricted: number; inTransfer: number; returnsBlocked: number;
  total: number; value: number; openDelivery: number; openOrder: number; confirmedOrder: number; orderCount: number; freeToSell: number; batches: number; storageLocations: string[];
  nearestExpiry: string | null; expired: number; nearExpiry: number; cases: number | null; bands: ExpiryBand[]; notFree: boolean }
export interface FgBatchPage { asOf: string; total: number; page: number; pages: number; size: number; rows: FgBatch[] }
export interface FgStock { asOf: string; batchCount: number; materials: FgMaterial[];
  totals: { materials: number; batches: number; unrestricted: number; quality: number; blocked: number; total: number; value: number; expired: number; nearExpiry: number; openDelivery: number; confirmedOrder: number } }
export interface FgHolder { document: string; item: string; scheduleLine: string; kind: 'order' | 'delivery'; customer: string; customerName: string; storageLocation: string; batch: string; date: string | null; openQty: number; confirmedQty: number; uom: string }
export interface StockMoveLine { document: string; year: string; item: string; postingDate: string; entryDate: string | null; enteredBy: string; movementType: string; movementText: string; group: string; custom: boolean;
  storageLocation: string; batch: string; stockType: string; qty: number; receipt: number; issue: number; value: number; currency: string; reference: string; text: string;
  counterMaterial: string; counterPlant: string; counterStorageLocation: string; counterBatch: string; customer: string; vendor: string; purchaseOrder: string; salesOrder: string; delivery: string;
  reversedDoc: string; physInvDoc: string; costCenter: string; productionOrder: string; internal?: boolean; balance: number }
export interface StockLedgerSum { movementType: string; movementText: string; group: string; custom: boolean; qty: number; value: number; lines: number }
export interface StockLedger { plant: string; plantName: string; material: string; materialText: string; uom: string; storageLocation: string; batch: string; from: string; to: string;
  opening: number; receipts: number; issues: number; closing: number; stockToday: number; totals: { dr: number; cr: number; balanced: boolean };
  statement: StockMoveLine[]; lineCount: number; page: number; pages: number; size: number; summary: { dr: StockLedgerSum[]; cr: StockLedgerSum[] }; internalHidden: number; customTypes: string[];
  attrs: { materialType: string; zBrandCode: string; zBrand: string; salesBrand: string; subBrand: string; skuGroupCode: string; skuGroup: string; skuGroupCodeCrs: string; skuGroupCrs: string; schemeFlag: string; business: string } | null }
