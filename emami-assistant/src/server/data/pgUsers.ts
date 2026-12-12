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
// This only builds the Audit & CAPA entry in `apps` - a real user's other app access (timesheet
// etc.) isn't modelled here yet, same open gap as the rest of this prototype port.

import { Pool } from "pg";
import type { AppAccess, User } from "../core/types";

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

/** Real user by email, or undefined if not found, inactive, or their role grants no access at all. */
export async function realUserByEmail(email: string, pool?: Pool): Promise<User | undefined> {
  const p = pool ?? defaultPool();
  const { rows } = await p.query<UserRow>(
    `SELECT id, email, name, role, depot, is_auditor, is_active
     FROM audit_capa.users WHERE email = $1`,
    [email],
  );
  const row = rows[0];
  if (!row || !row.is_active) return undefined;
  return userFromRow(row);
}
