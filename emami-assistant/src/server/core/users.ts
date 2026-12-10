// DEMO AUTH — ported as-is from the prototype, not yet replaced with real Emami Apps login.
// Do not expose this service to real users until real identity is wired in (see docs/HANDOVER.md
// section 6 in the original prototype, github.com/Ayxux/emami-assistant).

// Demo users and their fixed demo tokens (CLAUDE.md §7.2). DEMO ONLY: Stage B uses the real portal session.

import type { User } from "./types";

export const DEMO_USERS: readonly User[] = [
  {
    id: "depot_kol",
    token: "demo-depot-kol",
    displayName: "Test Depot User (Kolkata)",
    scopeLabel: "Depot user, Kolkata Depot",
    apps: [
      { app: "audit_capa", role: "depot", scope: { kind: "depot", depotId: "kol" } },
      { app: "timesheet", role: "user" },
    ],
  },
  {
    id: "depot_ghy",
    token: "demo-depot-ghy",
    displayName: "Test Depot User (Guwahati)",
    scopeLabel: "Depot user, Guwahati Depot",
    apps: [
      { app: "audit_capa", role: "depot", scope: { kind: "depot", depotId: "ghy" } },
      { app: "timesheet", role: "user" },
    ],
  },
  {
    id: "auditor_01",
    token: "demo-auditor-01",
    displayName: "Test Auditor 01",
    scopeLabel: "Auditor, audits assigned to Auditor 01",
    apps: [
      { app: "audit_capa", role: "auditor", scope: { kind: "auditor", auditorId: "auditor_01" } },
      { app: "timesheet", role: "user" },
    ],
  },
  {
    id: "admin_cqa",
    token: "demo-admin-cqa",
    displayName: "Test CQA Admin",
    scopeLabel: "CQA Admin, all depots",
    apps: [
      { app: "audit_capa", role: "admin", scope: { kind: "all" } },
      { app: "timesheet", role: "user" },
    ],
  },
  {
    id: "user_none",
    token: "demo-user-none",
    displayName: "Test User (no AQMS access)",
    scopeLabel: "No Audit & CAPA access",
    apps: [{ app: "timesheet", role: "user" }],
  },
];

// Real users resolved via pgUsers.ts (CLI today - no real portal session wired in yet), kept
// in-memory alongside the demo list rather than replacing it, so nothing that already works
// against DEMO_USERS changes. Looked up after the demo list, same user.id/user.token shape either
// way, so requireUser()/userByToken() below don't need to know which source a user came from.
const REAL_USERS = new Map<string, User>();

export function registerRealUser(user: User): void {
  REAL_USERS.set(user.id, user);
}

export function userByToken(token: string): User | undefined {
  return DEMO_USERS.find((u) => u.token === token) ?? [...REAL_USERS.values()].find((u) => u.token === token);
}

export function userById(id: string): User | undefined {
  return DEMO_USERS.find((u) => u.id === id) ?? REAL_USERS.get(id);
}

/** The demo user for an `Authorization: Bearer <token>` header, or undefined. (Stage B: the real portal session.) */
export function userFromAuthHeader(header: string | null | undefined): User | undefined {
  const m = /^Bearer\s+(\S+)\s*$/i.exec(header ?? "");
  return m?.[1] ? userByToken(m[1]) : undefined;
}
