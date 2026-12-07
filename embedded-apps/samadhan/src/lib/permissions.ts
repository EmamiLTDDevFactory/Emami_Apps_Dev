import type { Role } from './types';

/*
   v7 permissions on the client. The server decides (backend/samadhan/middleware/permission.js); /me sends the
   person's effective keys and the frontend only hides what they cannot use. If the backend is older than v7 Phase 2
   (the frontend is published by Amplify before the backend is deployed by hand), /me has no keys: then the pre-v7
   role rules below apply, which match the seeded system profiles exactly.
*/

export type Visibility = 'all' | 'groups' | 'own';
/** v7 Phase 3: workspaces (keys) / applications (codes) may narrow the scope too; 'all' = no limit. */
export interface Scope { visibility: Visibility; workspaces?: 'all' | string[]; applications?: 'all' | string[] }

// Keys a pre-v7 Agent did not have (Supervisor and Admin did), and keys only an Admin had.
const SUPERVISOR_UP = new Set([
  'screen.analytics', 'screen.reports', 'ticket.export', 'ticket.moveWorkspace', 'ticket.declareMajor',
  'ticket.viewConfidential', 'ticket.setConfidential', 'ticket.pir.edit', 'attachment.delete', 'article.edit', 'article.publish',
  'views.share', 'report.variants.share', 'insights.refresh', 'company.create',
  'screen.registers', 'screen.portal', 'portal.manage',
]);
const ADMIN_ONLY = new Set(['ticket.purge', 'canned.shared.manage', 'contact.anonymize', 'approval.decide', 'approval.override', 'change.freezeOverride']);

export function legacyCan(role: Role, key: string): boolean {
  if (role === 'Admin') return true;
  if (key.startsWith('admin.') || ADMIN_ONLY.has(key)) return false;
  if (SUPERVISOR_UP.has(key)) return role === 'Supervisor';
  return true;
}

// 2026-12-06: menus that got their own key, and the key that decided them before. A backend from before that release
// sends none of the new keys: then each menu follows its old key (Amplify can publish the page before the backend).
const NEW_SCREEN_KEYS: Record<string, string> = {
  'screen.itsm': 'screen.dashboard', 'screen.programme': 'screen.dashboard', 'screen.cmdb': 'screen.tickets', 'screen.registers': 'screen.reports',
};

export function makeCan(role: Role, permissions?: string[] | null): (key: string) => boolean {
  if (!Array.isArray(permissions)) return (key) => legacyCan(role, key);
  const set = new Set(permissions);
  const oldServer = role !== 'Admin' && !permissions.some((k) => k in NEW_SCREEN_KEYS || k === 'screen.portal');
  return (key) => set.has(key) || (oldServer && key in NEW_SCREEN_KEYS && set.has(NEW_SCREEN_KEYS[key]));
}

/** The permission each screen needs (the screen guard and the menu use it). */
export const SCREEN_KEY = {
  dashboard: 'screen.dashboard', helpdesk: 'screen.helpdesk', tickets: 'screen.tickets', ticket: 'ticket.view', board: 'screen.board',
  new: 'screen.newTicket', contacts: 'screen.contacts', solutions: 'screen.solutions', analytics: 'screen.analytics',
  reports: 'screen.reports', admin: 'admin.general',
  // v7 Phase 6
  approvals: 'screen.approvals', calendar: 'screen.changeCalendar', registers: 'screen.registers',
  // v7 Phase 8
  programme: 'screen.programme',
  // ITSM overview and configuration management (CMDB, 7.12); 2026-12-06 each menu has its own key
  itsm: 'screen.itsm', cmdb: 'screen.cmdb',
  // 2026-12-06: public portal screen and Access control (who sees which menu / feature)
  portal: 'screen.portal', access: 'admin.authorization',
} as const;
