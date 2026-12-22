// Non-CTC Expense tools. All read-only, all scoped to the signed-in person's own SAP loginId -
// there is no "admin" or "approver" role here yet (v1 is deliberately employee-only; the real app's
// approver/finance role determination wasn't found during this port, so those tools are left for a
// later pass rather than guessed at). Every SAP call goes through data/expenseAdapter.ts, which
// mirrors the real Expense app's own backend (hubAuth.js/claims.js) exactly - this file never talks
// to SAP directly, so there is one single place that can ever disagree with the real app about
// identity or data.

import { z } from "zod";
import type { AppDef, FieldRole, ToolContext, ToolDef, ToolResult, User } from "../core/types";
import {
  claimedMonths,
  eligibilityForMonth,
  getClaim,
  listClaims,
  listExpenseTypes,
  type ExpenseClaimRow,
} from "../data/expenseAdapter";

const L = (en: string, hi: string, bn: string) => ({ en, hi, bn });
const label = (key: string, en: string, hi: string, bn: string) => ({ key, label: L(en, hi, bn) });

class ExpensePolicyError extends Error {}

/** Defence in depth, same reasoning as audit-capa's requireAqmsRole: registry.runTool already
 * checked tool visibility before the handler runs, but the handler re-checks here so a future
 * refactor of the registry can never silently let this through for a user with no expense access. */
function expenseAccess(user: User): Extract<User["apps"][number], { app: "expense" }> {
  const access = user.apps.find((a): a is Extract<User["apps"][number], { app: "expense" }> => a.app === "expense");
  if (!access) throw new ExpensePolicyError("tool_not_allowed");
  return access;
}

function base(tool: string, ctx: ToolContext): Pick<ToolResult, "app" | "tool" | "asOf" | "truncated"> {
  return { app: "expense", tool, asOf: ctx.now, truncated: false };
}

function claimRow(c: ExpenseClaimRow) {
  return {
    claim_id: c.claimId,
    expense_type: c.expenseType,
    status: c.status,
    amount: c.amount,
    cost_center: c.costCenter,
    created_on: c.createdOn,
    approved_on: c.approvedOn,
    current_level: c.currentLevel,
  };
}

const CLAIM_COLUMNS = [
  label("claim_id", "Claim ID", "क्लेम आईडी", "দাবি আইডি"),
  label("expense_type", "Expense Type", "व्यय प्रकार", "খরচের ধরন"),
  label("status", "Status", "स्थिति", "অবস্থা"),
  label("amount", "Amount", "राशि", "পরিমাণ"),
  label("cost_center", "Cost Centre", "कॉस्ट सेंटर", "কস্ট সেন্টার"),
  label("created_on", "Submitted On", "प्रस्तुत करने की तिथि", "জমা দেওয়ার তারিখ"),
  label("approved_on", "Approved On", "स्वीकृति तिथि", "অনুমোদনের তারিখ"),
  label("current_level", "Currently With", "वर्तमान में", "বর্তমানে যার কাছে"),
];
const CLAIM_FIELDS = CLAIM_COLUMNS.map((c) => c.key);

// ---------- claim_status ----------

const claimStatusInput = z.object({
  // Real claim IDs are plain zero-padded numbers (e.g. "0000000136"), never a "CL-YYYY-" style
  // prefix - a fictional example here caused the model to invent that prefix itself on a live test.
  claim_id: z.string().min(1).max(40).describe("The claim's ID exactly as given, e.g. 0000000136"),
});
const claimStatus: ToolDef<typeof claimStatusInput> = {
  name: "claim_status",
  app: "expense",
  description: "Look up one of the user's own claims by claim ID: status, amount, current approver.",
  input: claimStatusInput,
  roles: ["user"],
  fields: { user: CLAIM_FIELDS } as Partial<Record<FieldRole, readonly string[]>>,
  handler: async (args, ctx): Promise<ToolResult> => {
    const { loginId } = expenseAccess(ctx.user);
    const claim = await getClaim(loginId, args.claim_id);
    if (!claim) {
      return { ...base("claim_status", ctx), kind: "list", rows: [], total: 0, summary: { key: "record_not_found", params: {} }, note: "not_found_or_no_access" };
    }
    return {
      ...base("claim_status", ctx),
      kind: "table",
      columns: CLAIM_COLUMNS,
      rows: [claimRow(claim)],
      total: 1,
      openUrl: "/apps/expense",
      summary: { key: "claim.status", params: { claim_id: claim.claimId, status: claim.status } },
    };
  },
};

// ---------- list_my_claims ----------

const listMyClaimsInput = z.object({
  // Matched as a case-insensitive SUBSTRING of the real status text (see statusLabel() in
  // expenseAdapter.ts) - the exact real values are Draft, Submitted, Pending Release, Pending at
  // finance, Approved, Rejected, Paid. A fabricated example here ("Pending approval" - not a real
  // value) previously caused the model to pass that exact fabricated phrase, which matches none of
  // the real statuses and so always answered "Found 0 claims" even for a user who genuinely has
  // claims pending (confirmed live, 2026-12-18: "how many claims pending?" -> Filters: status
  // Pending approval. Found 0 claims - a false negative, not a true zero). For a general "pending"
  // question, a single word like "pending" is enough: it substring-matches both "Pending Release"
  // and "Pending at finance" at once.
  status: z.string().max(30).optional().describe("Status substring, e.g. pending, approved, rejected, paid, draft, submitted"),
});
const listMyClaims: ToolDef<typeof listMyClaimsInput> = {
  name: "list_my_claims",
  app: "expense",
  description: "List the user's own expense claims, optionally filtered by status.",
  input: listMyClaimsInput,
  roles: ["user"],
  fields: { user: CLAIM_FIELDS } as Partial<Record<FieldRole, readonly string[]>>,
  handler: async (args, ctx): Promise<ToolResult> => {
    const { loginId } = expenseAccess(ctx.user);
    const all = await listClaims(loginId);
    const wanted = args.status?.trim().toLowerCase();
    const rows = (wanted ? all.filter((c) => c.status.toLowerCase().includes(wanted)) : all).map(claimRow);
    return {
      ...base("list_my_claims", ctx),
      kind: "table",
      columns: CLAIM_COLUMNS,
      rows,
      total: rows.length,
      openUrl: "/apps/expense",
      summary: { key: "claims.list", params: { n: rows.length } },
    };
  },
};

// ---------- claimed_months ----------

const claimedMonthsInput = z.object({
  expense_type: z.string().min(1).max(60).describe("Expense type name, e.g. Mobile, Telephone, Internet"),
});
const claimedMonthsTool: ToolDef<typeof claimedMonthsInput> = {
  name: "claimed_months",
  app: "expense",
  description: "List the months already claimed for one mobile/telephone expense type.",
  input: claimedMonthsInput,
  roles: ["user"],
  fields: { user: ["month"] } as Partial<Record<FieldRole, readonly string[]>>,
  handler: async (args, ctx): Promise<ToolResult> => {
    const { loginId } = expenseAccess(ctx.user);
    const types = await listExpenseTypes(loginId);
    const needle = args.expense_type.trim().toLowerCase();
    const match = types.find((t) => t.name.toLowerCase().includes(needle));
    if (!match) {
      return { ...base("claimed_months", ctx), kind: "list", rows: [], total: 0, summary: { key: "record_not_found", params: {} }, note: "not_found_or_no_access" };
    }
    const months = await claimedMonths(loginId, match.name);
    return {
      ...base("claimed_months", ctx),
      kind: "table",
      columns: [label("month", "Month", "महीना", "মাস")],
      rows: months.map((m) => ({ month: m })),
      total: months.length,
      openUrl: "/apps/expense",
      summary: { key: "claimed_months.list", params: { expense_type: match.name, n: months.length } },
    };
  },
};

// ---------- eligibility_check ----------

const eligibilityInput = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/).describe("Month as YYYY-MM, e.g. 2026-12"),
});
const eligibilityCheck: ToolDef<typeof eligibilityInput> = {
  name: "eligibility_check",
  app: "expense",
  description: "The user's monthly mobile expense eligibility cap for one month, by their current grade.",
  input: eligibilityInput,
  roles: ["user"],
  fields: { user: ["month", "eligible_amount", "no_cap"] } as Partial<Record<FieldRole, readonly string[]>>,
  handler: async (args, ctx): Promise<ToolResult> => {
    const { loginId } = expenseAccess(ctx.user);
    const result = await eligibilityForMonth(loginId, args.month);
    if (!result) {
      return { ...base("eligibility_check", ctx), kind: "list", rows: [], total: 0, summary: { key: "record_not_found", params: {} }, note: "not_found_or_no_access" };
    }
    const row = { month: args.month, eligible_amount: result.eligibleAmount, no_cap: result.eligibleAmount === null };
    return {
      ...base("eligibility_check", ctx),
      kind: "table",
      columns: [label("month", "Month", "महीना", "মাস"), label("eligible_amount", "Eligible Amount", "पात्र राशि", "যোগ্য পরিমাণ"), label("no_cap", "No Cap", "कोई सीमा नहीं", "কোনো সীমা নেই")],
      rows: [row],
      total: 1,
      openUrl: "/apps/expense",
      summary: { key: "eligibility.check", params: { month: args.month, amount: result.eligibleAmount ?? "uncapped" } },
    };
  },
};

export const expenseApp: AppDef = {
  id: "expense",
  tools: [claimStatus, listMyClaims, claimedMonthsTool, eligibilityCheck],
};
