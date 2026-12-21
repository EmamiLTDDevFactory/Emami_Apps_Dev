export type UserRole = 'employee' | 'manager' | 'finance' | 'B';

export type ClaimStatus = 'Draft' | 'Submitted' | 'Approved' | 'Rejected' | 'Pending Release' | 'Pending at finance' | 'Paid';

export interface Attachment {
  id: string;
  name: string;
  uri: string;
  size?: number;
  type?: string;
}

export interface WorkflowEvent {
  step: string;
  actor: string;
  timestamp: string;
  outcome: string;
  remarks?: string;
}

// Non-CTC: Mobile Exp - one month's claim line, submitted as its own CLAIMNAV row with its own
// amount (unlike every other expense type, where only row 0 carries a non-zero Amount).
export interface MobileMonthItem {
  expenseDate: string; // YYYY-MM-DD, first day of the card's month - backend derives the month from this
  amount: number;
  receiptNo?: string; // OCR-read invoice/bill number
  attachment: Attachment;
}

export interface ExpenseClaim {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  claimDate: string;
  createdOn?: string;
  createdTime?: string;
  expenseDate?: string;
  // Non-CTC: Mobile Exp claims can cover several months in one claim (one CLAIMNAV line per
  // month) - expenseDate above only ever holds the first line's month. This holds every line's
  // month (YYYY-MM), so "already claimed" checks (e.g. the Create Claim month dropdown) don't miss
  // the 2nd/3rd month of a multi-month claim. Undefined for non-mobile / single-month claims.
  claimedMonthKeys?: string[];
  expenseType: string;
  itemNo?: string;
  amount: number;
  costCenter: string;
  justification: string;
  attachments: Attachment[];
  managerApprovedAttachments?: Attachment[];
  lifnr?: string;
  // Vendor name — best-effort, read from the same ClaimHeaderSet response as lifnr/stcd3; blank if
  // SAP doesn't return it for a given claim, same "blank if not there" rule as Special G/L.
  name1?: string;
  // The claim's employee's own vendor master record (SAP EmpLifnr/EmpName1) - a different thing
  // from lifnr/name1 above (the external GST supplier chosen on the claim form). Used only by the
  // Excel export's Vendor code/Vendor Name columns, never shown elsewhere in the app.
  empLifnr?: string;
  empName1?: string;
  stcd3?: string;
  bezei?: string;
  expenseAmt?: number;
  taxAmaount?: number;
  // Invoice/receipt number of the claim's first CLAIMNAV line - already written to SAP at
  // submit time, now also read back so a new claim's extracted invoice number can be checked
  // against the employee's own existing claims before allowing submission.
  receiptNo?: string;
  status: ClaimStatus;
  workflowHistory: WorkflowEvent[];
  currentApprover?: string;
  rawStatus?: string;
  // FI document number/fiscal year, returned once a claim is actually posted (rawStatus 'S').
  belnr?: string;
  gjahr?: string;
  // EDSK9B0F6Y (2026-12-21 handoff): proxy claim fields. On SEND (create), only benefPernr is set
  // (by the creator, picking who the claim is for). On READ, SAP has swapped the owner: employeeId
  // etc. above are already the BENEFICIARY's (not the creator's) for a proxy claim - proxyPernr /
  // proxyName identify who actually raised it. isProxyClaim is derived once in
  // mapSapClaimToExpenseClaim, never computed from employeeId == me (that means nothing for a
  // proxy claim - see the handoff's "whose data is EmpId" section).
  benefPernr?: string;
  benefName?: string;
  proxyPernr?: string;
  proxyName?: string;
  isProxyClaim?: boolean;
}

export interface SAPError {
  id: string;
  claimId: string;
  errorType: string;
  errorMessage: string;
  rootCause: string;
  status: 'Failed' | 'Resolved';
  resolutionHistory: {
    timestamp: string;
    resolvedBy: string;
    notes: string;
  }[];
}

export interface ClaimKPIs {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  paid: number;
  last3MonthsTotal: number;
}

export interface EmployeeProfile {
  employeeId: string;
  employeeName: string;
  name?: string;
  department: string;
  designation: string;
  role: UserRole;
  // Additive admin capability (SAP variable ZEXP_ADMIN), independent of role - see
  // lib/adminAccess.ts for how this is resolved.
  isAdmin?: boolean;
  // Independent capability flags from SAP's LoginSet (IsManager/IsFinance, live 2026-11-25) -
  // tabs/lists/actions gate on these directly now, not on `role`, so one person can hold any
  // combination (e.g. manager AND finance). `role` is kept only as a display/profile label.
  isManager?: boolean;
  isFinance?: boolean;
  // EDSK9B0F6Y (2026-12-21 handoff): true = this person has at least one active beneficiary in
  // SAP's ZEXP_PROXY_MAP, so the "Claiming on behalf of" dropdown shows on Create Claim.
  isProxy?: boolean;
}

export interface TaxCode {
  Mwskz: string;
  Text1?: string;
  [key: string]: any;
}

export interface AreaCode {
  Bland: string;
  Bezei?: string;
  [key: string]: any;
}

// One row = one approver in one amount slab of one cost centre's DOA (Delegation of Authority)
// chain. Composite key: DoaCtype + Kostl + Expgrp + AmtFrom + Seqno.
export interface DoaChainRow {
  DoaCtype: string; // 'ADM' = Other Administrative Expenses, 'MBN' = Mobile non-sales (MBS no longer used)
  Kostl: string; // cost centre, upper-case, e.g. 'CORP16'
  Expgrp: string; // expense group - no longer used in the DOA matrix; always sent blank
  AmtFrom: number; // slab start
  Seqno: string; // order within a slab for parallel approvers: '01', '02', ...
  AmtTo: number; // slab end; empty/0 = no cap
  DeptTxt: string; // department name, for display
  ApprEmail: string; // approver email - backend resolves PERNR + name from this
  ApprPernr?: string; // backend-filled, read-only in practice
  ApprName?: string; // backend-filled, read-only in practice
  ApprRule: 'O' | 'A'; // O = any one approver closes the level, A = all must approve
  Active: boolean;
  ValidFrom: string;
  ValidTo: string;
  // HoD flag - allowed on any DOA row for the cost centre, any DoaCtype (no longer tied to a
  // separate MBN-only row). When set, this approver is offered as a choosable HoD for non-sales
  // mobile claims above the employee's eligibility cap.
  Hod?: boolean;
  Aenam?: string; // logged-in admin's PERNR - UI must send this on every POST/PUT
  // Audit fields - all backend-filled, read-only. Do not send Ernam/Erdat/Erzet/Aedat/Aezet.
  Ernam?: string;
  Erdat?: string;
  Erzet?: string;
  Aedat?: string;
  Aezet?: string;
}

// Mobile Expense cap maintenance (MobCapSet, live on dev 2026-11-24) - replaces the earlier
// MobBusSet idea; the sales channel now comes from the employee's cost centre, not an HR mapping.
export interface MobCapRow {
  Mcat: string; // category: 'NS' (non-sales) | 'SC' | 'SH' | 'SM' | 'SE' | 'SG' (sales channels)
  // Cost centre is no longer entered here (2026-11-26: the category now comes from the Cost
  // Centre Area table, CcAreaSet, keyed by cost centre) - always sent blank; the backend refuses
  // a non-blank value. Kept as a field only because the SAP entity still has it.
  Kostl: string;
  Trfgr: string; // grade: E1, E2 (executive), M1..M5 (managerial)
  Trfst: string; // level: 'A', 'B', or blank = any level
  MaxAmt: number; // cap amount; ignored/cleared when NoCap is set
  NoCap: boolean; // "on actuals" - no cap enforced, claim always goes on the actual amount
  Active: boolean;
  ValidFrom: string;
  ValidTo: string;
  Remark: string;
  Aenam?: string; // logged-in admin's PERNR - UI must send this on every POST/PUT
  // Audit fields - all backend-filled, read-only. Do not send Ernam/Erdat/Erzet/Aedat/Aezet.
  Ernam?: string;
  Erdat?: string;
  Erzet?: string;
  Aedat?: string;
  Aezet?: string;
}

// Cost Centre Area Maintenance (CcAreaSet, live on dev 2026-11-26) - maps each cost centre to its
// sales channel area, which Mobile Expense Cap Maintenance now reads instead of a per-row cost
// centre (see MobCapRow.Kostl's comment).
export interface CcAreaRow {
  Kostl: string; // cost centre - the entity's only key
  Area: 'NS' | 'CCD' | 'HCD';
  Active: boolean;
  ValidFrom: string;
  ValidTo: string;
  Aenam?: string; // logged-in admin's PERNR - UI must send this on every POST/PUT
  // Audit fields - all backend-filled, read-only. Do not send Ernam/Erdat/Erzet/Aedat/Aezet.
  Ernam?: string;
  Erdat?: string;
  Erzet?: string;
  Aedat?: string;
  Aezet?: string;
}

// Internal Order Maintenance (OrderSet, TR EDSK9B0EYU) - maps an expense head (Setname) + cost
// centre (Kostl) to an internal order (Aufnr). At FI posting, an active row for the claim's
// expense head and cost centre puts that order on the expense line; otherwise the old rule runs.
// Composite key (Setname, Kostl) - both locked once created, same as DoaChainSet's keys. No
// ValidFrom/ValidTo on this entity (unlike CcAreaSet) - just Active.
export interface OrderRow {
  Setname: string; // expense head / SAP set name, e.g. EMA_RD - part of the key
  Kostl: string; // cost centre, e.g. CPD158001 - part of the key
  Aufnr: string; // internal order, e.g. 200088240 (no leading zeros required)
  Active: boolean;
  Aenam?: string; // logged-in admin's PERNR - UI must send this on every POST/PUT
  // Audit fields - all backend-filled, read-only. Do not send Ernam/Erdat/Erzet/Aedat/Aezet.
  Ernam?: string;
  Erdat?: string;
  Erzet?: string;
  Aedat?: string;
  Aezet?: string;
}

// Proxy claim mapping maintenance (ProxyMapSet, TR EDSK9B0F78, live on dev 2026-12-21) - who may
// raise a claim for whom (ZEXP_PROXY_MAP). One proxy has many rows, one per beneficiary. Composite
// key (ProxyPernr, BenefPernr), both locked once created - same pattern as OrderRow's key. No
// delete - deactivate via Active=false (PUT), same as every other SM30-style grid here.
export interface ProxyMapRow {
  ProxyPernr: string; // employee who may raise claims for others - part of the key
  BenefPernr: string; // employee the claims can be raised for - part of the key
  ProxyName?: string; // backend-filled from HR, read-only
  BenefName?: string; // backend-filled from HR, read-only
  Active: boolean;
  Aenam?: string; // logged-in admin's PERNR - must be sent on every GET/POST/PUT
  // Audit fields - all backend-filled, read-only. Do not send Ernam/Erdat/Erzet/Aedat/Aezet.
  Ernam?: string;
  Erdat?: string;
  Erzet?: string;
  Aedat?: string;
  Aezet?: string;
}

// Admin configuration maintenance (ConfigVarSet/ConfigLogSet, live on dev 2026-11-24) - replaces
// the former STVARV variables. Each variable is a list of lines (Numb = line number, backend-
// assigned on create); High is only meaningful for ZEXP_FINANCE ('POST' | 'PARK').
export type ConfigVarName =
  | 'ZEXP_ADMIN'
  | 'ZEXP_FINANCE'
  | 'ZEXP_EXPTYPE_SET'
  | 'ZEXP_MOBILE_SET'
  | 'ZEXP_NON_CTC_GO_LIVE'
  | 'ZFI_EXPENCE_CLAIM';

export interface ConfigVarRow {
  Name: string; // one of ConfigVarName
  Numb: string; // line number - backend-assigned; '0000' for the two single-line variables
  VarType?: string;
  Sign?: string;
  Opti?: string;
  Low: string; // PERNR / GL set name / date YYYYMMDD / absolute path, depending on Name
  High?: string; // 'POST' | 'PARK' - ZEXP_FINANCE only
  LowText?: string; // backend-resolved display text (employee name / set text)
  Aenam?: string; // logged-in admin's PERNR - must be sent on every POST/PUT
  Remove?: boolean; // PUT-only - true removes the line; there is no DELETE
}

export interface ConfigLogRow {
  LogDate: string;
  LogTime: string;
  Seqno: string;
  Varname: string;
  Numb: string;
  Action: string; // ADD | CHANGE | REMOVE
  OldLow?: string;
  OldHigh?: string;
  NewLow?: string;
  NewHigh?: string;
  ChangedBy?: string;
  ChangedName?: string;
  Remark?: string;
  Aenam?: string;
}
