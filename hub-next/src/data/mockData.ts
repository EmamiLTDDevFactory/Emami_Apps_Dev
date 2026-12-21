import {
  Landmark, Truck, Activity, Receipt, Home, LayoutGrid, Star,
  HelpCircle, CircleUserRound, ShieldCheck, ClipboardCheck, TrendingUp, Code2, PackageSearch, Wallet,
  CalendarClock, FileCheck2, HeartPulse, LineChart, ScanSearch, ShieldAlert, FileSpreadsheet, FileSearch, Gavel, Calculator, Hourglass,
  Database, Bot, DoorOpen, UserCog, LifeBuoy, Layers, Contact, MessageSquareReply, Route, Megaphone, KeyRound, ShoppingCart, Eye, GraduationCap, Store,
} from 'lucide-react';
import type { AppItem, NavItem, CategoryFilter } from '../types';

// 'All' first, then every category A-Z (case-insensitive) — sorted here rather than hand-ordered
// so a newly added category lands in the right place. Every category list in the hub (Home tiles,
// side pane, filter bar, My Applications) renders from this one array.
const CATEGORY_NAMES: CategoryFilter[] = ['CQA', 'CPD', 'IT', 'Supply Chain', 'IBD', 'HR', 'Cross-Function', 'Packaging', 'Finance', 'Sales', 'MSD'];
export const CATEGORIES: CategoryFilter[] = ['All', ...[...CATEGORY_NAMES].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }))];

/**
 * Live app URLs. Every real app renders inline on the launch screen — same-origin apps
 * (relative paths, merged into this hub's own build at /apps/<slug>) get a full page navigation,
 * everything else gets an iframe (see AppDetail's isSameOriginRoute / EmbeddedWebView).
 *
 * This hub build is web-only (no native counterpart), so every entry is the relative same-origin
 * path unconditionally — unlike the pre-conversion Expo app, which had to branch on
 * `Platform.OS === 'web'` and fall back to an absolute external URL on native.
 */
export const EMBEDDED_APP_URLS: Record<string, string> = {
  hr: '/apps/dispatch-tracker', // Dispatch Tracker
  finance: '/apps/rc-portal', // RC Portal
  inventory: '/apps/mouldhealthcheck', // MoldHealthCheck
  expense: '/apps/expense', // Non CTC Expense
  'audit-capa': '/apps/audit-capa', // Audit & CAPA
  'market-rate': '/apps/market-rate', // Market Rate
  'dev-tracker': '/apps/dev-tracker', // Change Control Board & CR Tracker (Change Control Board + Development Tracker)
  'po-followup': '/apps/po-followup', // PO Followup
  // IBD Provision Tracking (see embedded-apps/payment-tracking — folder/id kept as
  // "payment-tracking" for routing stability) is PO Followup's sibling app.
  'payment-tracking': '/apps/payment-tracking', // IBD Provision Tracking
  timesheet: '/apps/timesheet', // TimeSheet
  'fm-po-deviation': '/apps/fm-po-deviation', // PO Approval
  mediclaim: '/apps/mediclaim', // Mediclaim Policy
  'term-policy': '/apps/term-policy', // Term Policy
  'cashflow-forecast': '/apps/cashflow-forecast', // CashFlow Intelligence
  'journal-anomaly-agent': '/apps/journal-anomaly-agent', // Journal Entry & GL Anomaly Agent
  'credit-risk-advisory': '/apps/credit-risk-advisory', // Credit Risk Advisory
  salescode: '/apps/salescode', // Salescode
  'audit-tool': '/apps/audit-tool', // Audit Tool (MSD internal audit)
  'rate-auction': '/apps/rate-auction', // Rate Auction
  'bom-cost-explorer': '/apps/bom-cost-explorer', // Costing Cockpit
  'sap-agent': '/apps/sap-agent', // SAP Agent (admins only)
  'shelf-life-deviation': '/apps/shelf-life-deviation', // Shelf Life Deviation (CPD approval + CADE Z-Report)
  'gate-entry': '/apps/gate-entry', // Gate Entry (truck in against PO/ASN, replaces WD ZGATE_ENTRY)
  'access-tracker': '/apps/access-tracker', // Access Tracker (who has access, change log, sign-in activity - admins only)
  samadhan: '/apps/samadhan', // Samadhan - Emami service desk
  'cascade-pricing': '/apps/cascade-pricing', // Cascade Pricing (ZMM_CASCADE_PRICING, export price cascade)
  'capex-portal': '/apps/capex-portal', // CAPEX Portal (Fiori ZCAPEX_PORTAL converted; SAP ZCAPEX_PORTAL_SRV)
  'mm-mdm': '/apps/mm-mdm', // Material Master (ZMM_MDM_SRV, material master requests)
  'smartruck-tms': '/apps/smartruck-tms', // Logistic Hub (was SmarTruck TMS; in-house replacement of Instavans SmarTruck)
  'auditee-response': '/apps/auditee-response', // Auditee Response (replaces WDs ZAUDIT_TOOL + ZMSD_MIS_OBSERVATION; open to all, see OPEN_TO_ALL_APPS in backend/server.js)
  'publicity-expenses': '/apps/publicity-expenses', // Publicity Expenses (ATL / BTL advertisement expenses MIS, SAP CDS ZC_ATLBTL_EXP_*)
  'order-to-cash': '/apps/order-to-cash', // Order to Cash (JAVIS-style PO -> SO -> fulfilment -> cash; SAP RFC Z_SD_O2C_ACTION)
  'mt-command-centre': '/apps/mt-command-centre', // MT Command Centre (Modern Trade B2B order to cash; SAP OData ZMT_O2C_SRV, mock until activated)
  // Trinetra (see embedded-apps/trinetra) is a Next.js static export, same pattern as PO
  // Approval above — but unlike that one, it DOES need its own backend (LLM API calls
  // can't run client-side without exposing the key), so it follows the RC Portal / Non CTC
  // Expense model instead: a separate embedded-apps/trinetra/backend/ Express service, run as
  // a PM2 process on 172.17.2.21 behind nginx (/api/trinetra/) — see backend/DEPLOY.md. The
  // frontend's API base is hardcoded in embedded-apps/trinetra/lib/apiBase.ts.
  trinetra: '/apps/trinetra', // Trinetra
  'partner-academy': '/apps/partner-academy', // Emami Partner Academy (LMS for non-payroll partner staff; backend/partnerAcademy, SCORM player served by the API)
};

const RAW_APPS: AppItem[] = [
  { id: 'expense', name: 'Non CTC Expense', desc: 'Submit and track non-CTC (non-salary) expense claims and reimbursements.', cat: 'Cross-Function', icon: Receipt, uses: 128, stage: 'IAT' },
  { id: 'finance', name: 'Recruitment Consultant Management Portal', desc: 'Onboarding of an External Recruitment Consultant( Agency or Individual )', cat: 'HR', icon: Landmark, uses: 96, stage: 'UAT' },
  { id: 'hr', name: 'Dispatch Tracker', desc: 'Track shipment dispatches and delivery status in real time.', cat: 'Supply Chain', icon: Truck, uses: 210, stage: 'Live' },
  { id: 'inventory', name: 'Mould Health Inspection', desc: 'Monitors mould condition and preventive maintenance health checks.', cat: 'Packaging', icon: Activity, uses: 29, stage: 'UAT' },
  { id: 'audit-capa', name: 'Audit & CAPA', desc: 'Manage audits and track Corrective and Preventive Actions (CAPA) to closure.', cat: 'CQA', icon: ClipboardCheck, uses: 0, stage: 'UAT' },
  { id: 'market-rate', name: 'Current Market Rate', desc: 'Update Material Rate for tracking Market Trend', cat: 'CPD', icon: TrendingUp, uses: 0, stage: 'Live' },
  { id: 'dev-tracker', name: 'Change Control Board & CR Tracker', desc: 'IT Change Governance and delivery in one place — ERP, application development, analytics and infrastructure change requests, CCB meetings and approvals, flowing straight into development tracking, UAT and go-live.', cat: 'IT', icon: Code2, uses: 0, stage: 'Live' },
  { id: 'po-followup', name: 'Delivery Confirmation', desc: 'Track upcoming and pending shipments from Emami', cat: 'CPD', icon: PackageSearch, uses: 0 },
  { id: 'payment-tracking', name: 'Service PO Automation', desc: 'Service PO provisions, deliveries and SES status in one place.', cat: 'IBD', icon: Wallet, uses: 0, stage: 'UAT' },
  { id: 'timesheet', name: 'TimeSheet', desc: 'Log work hours, submit monthly timesheets, and manage team approvals.', cat: 'IT', icon: CalendarClock, uses: 0, stage: 'WIP' },
  { id: 'fm-po-deviation', name: 'PO Approval', desc: 'Review, approve, or reject purchase order deviations, with full history and printable PO forms.', cat: 'Cross-Function', icon: FileCheck2, uses: 0, stage: 'Partial Live' },
  { id: 'mediclaim', name: 'Mediclaim Policy', desc: 'Submit your Mediclaim policy details and view admin submission reports.', cat: 'Cross-Function', icon: HeartPulse, uses: 0, stage: 'WIP' },
  { id: 'term-policy', name: 'Term Policy', desc: 'Submit your Term Life policy details and view admin submission reports.', cat: 'Cross-Function', icon: ShieldCheck, uses: 0, stage: 'WIP' },
  { id: 'cashflow-forecast', name: 'CashFlow Intelligence', desc: 'AI-driven 13-week cash flow forecast, risk dashboard and explainability with SAP OData integration.', cat: 'Finance', icon: LineChart, uses: 0 },
  { id: 'journal-anomaly-agent', name: 'Journal Entry & GL Anomaly Agent', desc: 'AI-driven journal entry and GL anomaly monitoring, case management and audit evidence with SAP OData integration.', cat: 'Finance', icon: ScanSearch, uses: 0 },
  { id: 'credit-risk-advisory', name: 'Credit Risk Advisory', desc: 'Credit risk advisory command center — executive KPIs, worklist, Customer 360, portfolio analytics and governed approval workflow with SAP OData integration.', cat: 'Finance', icon: ShieldAlert, uses: 0 },
  { id: 'salescode', name: 'Salescode', desc: 'SD master and transactional data for Emami products sold through SalesCode.ai.', cat: 'Sales', icon: FileSpreadsheet, uses: 0, stage: 'Live' },
  { id: 'audit-tool', name: 'Audit Tool', desc: 'MSD internal audit — masters, checklist, audit scheduling and kickoff, observations workflow and MIS reporting on SAP.', cat: 'MSD', icon: FileSearch, uses: 0 },
  { id: 'rate-auction', name: 'Rate Auction', desc: 'Live reverse auction for material and freight rates — vendors bid anonymously, Central Purchase awards and creates the SAP info record or contract.', cat: 'CPD', icon: Gavel, uses: 0, stage: 'WIP' },
  { id: 'bom-cost-explorer', name: 'Costing Cockpit', desc: 'Multi-level BOM costing from SAP by plant — rate sources, freight, budget and coverage, plant comparison, and what-if scenario simulation.', cat: 'CPD', icon: Calculator, uses: 0, stage: 'Live' },
  { id: 'sap-agent', name: 'SAP Agent', desc: 'AI agent that builds, fixes and tests ABAP objects on the SAP development system through ADT, with a policy guard, typed approvals and a full audit log. Admins only.', cat: 'IT', icon: Bot, uses: 0 },
  { id: 'gate-entry', name: 'Gate Entry', desc: 'Inward truck gate entry against purchase orders or ASNs on SAP, with gate pass print, truck out time and cancellation.', cat: 'Supply Chain', icon: DoorOpen, uses: 0, stage: 'UAT' },
  { id: 'access-tracker', name: 'Access Tracker', desc: 'Who has access to which app, every grant and revoke from Manage Access, and sign-in and app-usage activity, with Excel-ready exports. Admins only.', cat: 'IT', icon: UserCog, uses: 0, stage: 'Live' },
  { id: 'shelf-life-deviation', name: 'Shelf Life Deviation', desc: 'CPD Category Head approval of shelf-life deviation inspection lots, plus the CADE deviation report on SAP.', cat: 'CPD', icon: Hourglass, uses: 0, stage: 'Live' },
  { id: 'samadhan', name: 'Samadhan', desc: 'Emami service desk for every issue: SAP and primary sales, secondary sales apps (Arteria today, Salescode.AI next), digital apps and IT infrastructure - one mailbox, self-service portal, WhatsApp, SLAs, AI insights and dashboards.', cat: 'IT', icon: LifeBuoy, uses: 0, stage: 'IAT' },
  { id: 'cascade-pricing', name: 'Cascade Pricing', desc: 'Export price cascade from RRP to CIF by market and customer — rate upload, pricing simulation, approval, SAP condition creation and pricing KPIs.', cat: 'IBD', icon: Layers, uses: 0, stage: 'WIP' },
  { id: 'capex-portal', name: 'CAPEX Portal', desc: 'Capital expenditure from budget to capitalization — budgets, CPEs, DOA approvals, CWIP / PO, installation certificates, unit quota, dashboards and audit trail.', cat: 'Finance', icon: Landmark, uses: 0, stage: 'WIP' },
  { id: 'mm-mdm', name: 'MDM', desc: 'Request, review and approve material master records — key data, tabs, validation by SAP, workflow with send back and approval.', cat: 'Supply Chain', icon: PackageSearch, uses: 0, stage: 'WIP' },
  { id: 'smartruck-tms', name: 'Logistic Hub', desc: 'Outward transport and freight — indents, transporter allocation and bidding, live trip tracking, ePOD and freight invoicing, connected to SAP.', cat: 'Supply Chain', icon: Route, uses: 0, stage: 'WIP' },
  { id: 'auditee-response', name: 'Auditee Response', desc: 'Answer the internal audit and MIS observations assigned to you and submit your response to the reviewer, with attachments.', cat: 'MSD', icon: MessageSquareReply, uses: 0, stage: 'WIP' },
  { id: 'publicity-expenses', name: 'Marketing Spend Analysis', desc: 'ATL / BTL marketing (A&P) spend analysis from SAP — brand-wise report with G/L drill-down to cost centre and SKU, A&P dashboards, media mix, budget vs actual and reconciliation.', cat: 'Finance', icon: Megaphone, uses: 0, stage: 'WIP' },
  { id: 'order-to-cash', name: 'Order to Cash', desc: 'Customer POs from PDF, Excel, image or email read by AI, validated in SAP with auto amendment, sales orders created, then back orders, appointments, ASN, GRN, invoices, cash application, deductions and disputes.', cat: 'Sales', icon: ShoppingCart, uses: 0, stage: 'WIP' },
  { id: 'mt-command-centre', name: 'MT Command Centre', desc: 'Modern Trade order to cash in one place: upload retailer POs, create sales orders, decide who gets short stock, bulk deliveries with shelf-life batch rules, ASN and DC appointments, invoices, payment matching and claims - with AI insights.', cat: 'Sales', icon: Store, uses: 0, stage: 'WIP' },
  { id: 'partner-academy', name: 'Emami Partner Academy', desc: 'Learning management for vendor partners, retainers, off-roll and subsidiary staff: SCORM and video courses, email one-time-code sign-in, assignments with due dates, automatic reminders, annual mandatory cycle, certificates and compliance reports.', cat: 'IT', icon: GraduationCap, uses: 0, stage: 'WIP' },
  { id: 'trinetra', name: 'Trinetra', desc: 'External Impact Dashboard — monitors regulatory, competitor, market, and currency signals affecting Emami brands.', cat: 'Cross-Function', icon: Eye, uses: 0 },
];

export const APPS: AppItem[] = RAW_APPS.map((app) => ({
  ...app,
  url: EMBEDDED_APP_URLS[app.id],
}));

export const NAV: NavItem[] = [
  { id: 'Home', label: 'Home', icon: Home },
  { id: 'MyApplications', label: 'My Applications', icon: LayoutGrid },
  { id: 'Favorites', label: 'Favorites', icon: Star },
  { id: 'People', label: 'People', icon: Contact },
  { id: 'AccessRequests', label: 'Access Requests', icon: KeyRound },
  { id: 'Help', label: 'Help & Support', icon: HelpCircle },
  { id: 'Settings', label: 'My Profile', icon: CircleUserRound },
  { id: 'UserAccess', label: 'Admin Center', icon: ShieldCheck },
  { id: 'DbDashboard', label: 'DB Dashboard', icon: Database },
];

/** Maps a nav item id to its real route — kept alongside NAV rather than folded into it since
 * NAV also drives native-app-era navigation-key lookups elsewhere (kept as the stable id). */
export const NAV_ROUTES: Record<string, string> = {
  Home: '/',
  MyApplications: '/my-applications',
  Favorites: '/favorites',
  Recent: '/recent',
  People: '/people',
  AccessRequests: '/access-requests',
  Help: '/help',
  Settings: '/settings',
  UserAccess: '/manage-access',
  DbDashboard: '/db-dashboard',
  SsoConfig: '/manage-access/sso',
  Administration: '/administration',
};

export function appById(id: string) {
  const byId = APPS.find((a) => a.id === id);
  if (byId) return byId;

  // Fallback: match the last segment of the app's own URL, so `/apps/dispatch-tracker`
  // resolves to the app whose id is `hr`.
  //
  // Why this is needed. An embedded app's URL slug and its hub id are different strings
  // (hr -> /apps/dispatch-tracker, finance -> /apps/rc-portal, inventory ->
  // /apps/mouldhealthcheck), and the hub's own route is `/apps/:appId`. Hosting serves
  // `/apps/<slug>` as the app's real index.html, but `/apps/<slug>/` — the trailing slash an
  // embedded app puts in the address bar once it boots — falls through to the hub's own
  // `/apps/[appId]` route instead. So refreshing an open embedded app loads the HUB at
  // `/apps/<slug>/`, which looked up "dispatch-tracker" as an id, found nothing, and dead-ended
  // on "Application not found."
  //
  // With this fallback the hub recognises the slug, and AppDetail's existing redirect sends the
  // browser to the app's real URL (no trailing slash), which hosting serves correctly — so a
  // refresh recovers by itself instead of erroring.
  //
  // Lookups by real id are unaffected: that search runs first and wins.
  const slug = id.replace(/^\/+|\/+$/g, '');
  return APPS.find((a) => {
    if (!a.url || !a.url.startsWith('/')) return false;
    return a.url.replace(/\/+$/, '').split('/').pop() === slug;
  });
}

export const topUsedAppId = APPS.reduce((a, b) => (b.uses > a.uses ? b : a)).id;
