'use client';
import { createContext, useContext } from 'react';
import type { AdminMe, AssignmentRow, Bootstrap, Course, Learner, Module, Org, Spoc } from '@/lib/types';

export interface AdminData {
  me: AdminMe;
  boot: Bootstrap;
  rows: AssignmentRow[];
  today: string;
  reload: () => Promise<void>;
  go: (screen: string, arg?: string) => void;
  viewAs: (learner: Learner) => void;
  preview: (moduleId: string) => void;
  maps: {
    org: Map<string, Org>; spoc: Map<string, Spoc>; course: Map<string, Course>; module: Map<string, Module>; learner: Map<string, Learner>;
    orgName: (id: string | null | undefined) => string; ptypeOfOrg: (id: string | null | undefined) => string; spocName: (id: string | null | undefined) => string; deptOfSpoc: (id: string | null | undefined) => string;
  };
}

export const DataCtx = createContext<AdminData | null>(null);
export function useData(): AdminData {
  const d = useContext(DataCtx);
  if (!d) throw new Error('Admin data not loaded');
  return d;
}

export function buildMaps(boot: Bootstrap): AdminData['maps'] {
  const org = new Map(boot.master.org.map((o) => [o.id, o]));
  const spoc = new Map(boot.master.spoc.map((s) => [s.id, s]));
  const ptype = new Map(boot.master.ptype.map((t) => [t.id, t]));
  const dept = new Map(boot.master.dept.map((d) => [d.id, d]));
  return {
    org, spoc,
    course: new Map(boot.courses.map((c) => [c.id, c])),
    module: new Map(boot.modules.map((m) => [m.id, m])),
    learner: new Map(boot.learners.map((l) => [l.id, l])),
    orgName: (id) => (id ? org.get(id)?.name || '—' : '—'),
    ptypeOfOrg: (id) => (id ? ptype.get(org.get(id)?.ptypeId || '')?.name || '' : ''),
    spocName: (id) => (id ? spoc.get(id)?.name || '—' : '—'),
    deptOfSpoc: (id) => (id ? dept.get(spoc.get(id)?.deptId || '')?.name || '' : ''),
  };
}

/** Report row for exports: one per learner x course. */
export function exportRow(r: AssignmentRow, d: AdminData) {
  const c = d.maps.course.get(r.courseId);
  const sp = d.maps.spoc.get(r.spocId || '');
  return {
    'Email ID': r.email, 'Full Name': r.name, 'Organisation Name': d.maps.orgName(r.orgId), 'Type of Partner': d.maps.ptypeOfOrg(r.orgId), 'Mobile Number': r.phone || '',
    'Emami Contact Name': sp?.name || '', 'Emami Contact Department': d.maps.deptOfSpoc(r.spocId), 'Emami Contact Email': sp?.email || '', 'Emami Contact Phone': sp?.phone || '',
    Course: c?.title || '', Category: c?.category || '', Cycle: r.cycle || '', 'Assigned On': r.assignedAt ? r.assignedAt.slice(0, 10) : '', 'Due Date': r.due || '',
    Status: statusLabel(r), 'Modules Completed': `${r.done}/${r.total}`, 'Progress %': r.pct, 'Score %': r.score ?? '', 'Time Spent (min)': Math.round((r.totalSec || 0) / 60),
    Launches: r.launches, 'First Launch': r.firstLaunch ? r.firstLaunch.slice(0, 10) : '', 'Last Accessed': r.lastAccess ? r.lastAccess.slice(0, 10) : '',
    'Completed On': r.completedAt ? String(r.completedAt).slice(0, 10) : '', 'Certificate ID': r.certId || '', 'Reminders Sent': r.rem?.count || 0, 'Learner Status': r.learnerStatus,
  };
}
export function statusLabel(r: Pick<AssignmentRow, 'status' | 'overdue'>) {
  if (r.status === 'completed' || r.status === 'passed') return r.status === 'passed' ? 'Passed' : 'Completed';
  if (r.overdue) return 'Overdue';
  return r.status === 'in_progress' ? 'In progress' : r.status === 'failed' ? 'Failed' : 'Not started';
}
