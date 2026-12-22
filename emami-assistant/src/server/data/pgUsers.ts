// Real, read-only user/role lookup for Audit & CAPA, against the same audit_capa.users table the
// Postgres adapter already reads (same PGHOST/PGPORT/PGDATABASE/PGUSER/PGPASSWORD env vars).
//
// Verified directly against real data (2026-12-10) - the real `role` column holds "CQA" / "Depot" /
// "View", not the prototype's "admin"/"auditor"/"depot" vocabulary. Mapping to AqmsRole/AqmsScope,
// confirmed with the user:
//   role = "Depot"                        -> depot scope, their own `depot` column
//   role = "CQA" and is_auditor = true     -> auditor scope, by `name` (audits.auditor stores the
//                                             person's NAME, not an id - same convention already
//                                             used by the adapter's listAuditors())
//   role = "CQA", not an auditor           -> admin scope, all depots (a central CQA team member
//                                             who doesn't personally audit, e.g. Sayontan Das)
//   role = "View"                          -> admin scope, all depots (read-only oversight; every
//                                             tool here is read-only anyway, so no extra risk)
//   anything else / inactive / not found   -> no audit_capa access at all (fail closed, never open)
//
// Expense access (added alongside, not replacing any of the above): resolved from SAP's own
// LoginSet by email, same call the real Expense app's backend makes (hubAuth.js) - see
// expenseAdapter.ts's identityForEmail. A person can have audit_capa access, expense access,
// both, or neither; realUserByEmail below merges whichever apply into one User.apps array. The
// audit_capa-only code above (appAccessFor/scopeLabelFor/userFromRow) is untouched by this.

import { Pool } from "pg";
import type { AppAccess, User } from "../core/types";
import { identityForEmail } from "./expenseAdapter";

function defaultPool(): Pool {
  return new Pool({
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT),
    database: process.env.PGDATABASE,
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
  });
}

type UserRow = {
  id: number;
  email: string;
  name: string;
  role: string | null;
  depot: string | null;
  is_auditor: boolean | null;
  is_active: boolean;
};

function appAccessFor(row: UserRow): AppAccess | null {
  if (row.role === "Depot") {
    if (!row.depot) return null; // can't scope a depot user with no depot on their own row
    return { app: "audit_capa", role: "depot", scope: { kind: "depot", depotId: row.depot } };
  }
  if (row.role === "CQA") {
    return row.is_auditor === true
      ? { app: "audit_capa", role: "auditor", scope: { kind: "auditor", auditorId: row.name } }
      : { app: "audit_capa", role: "admin", scope: { kind: "all" } };
  }
  if (row.role === "View") return { app: "audit_capa", role: "admin", scope: { kind: "all" } };
  return null; // unrecognised role - no access, not a guess
}

function scopeLabelFor(access: AppAccess | null): string {
  if (!access || access.app !== "audit_capa") return "No Audit & CAPA access";
  if (access.scope.kind === "depot") return `Depot user, ${access.scope.depotId}`;
  if (access.scope.kind === "auditor") return `Auditor, audits assigned to ${access.scope.auditorId}`;
  return access.role === "admin" ? "Admin, all depots" : "All depots";
}

function userFromRow(row: UserRow): User {
  const access = appAccessFor(row);
  return {
    id: String(row.id),
    // Not a real bearer credential - this path is looked up by email directly (CLI/dev testing
    // today), not through the token-based Authorization header core/users.ts still uses.
    token: `pg:${row.email}`,
    displayName: row.name,
    scopeLabel: scopeLabelFor(access),
    apps: access ? [access] : [],
  };
}

/** Expense access for this email, or null - never throws (a SAP/network failure here must not
 * also take down someone's audit_capa-only access, so it fails closed on just this one app). */
async function expenseAccessFor(email: string): Promise<Extract<AppAccess, { app: "expense" }> | null> {
  try {
    const identity = await identityForEmail(email);
    return identity ? { app: "expense", role: "user", loginId: identity.loginId, isAdmin: identity.isAdmin } : null;
  } catch {
    return null;
  }
}

/** Real user by email, merging whichever of audit_capa / expense access apply. undefined = neither
 * app grants this email any access (not found, inactive, unrecognised role, and no SAP LoginSet
 * match either). */
export async function realUserByEmail(email: string, pool?: Pool): Promise<User | undefined> {
  const p = pool ?? defaultPool();
  // Each app's lookup fails closed on its OWN app only - a Postgres outage must not also take
  // down expense access (which needs no Postgres at all), and a SAP outage must not take down
  // audit_capa access either. Previously these were a single Promise.all, so either one failing
  // threw for both; caught live during the Expense rollout (Postgres unreachable -> the whole
  // function rejected even though SAP's own identity check would have succeeded on its own).
  const [pgResult, expense] = await Promise.all([
    p
      .query<UserRow>(
        `SELECT id, email, name, role, depot, is_auditor, is_active
         FROM audit_capa.users WHERE email = $1`,
        [email],
      )
      .catch((e: Error) => {
        console.error("[pgUsers] audit_capa lookup failed (Postgres unreachable?):", e.message);
        return { rows: [] as UserRow[] };
      }),
    expenseAccessFor(email),
  ]);
  const row = pgResult.rows[0];
  const aqmsRow = row && row.is_active ? row : undefined;
  const aqms = aqmsRow ? appAccessFor(aqmsRow) : null;

  if (!aqms && !expense) return undefined;

  const apps: AppAccess[] = [aqms, expense].filter((a): a is AppAccess => a !== null);
  if (aqmsRow) {
    // Audit & CAPA already has a real name/id from its own users table - reuse userFromRow's
    // shape exactly, just with expense appended if it's also there.
    const base = userFromRow(aqmsRow);
    return { ...base, apps };
  }
  // Expense-only: no audit_capa row at all, so there's no Postgres id/name to borrow - the email
  // itself is a stable enough id for this in-memory lookup (same pattern pgUsers already uses:
  // userFromRow's own `token` is also just a derived string, never a real bearer credential).
  return {
    id: `expense:${email}`,
    token: `pg:${email}`,
    displayName: email,
    scopeLabel: "Expense user",
    apps,
  };
}
