/**
 * Draft of a new Mediclaim request, kept in this browser only (localStorage) per signed-in email. Nothing is sent to SAP until
 * Submit, so a draft never counts as a policy; it is removed on a successful submit or on Discard.
 */
import { email } from './mediclaim';

export interface DraftRow { name: string; dob: string; relation: string }
export interface Draft {
  savedAt: string;
  empId: string;
  ns: Record<string, string>;
  personalEmail: string;
  contact: string;
  sumInsured: number;
  topUpYes: boolean;
  topUpAmount: number;
  rows: DraftRow[];
}

const key = () => `mediclaim-draft:${email()}`;

export function loadDraft(): Draft | null {
  try {
    const raw = window.localStorage.getItem(key());
    const d = raw ? (JSON.parse(raw) as Draft) : null;
    return d && typeof d.empId === 'string' && Array.isArray(d.rows) ? d : null;
  } catch {
    return null;
  }
}

export function saveDraft(d: Omit<Draft, 'savedAt'>): void {
  window.localStorage.setItem(key(), JSON.stringify({ ...d, savedAt: new Date().toISOString() }));
}

export function clearDraft(): void {
  try {
    window.localStorage.removeItem(key());
  } catch {
    /* storage unavailable */
  }
}
