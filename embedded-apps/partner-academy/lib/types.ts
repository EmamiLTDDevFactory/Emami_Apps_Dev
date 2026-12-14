export type ModuleStatus = 'not_attempted' | 'incomplete' | 'completed' | 'passed' | 'failed';
export type CourseStatus = 'not_started' | 'in_progress' | 'completed' | 'passed' | 'failed';
export type LearnerStatus = 'active' | 'inactive' | 'pending' | 'rejected';

export interface AnnualCourse { courseId: string; due: string }
export interface Config {
  portalName: string; orgName: string; tagline: string; signInHelp: string; certNote: string; defaultDueDays: number;
  selfReg: 'off' | 'approval' | 'auto'; notifyOnAssign: boolean; videoDonePct: number;
  remOn: boolean; remBefore: number; remEvery: number; remMax: number; remCc: boolean; portalUrl: string; privacyNotice: string;
  gamificationOn: boolean; leaderboardOn: boolean; catalogOn: boolean;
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
export type ModuleType = 'scorm' | 'video' | 'pdf' | 'lesson' | 'quiz';
export const NATIVE_TYPES: ModuleType[] = ['lesson', 'quiz'];

/** Lesson page content. Text supports **bold** only. */
export type Block =
  | { t: 'h'; text: string }
  | { t: 'p'; text: string }
  | { t: 'list'; items: string[]; ordered?: boolean }
  | { t: 'callout'; tone: 'info' | 'tip' | 'warn'; title?: string; text: string }
  | { t: 'quote'; text: string; by?: string }
  | { t: 'keypoints'; title?: string; items: string[] }
  | { t: 'divider' };
export interface LessonContent { blocks: Block[] }

export type QuestionType = 'single' | 'multi' | 'truefalse';
export interface QuizQuestion { id: string; type: QuestionType; text: string; options: { id: string; text: string }[]; correct: string[]; explanation?: string }
export interface QuizContent { passMark: number; shuffle: boolean; attempts: number; showAnswers: boolean; timeLimitMin: number | null; questions: QuizQuestion[] }

export interface Module {
  id: string; title: string; type: ModuleType; version: '1.2' | '2004' | null; launch: string; mastery: number | null; size: number;
  durationMin: number | null; fileName: string; rev: number; noSkip: boolean; createdAt: string; updatedAt: string; createdBy: string;
  description: string | null;
  /** lesson: LessonContent, quiz: QuizContent (with answers: admin only), others null */
  content: LessonContent | QuizContent | null;
}
export type Level = 'Beginner' | 'Intermediate' | 'Advanced';
export interface Course {
  id: string; title: string; category: string | null; description: string | null; modules: string[]; sequential: boolean; color: string | null;
  createdAt: string; updatedAt: string; assigned: number;
  /** cover image path on the API (prefix with apiBase()), or null */
  cover: string | null; catalog: boolean; objectives: string[]; level: Level | null;
  rating: { avg: number; n: number } | null;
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
export interface AdminMe { email: string; role: 'Super Admin' | 'Admin' | 'View'; canEdit: boolean; isSuper: boolean; mailConfigured: boolean; mailSender: string; testMode: boolean; portalUrl: string;
  /** Super Admin may load / remove demo data on this server (PA_DEMO=1 or test mode) */
  demoAllowed: boolean; hasDemo: boolean }

export interface Announcement { id: string; title: string; body: string; tone: 'info' | 'success' | 'warning'; pinned: boolean; startsOn: string | null; endsOn: string | null; orgIds: string[]; createdAt: string; createdBy: string }

export interface Analytics {
  /** [Mon..Sun][0..23] activity events, IST, last 90 days */
  heatmap: number[][];
  daily: { day: string; active: number; completions: number }[];
  funnel: { assigned: number; started: number; halfway: number; completed: number };
  timeToComplete: { bucket: string; n: number }[];
  quizzes: { moduleId: string; title: string; attempts: number; learners: number; avgScore: number | null; passRate: number | null; questions: { id: string; text: string; correctPct: number | null; attempts: number }[] }[];
  ratings: { courseId: string; avg: number; n: number; dist: number[]; recent: { name: string; stars: number; comment: string; at: string }[] }[];
  topLearners: { learnerId: string; name: string; orgId: string | null; xp: number; courses: number }[];
  xpByOrg: { orgId: string | null; xp: number; learners: number }[];
}
export interface Activity { learner_id: string; module_id: string; status: ModuleStatus; score: number | null; last_access: string; completed_at: string | null; name: string; org_id: string | null; module: string }

export interface PublicConfig {
  portalName: string; orgName: string; tagline: string; signInHelp: string; selfReg: 'off' | 'approval' | 'auto'; privacyNotice: string;
  orgs: { id: string; name: string; domains: string[] }[]; spocs: { id: string; name: string; dept: string }[]; testMode: boolean;
}

export interface MyModule { id: string; title: string; type: ModuleType; description: string | null; durationMin: number | null; status: ModuleStatus; score: number | null; locked: boolean; lastAccess: string | null; totalSec: number }
export interface MyCourse {
  courseId: string; title: string; category: string | null; description: string | null; color: string | null; sequential: boolean;
  due: string | null; overdue: boolean; daysLeft: number | null; status: CourseStatus; done: number; total: number; pct: number; score: number | null;
  totalSec: number; lastAccess: string | null; completedAt: string | null; assignedAt: string; cycle: string | null;
  certificate: { id: string; issuedAt: string } | null; modules: MyModule[];
  cover: string | null; objectives: string[]; level: Level | null; selfEnrolled: boolean;
  rating: { avg: number; n: number } | null; myRating: { stars: number; comment: string } | null;
}
export interface CatalogCourse {
  courseId: string; title: string; category: string | null; description: string | null; color: string | null; cover: string | null; level: Level | null;
  objectives: string[]; durationMin: number; modules: { title: string; type: ModuleType; durationMin: number | null }[];
  rating: { avg: number; n: number } | null; enrolled: number;
}
export interface Badge { id: string; name: string; desc: string; icon: 'step' | 'finish' | 'perfect' | 'streak' | 'early' | 'shield' | 'scholar' | 'speed'; earned: boolean; at: string | null }
export interface GameStats {
  xp: number; level: number; levelName: string; levelFloorXp: number; nextLevelXp: number | null;
  streak: number; bestStreak: number; badges: Badge[];
  rank: { org: number | null; orgSize: number; overall: number | null; total: number };
  /** YYYY-MM-DD days with learning activity, last 84 days */
  activeDays: string[];
}
export interface LearnerHome {
  today: string; viewAs: string | null;
  learner: { id: string; name: string; email: string; phone: string; org: string; ptype: string; joinDate: string; lastLogin: string | null };
  spoc: { name: string; email: string; phone: string; dept: string } | null;
  config: { portalName: string; orgName: string; tagline: string; certNote: string; gamificationOn: boolean; leaderboardOn: boolean; catalogOn: boolean };
  courses: MyCourse[];
  catalog: CatalogCourse[];
  announcements: { id: string; title: string; body: string; tone: 'info' | 'success' | 'warning'; pinned: boolean; at: string }[];
  game: GameStats | null;
  leaderboard: { name: string; org: string; xp: number; me: boolean }[];
}
/** scorm / video / pdf: path is on the API origin (player page or the PDF file) */
export interface Launch { path: string; title: string; type: ModuleType; preview: boolean }

export type LearnerContent =
  | { type: 'lesson'; title: string; blocks: Block[]; preview: boolean }
  | { type: 'quiz'; title: string; passMark: number; timeLimitMin: number | null; attemptsAllowed: number; attemptsUsed: number; best: number | null; showAnswers: boolean;
      questions: { id: string; type: QuestionType; text: string; options: { id: string; text: string }[] }[]; preview: boolean };
export interface QuizResult {
  score: number; passed: boolean; status: ModuleStatus; attemptsUsed: number; attemptsAllowed: number; passMark: number;
  review: { id: string; correct: boolean; correctIds: string[]; explanation: string }[] | null; courseDone: string[]; preview: boolean;
}

export type Tone = 'ok' | 'error' | 'info';

export type AdminRole = 'Super Admin' | 'Admin' | 'View';
export interface RoleMember { email: string; name: string; department: string; active: boolean; role: AdminRole | null; grantedRole: AdminRole | null;
  /** Emami Apps Super Admin: always Super Admin here, changed only in Emami Apps Admin Center */
  platform: boolean; lastLogin: string | null; photo: string | null; changedBy: string | null; changedAt: string | null }
export interface RoleChange { email: string; by: string | null; from: string | null; to: string | null; at: string }
export interface RolesData { members: RoleMember[]; history: RoleChange[]; roles: AdminRole[] }
export interface RoleCandidate { email: string; name: string; department: string }
