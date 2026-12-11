export type ModuleStatus = 'not_attempted' | 'incomplete' | 'completed' | 'passed' | 'failed';
export type CourseStatus = 'not_started' | 'in_progress' | 'completed' | 'passed' | 'failed';
export type LearnerStatus = 'active' | 'inactive' | 'pending' | 'rejected';

export interface AnnualCourse { courseId: string; due: string }
export interface Config {
  portalName: string; orgName: string; tagline: string; signInHelp: string; certNote: string; defaultDueDays: number;
  selfReg: 'off' | 'approval' | 'auto'; notifyOnAssign: boolean; videoDonePct: number;
  remOn: boolean; remBefore: number; remEvery: number; remMax: number; remCc: boolean; portalUrl: string; privacyNotice: string;
  annual: { on: boolean; name: string; courses: AnnualCourse[]; newJoinerDays: number };
}

export interface MasterItem { id: string; name: string; active: boolean }
export interface Dept extends MasterItem {}
export interface Spoc extends MasterItem { deptId: string; email?: string; phone?: string }
export interface PType extends MasterItem {}
export interface Org extends MasterItem { ptypeId?: string | null; domains: string[] }
export interface Master { dept: Dept[]; spoc: Spoc[]; ptype: PType[]; org: Org[] }

export interface Learner {
  id: string; name: string; email: string; phone: string; orgId: string | null; spocId: string | null; status: LearnerStatus;
  joinDate: string; source: string; note: string; createdAt: string; updatedAt: string; lastLogin: string | null; logins: number;
}
export interface Module {
  id: string; title: string; type: 'scorm' | 'video'; version: '1.2' | '2004' | null; launch: string; mastery: number | null; size: number;
  durationMin: number | null; fileName: string; rev: number; noSkip: boolean; createdAt: string; updatedAt: string; createdBy: string;
}
export interface Course {
  id: string; title: string; category: string | null; description: string | null; modules: string[]; sequential: boolean; color: string | null;
  createdAt: string; updatedAt: string; assigned: number;
}
export interface Bootstrap { config: Config; master: Master; courses: Course[]; modules: Module[]; learners: Learner[] }

export interface Rem { due?: string; before?: string; lastOver?: string; n?: number; count?: number; last?: string; lastKind?: string; manual?: number }
export interface AssignmentRow {
  learnerId: string; courseId: string; due: string | null; cycle: string | null; auto: boolean; assignedAt: string; assignedBy: string; rem: Rem | null;
  name: string; email: string; phone: string; orgId: string | null; spocId: string | null; learnerStatus: LearnerStatus; joinDate: string;
  certId: string | null; certAt: string | null;
  status: CourseStatus; done: number; total: number; pct: number; score: number | null; totalSec: number; launches: number;
  firstLaunch: string | null; lastAccess: string | null; completedAt: string | null; overdue: boolean; daysLeft: number | null;
}
export interface AdminMe { email: string; role: 'Super Admin' | 'Admin' | 'View'; canEdit: boolean; isSuper: boolean; mailConfigured: boolean; mailSender: string; testMode: boolean; portalUrl: string }
export interface Activity { learner_id: string; module_id: string; status: ModuleStatus; score: number | null; last_access: string; completed_at: string | null; name: string; org_id: string | null; module: string }

export interface PublicConfig {
  portalName: string; orgName: string; tagline: string; signInHelp: string; selfReg: 'off' | 'approval' | 'auto'; privacyNotice: string;
  orgs: { id: string; name: string; domains: string[] }[]; spocs: { id: string; name: string; dept: string }[]; testMode: boolean;
}

export interface MyModule { id: string; title: string; type: 'scorm' | 'video'; durationMin: number | null; status: ModuleStatus; score: number | null; locked: boolean; lastAccess: string | null; totalSec: number }
export interface MyCourse {
  courseId: string; title: string; category: string | null; description: string | null; color: string | null; sequential: boolean;
  due: string | null; overdue: boolean; daysLeft: number | null; status: CourseStatus; done: number; total: number; pct: number; score: number | null;
  totalSec: number; lastAccess: string | null; completedAt: string | null; assignedAt: string; cycle: string | null;
  certificate: { id: string; issuedAt: string } | null; modules: MyModule[];
}
export interface LearnerHome {
  today: string; viewAs: string | null;
  learner: { id: string; name: string; email: string; phone: string; org: string; ptype: string; joinDate: string; lastLogin: string | null };
  spoc: { name: string; email: string; phone: string; dept: string } | null;
  config: { portalName: string; orgName: string; tagline: string; certNote: string };
  courses: MyCourse[];
}
export interface Launch { path: string; title: string; type: 'scorm' | 'video'; preview: boolean }

export type Tone = 'ok' | 'error' | 'info';
