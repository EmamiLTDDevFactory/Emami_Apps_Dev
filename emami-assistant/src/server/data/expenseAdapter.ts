// Real, read-only data access for the Expense assistant tools (apps/expense.ts). Separate on
// purpose from AqmsAdapter/PostgresAuditCapaAdapter: Expense's real data lives in SAP (ClaimHeaderSet,
// ExptypeSet, EligibilitySet, LoginSet), not Postgres, and every call here is scoped by a single
// already-resolved identity (loginId) the caller passes in - this file never resolves "who is this"
// itself (see identityForEmail below for that), only "what can this loginId see".
//
// Same SAP system/service and the same LoginId normalization the real Expense app's own backend
// already uses (embedded-apps/expense/server/src/middleware/hubAuth.js and routes/claims.js) -
// ported here, not reinvented, so this assistant can never disagree with the app about who a
// person is or which claims are theirs.

const SAP_BASE_URL =
  process.env.EXPENSE_SAP_BASE_URL ||
  "https://emdcindpwebapp1-bag2gfhjd9d4gkh6.centralindia-01.azurewebsites.net/api/NGQ/ZFI_EXPCLAIM_SRV";

async function sapGet(path: string, timeoutMs = 15_000): Promise<unknown> {
  const res = await fetch(`${SAP_BASE_URL}/${path}`, { signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`SAP ${res.status} on ${path.split("?")[0]}`);
  return res.json();
}

function unwrap(j: unknown): { results: Record<string, unknown>[] } | Record<string, unknown> {
  const d = (j as { d?: unknown })?.d;
  if (d && typeof d === "object") {
    const results = (d as { results?: unknown }).results;
    if (Array.isArray(results)) return { results: results as Record<string, unknown>[] };
    return d as Record<string, unknown>;
  }
  return (j as Record<string, unknown>) ?? {};
}

// ---------- Identity (mirrors hubAuth.js's requireHubAuth exactly) ----------

export type ExpenseIdentity = { loginId: string; name: string; isAdmin: boolean };

/** email -> SAP's own LoginSet, same call/normalization the real Expense app's backend makes.
 * undefined = no Expense access for this email (SAP's LoginSet errored or returned nothing usable) -
 * never guessed, never defaulted to "has access". */
export async function identityForEmail(email: string): Promise<ExpenseIdentity | undefined> {
  const res = await fetch(`${SAP_BASE_URL}/LoginSet`, {
    method: "POST",
    headers: { "Content-Type": "application/json", DataServiceVersion: "2.0" },
    body: JSON.stringify({ LoginId: "", Otp: "", Email: email }),
    signal: AbortSignal.timeout(15_000),
  });
  const raw = (await res.json().catch(() => ({}))) as { d?: Record<string, unknown> } & Record<string, unknown>;
  const sap = (raw.d ?? raw) as Record<string, unknown>;
  const sapErrorType = String(sap.Type ?? sap.type ?? "").toUpperCase();
  if (!res.ok || sapErrorType === "E") return undefined;

  const loginIdRaw = String(sap.LoginId ?? sap.EmployeeId ?? sap.PERNR ?? sap.Pernr ?? "").trim();
  if (!loginIdRaw) return undefined;
  const loginId = loginIdRaw.replace(/\D/g, "").padStart(8, "0");
  const isAdmin = sap.IsAdmin === true || sap.IsAdmin === "X" || sap.IsAdmin === "Y" || sap.IsAdmin === "1";
  return { loginId, name: String(sap.Name ?? ""), isAdmin };
}

// ---------- Claims ----------

export type ExpenseClaimLine = { expenseType: string; expenseDate: string; amount: number };
export type ExpenseClaimRow = {
  claimId: string;
  expenseType: string;
  status: string;
  amount: number;
  costCenter: string;
  createdOn: string;
  approvedOn: string;
  currentLevel: string;
  lines: ExpenseClaimLine[];
};

// Exact mapping from the real app's own mapRawStatusToClaimStatus (ClaimContext.tsx) - ported, not
// guessed. Anything not listed (including blank) falls through to "Submitted", same as there.
function statusLabel(raw: string): string {
  if (raw === "D") return "Draft";
  if (raw === "A") return "Approved";
  if (raw === "R") return "Rejected";
  if (raw === "P") return "Pending Release";
  if (raw === "H") return "Pending at finance";
  if (raw === "s" || raw === "S") return "Paid";
  return "Submitted";
}

function parseSapDate(v: unknown): string {
  const s = String(v ?? "");
  if (!s) return "";
  if (s.includes("Date(")) {
    const ts = parseInt(s.replace(/\D/g, ""), 10);
    return Number.isNaN(ts) ? "" : new Date(ts).toISOString().slice(0, 10);
  }
  return s.slice(0, 10);
}

function mapClaim(sap: Record<string, unknown>): ExpenseClaimRow {
  const navResults = unwrap({ d: sap.CLAIMNAV }) as { results?: Record<string, unknown>[] };
  const lines = (navResults.results ?? []).map((item) => ({
    expenseType: String(item.ZglName ?? item.ExpenseType ?? ""),
    expenseDate: parseSapDate(item.ExpenseDate),
    amount: Number(item.BillAmt ?? item.Amount ?? 0) || 0,
  }));
  // Header ZglName first, CLAIMNAV's first line only as a fallback - same precedence as the real
  // app's mapSapClaimToExpenseClaim. Verified live (claim 0000000136): CLAIMNAV can be genuinely
  // empty while the header still carries the real expense type name directly.
  const expenseType = String(sap.ZglName ?? sap.ExpenseType ?? "") || lines[0]?.expenseType || "";
  return {
    claimId: String(sap.ClaimId ?? ""),
    expenseType,
    status: statusLabel(String(sap.Status ?? "")),
    amount: Number(sap.TotalAmount ?? 0) || 0,
    costCenter: String(sap.CostCenter ?? ""),
    createdOn: parseSapDate(sap.CreatedOn ?? sap.ClaimDate),
    approvedOn: parseSapDate(sap.ApprovedOn),
    currentLevel: String(sap.CurrLevel ?? ""),
    lines,
  };
}

/** Every claim belonging to this loginId - same filter/expand the app's own /api/expense/claims
 * route uses, so this assistant's answers can never diverge from what My Claims shows.
 *
 * SAP's own `LoginId eq` filter is NOT a pure "my own claims" filter - the real app's own
 * ClaimContext.tsx (around its fetchClaims docs) found live that it returns every claim this
 * person is associated with in ANY capacity, including other employees' claims that are merely
 * routed through them somewhere in the approval chain. Confirmed again here: claim 0000000136
 * came back under soumitra@emamigroup.com's LoginId-filtered claims with EmpId "90000055", not
 * their own "90000367". The real app's UI has its own extra logic to tell those apart; this
 * assistant has none of that yet (v1 is employee-only, no approver role), so it hard-filters to
 * EmpId === loginId here instead - this can only ever remove rows, never add exposure, so it's
 * safe even if the real app's own extra logic differs from this in some other case. */
export async function listClaims(loginId: string): Promise<ExpenseClaimRow[]> {
  const filter = encodeURIComponent(`LoginId eq '${loginId}'`);
  const j = await sapGet(`ClaimHeaderSet?$filter=${filter}&$expand=CLAIMNAV&$format=json`);
  const { results = [] } = unwrap(j) as { results?: Record<string, unknown>[] };
  return results.filter((r) => String(r.EmpId ?? "") === loginId).map(mapClaim);
}

export async function getClaim(loginId: string, claimId: string): Promise<ExpenseClaimRow | undefined> {
  const claims = await listClaims(loginId);
  return claims.find((c) => c.claimId.toLowerCase() === claimId.trim().toLowerCase());
}

// ---------- Expense types (ExptypeSet) ----------

export type ExpenseType = { id: string; name: string; isMobile: boolean };

export async function listExpenseTypes(loginId: string): Promise<ExpenseType[]> {
  const filter = encodeURIComponent(`LoginId eq '${loginId}'`);
  const j = await sapGet(`ExptypeSet?$format=json&$filter=${filter}`);
  const { results = [] } = unwrap(j) as { results?: Record<string, unknown>[] };
  return results.map((item) => ({
    id: String(item.Saknr ?? item.ExpenseType ?? ""),
    name: String(item.ZglName ?? item.Description ?? item.Exptype ?? "Unknown Type"),
    isMobile: item.IsMobile === true || item.IsMobile === "X",
  }));
}

/** Months (YYYY-MM) this empId has already claimed for one expense type - live from
 * ClaimHeaderSet, same "skip rejected" rule as the app's own fetchClaimedMonthsForExpenseType
 * (ClaimContext.tsx). Empty on any SAP read failure, never thrown - this mirrors the app's own
 * fail-soft behaviour rather than inventing a different contract.
 *
 * Filters by `LoginId eq`, same as listClaims, then hard-checks EmpId client-side - NOT by
 * `EmpId eq` server-side, which the real app's own code flags as "not confirmed filterable on
 * ClaimHeaderSet yet". Same ownership check as listClaims's own fix, for the same reason: this
 * can only remove rows, never add exposure, regardless of which filter SAP actually honours.
 *
 * Takes the expense type's NAME, not its id: CLAIMNAV is empty on every real claim seen so far
 * (same as mapClaim's own header fallback), and the header has no expense-type-id field at all,
 * only ZglName (text) - so matching has to be by name here, with the header's own PeriodFrom (the
 * claim's billing month) as the "month" when there is no line item to read ExpenseDate from.
 * Verified live against real data: claim 0000000130 (mobile, status "S"/Paid) has an empty
 * CLAIMNAV but PeriodFrom 2026-05-01, which is exactly the month that claim was for. */
export async function claimedMonths(empId: string, expenseTypeName: string): Promise<string[]> {
  try {
    const filter = encodeURIComponent(`LoginId eq '${empId}'`);
    const j = await sapGet(`ClaimHeaderSet?$filter=${filter}&$expand=CLAIMNAV&$format=json`);
    const { results: raw = [] } = unwrap(j) as { results?: Record<string, unknown>[] };
    const results = raw.filter((r) => String(r.EmpId ?? "") === empId);
    const months = new Set<string>();
    const needle = expenseTypeName.trim().toLowerCase();
    for (const sap of results) {
      if (sap.Status === "R") continue;
      const nav = unwrap({ d: sap.CLAIMNAV }) as { results?: Record<string, unknown>[] };
      const lines = nav.results ?? [];
      if (lines.length > 0) {
        for (const item of lines) {
          const lineType = String(item.ZglName ?? item.ExpenseType ?? "").trim().toLowerCase();
          if (lineType !== needle) continue;
          const d = parseSapDate(item.ExpenseDate);
          if (d) months.add(d.slice(0, 7));
        }
      } else {
        const headerType = String(sap.ZglName ?? "").trim().toLowerCase();
        if (headerType !== needle) continue;
        const d = parseSapDate(sap.PeriodFrom);
        if (d) months.add(d.slice(0, 7));
      }
    }
    return Array.from(months).sort();
  } catch {
    return [];
  }
}

// ---------- Eligibility (Non-CTC Mobile Exp monthly cap) ----------

export type Eligibility = { eligibleAmount: number | null; grade?: string; category?: string };

export async function eligibilityForMonth(empId: string, monthKey: string): Promise<Eligibility | null> {
  try {
    const yyyymm = monthKey.replace("-", "");
    const j = await sapGet(`EligibilitySet(EmpId='${empId}',Month='${yyyymm}')?$format=json`);
    const data = unwrap(j) as Record<string, unknown>;
    if (!data || Object.keys(data).length === 0) return null;
    const noCap = data.NoCap === true || data.NoCap === "X";
    const capFound = data.CapFound === true || data.CapFound === "X";
    const eligibleAmount = noCap || !capFound ? null : Number(data.EligibleAmount ?? 0) || null;
    return { eligibleAmount, grade: data.Grade ? String(data.Grade) : undefined, category: data.Category ? String(data.Category) : undefined };
  } catch {
    return null;
  }
}
