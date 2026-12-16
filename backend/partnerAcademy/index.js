/*
   Emami Partner Academy (embedded-apps/partner-academy): the learning portal for partner staff who are not in HRMS
   (off-roll staff, subsidiary staff, retainers, vendor partners). Built from Soma Dutta's prototype (lms-r18, Dec 2026):
   SCORM 1.2 / 2004 and video modules, courses made of modules, assignments with due dates and reminders, annual
   mandatory cycle, certificates, reports, master data. Mounted at /api/me/partner-academy (rides the nginx /api/me rule).

   Who signs in how
     Admins   - their Emami Apps (hub) session + a Partner Academy grant in Manage Access: 'Super Admin' (everything +
                master data), 'Admin' (run the academy), 'View' (dashboard and reports, read only). A hub Super Admin is a
                Partner Academy Super Admin.
     Learners - no password: official email ID + a 6-digit code emailed to them (10 min, 5 tries, resend after 30 s).
                The code is made, hashed and checked here only. The session is a JWT signed with a key derived from
                HUB_AUTH_JWT_SECRET for this app alone, so a learner token is never accepted as a hub token and vice versa.
     Player   - a launch token in the URL path (one learner, one module, 6 h) authorises the course files and progress saves.
                The player and the course files come from this server (same origin), as SCORM requires.

   Routes (all under /api/me/partner-academy)
     public  : GET /public/config, POST /auth/request-code, POST /auth/verify, POST /auth/register, GET /public/verify/:certId
     learner : GET /learner/me, POST /learner/launch, GET /learner/content, POST /learner/complete | /quiz | /enroll | /rate, PUT /learner/profile
     covers  : GET /public/cover/:courseId (course artwork, no auth)
     player  : GET /content/:token/player | /state | /f/*path, POST /content/:token/commit
     admin   : GET /admin/me, /admin/bootstrap, /admin/overview, /admin/activity, /admin/outbox, /admin/audit,
               learners, uploads, modules (+ /modules/native, /modules/:id/content), courses (+ /meta, /cover), assignments, reminders,
               config, master, announcements, analytics, demo/seed | demo/clear (test servers only, demo.js)

   Env: HUB_AUTH_JWT_SECRET (required), PA_DATA_DIR (course files; default backend/partner-academy-data), PA_MAX_UPLOAD_MB
        (default 1024), PA_MAIL_SENDER / PA_MAIL_ENABLED (mail.js), PA_OTP_TEST_MODE=1 (DEV ONLY: when the code email could not
        be sent, return the code to the sign-in screen), PA_PORTAL_URL (link in emails), PA_REMINDER_JOB=off (no daily job),
        PA_AV_SCAN (required | auto | off), PA_DEMO=1 (allow Super Admins to load demo data; also allowed in OTP test mode).
   Logs: actor, action, ids, counts - never codes, tokens or course data.
*/
const crypto = require('crypto');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const { execFile } = require('child_process');
const express = require('express');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const { JWT_SECRET } = require('../sessionAuth');
const core = require('./core');
const mail = require('./mail');
const { recordAccessChange } = require('../accessHistory');

const APP_ID = 'partner-academy';
const S = 'partner_academy';
const DATA_DIR = path.resolve(process.env.PA_DATA_DIR || path.join(__dirname, '..', 'partner-academy-data'));
const CONTENT_DIR = path.join(DATA_DIR, 'content');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const MAX_UPLOAD = Number(process.env.PA_MAX_UPLOAD_MB || 1024) * 1024 * 1024;
const MAX_UNZIPPED = 3 * 1024 * 1024 * 1024;
const CHUNK_MAX = 8 * 1024 * 1024;
const OTP_TEST_MODE = process.env.PA_OTP_TEST_MODE === '1';
const PORTAL_URL = String(process.env.PA_PORTAL_URL || `${String(process.env.HUB_AUTH_FRONTEND_URL || 'https://www.emamiapps.in').replace(/\/+$/, '')}/apps/partner-academy/`);
const PLAYER_HTML = fs.readFileSync(path.join(__dirname, 'player.html'), 'utf8');
const FRAME_ANCESTORS = "frame-ancestors 'self' https://*.emamiapps.in https://emamiapps.in http://localhost:* http://127.0.0.1:*";
const VIDEO_EXT = new Set(['.mp4', '.webm', '.m4v']);
// Files a course never needs and a browser or server could run: refused inside SCORM packages.
const BLOCKED_IN_PACKAGE = /\.(exe|dll|com|scr|bat|cmd|msi|msp|ps1|psm1|vbs|vbe|wsf|wsh|hta|cpl|jar|apk|sh|bash|php\d?|phtml|asp|aspx|ashx|jsp|jspx|cgi|pl|py|rb|lnk|reg|htaccess|htpasswd)$/i;
// Malware scan of every upload. PA_AV_SCAN: 'required' (default; refuse uploads when no scanner is installed),
// 'auto' (scan when ClamAV is installed, otherwise upload and record "not scanned"), 'off' (dev only).
const AV_MODE = ['required', 'auto', 'off'].includes(process.env.PA_AV_SCAN) ? process.env.PA_AV_SCAN : 'required';
const ROLES = ['Super Admin', 'Admin', 'View'];

// Learner + launch tokens use their own key, derived from the hub secret: a hub token never verifies here as a learner
// token and a learner token never verifies anywhere in the hub.
const PA_KEY = JWT_SECRET ? crypto.createHmac('sha256', JWT_SECRET).update('emami-partner-academy:v1').digest() : null;

const DEFAULT_CONFIG = {
    portalName: 'Emami Partner Academy',
    orgName: 'Emami Limited',
    tagline: 'Learning for every partner who works with Emami',
    signInHelp: 'Use the official email ID your organisation gave you. For help, contact your Emami contact (SPOC).',
    certNote: '',
    defaultDueDays: 30,
    selfReg: 'approval', // off | approval | auto
    notifyOnAssign: true,
    videoDonePct: 95,
    remOn: true, remBefore: 3, remEvery: 7, remMax: 6, remCc: true,
    portalUrl: '',
    privacyNotice: 'Emami Limited uses your name, official email ID, mobile number and organisation only to give you access to training and to record your progress and certificates, as required for compliance. Your data is kept according to Emami\'s retention policy (Digital Personal Data Protection Act, 2023).',
    annual: { on: false, name: `${core.fyLabel(core.todayIst())} Mandatory Training`, courses: [], newJoinerDays: 30 },
    gamificationOn: true, leaderboardOn: true, catalogOn: true,
};
const LEVELS_OK = new Set(['Beginner', 'Intermediate', 'Advanced']);
const ANN_TONES = new Set(['info', 'success', 'warning']);
const DEMO_ALLOWED = OTP_TEST_MODE || process.env.PA_DEMO === '1';
const COVER_TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
const COVER_MIME = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
const MASTER_KINDS = new Set(['dept', 'spoc', 'ptype', 'org']);
const COLORS = ['indigo', 'violet', 'teal', 'orange', 'rose', 'sky', 'emerald', 'amber'];

const router = express.Router();

// ------------------------------------------------------------------ helpers
const fail = (status, message) => Object.assign(new Error(message), { status });
const newId = (prefix) => `${prefix}${crypto.randomBytes(6).toString('base64url').replace(/[-_]/g, 'x')}`;
const clean = (v, max = 200) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const cleanText = (v, max = 4000) => String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f<>]/g, '').trim().slice(0, max);
const ipOf = (req) => String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();

const wrap = (fn) => async (req, res) => {
    const t0 = Date.now();
    try {
        await ensureSchema();
        await fn(req, res);
    } catch (e) {
        const status = e.status && e.status >= 400 && e.status < 600 ? e.status : 500;
        if (status >= 500) console.error(`[partner-academy] ${req.actor || '-'} ${req.method} ${req.path.slice(0, 60)} failed (${status}) ms=${Date.now() - t0}: ${e.message}`);
        if (!res.headersSent) res.status(status).json({ error: status === 500 ? 'Something went wrong on the server. Please try again.' : e.message });
    }
};

/** Fixed-window limiter: key -> { n, until }. */
const buckets = new Map();
function limited(key, max, windowMs) {
    const now = Date.now();
    const b = buckets.get(key);
    if (!b || b.until < now) { buckets.set(key, { n: 1, until: now + windowMs }); return false; }
    b.n += 1;
    return b.n > max;
}
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (b.until < now) buckets.delete(k); }, 10 * 60 * 1000).unref();

function readRaw(req, limit) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on('data', (c) => {
            size += c.length;
            if (size > limit) { reject(fail(413, 'The upload part is too large.')); req.destroy(); return; }
            chunks.push(c);
        });
        req.on('end', () => resolve(Buffer.concat(chunks)));
        req.on('error', reject);
    });
}

function run(cmd, args, opts = {}) {
    // execFile with an argument array: no shell, so file names can never be parsed as commands.
    return new Promise((resolve, reject) => {
        execFile(cmd, args, { maxBuffer: 64 * 1024 * 1024, timeout: 10 * 60 * 1000, ...opts }, (err, stdout, stderr) => {
            if (err) { err.stderr = String(stderr || ''); reject(err); } else resolve(String(stdout || ''));
        });
    });
}

/** ClamAV scan of one file (zips are scanned inside). Returns 'clean' | 'not-scanned'; throws when infected. */
function scanFile(file) {
    if (AV_MODE === 'off') return Promise.resolve('not-scanned');
    const tryCmd = (cmd, args) => new Promise((resolve) => {
        execFile(cmd, args, { maxBuffer: 8 * 1024 * 1024, timeout: 15 * 60 * 1000 }, (err, stdout) => {
            if (!err) return resolve({ code: 0 });
            resolve({ code: typeof err.code === 'number' ? err.code : err.code === 'ENOENT' ? 'missing' : 2, out: String(stdout || '') });
        });
    });
    return (async () => {
        // clamdscan (daemon, fast) first, then clamscan. Exit code 0 = clean, 1 = infected, 2 = error.
        for (const [cmd, args] of [['clamdscan', ['--no-summary', '--fdpass', file]], ['clamscan', ['--no-summary', '--infected', file]]]) {
            const r = await tryCmd(cmd, args);
            if (r.code === 0) return 'clean';
            if (r.code === 1) {
                const sig = (/:\s*(.+)\s+FOUND/.exec(r.out || '') || [])[1] || 'malware';
                throw fail(422, `The file was rejected by the malware scan (${sig}).`);
            }
        }
        if (AV_MODE === 'required') throw fail(503, 'Uploads are paused: the malware scanner is not available on the server. Ask IT to install or start ClamAV.');
        return 'not-scanned';
    })();
}

/** True when the file starts with these ASCII bytes. */
async function startsWith(file, magic) {
    const fh = await fsp.open(file, 'r');
    try {
        const b = Buffer.alloc(magic.length);
        await fh.read(b, 0, magic.length, 0);
        return b.toString('latin1') === magic;
    } finally { await fh.close(); }
}

/** True when the file starts like a real MP4/M4V (ftyp box) or WebM (EBML header). */
async function looksLikeVideo(file, ext) {
    const fh = await fsp.open(file, 'r');
    try {
        const b = Buffer.alloc(12);
        await fh.read(b, 0, 12, 0);
        if (ext === '.webm') return b.readUInt32BE(0) === 0x1A45DFA3;
        return b.toString('latin1', 4, 8) === 'ftyp';
    } finally { await fh.close(); }
}

// ------------------------------------------------------------------ schema
let ready = null;
function ensureSchema() {
    if (!ready) {
        ready = (async () => {
            await pool.query(`CREATE SCHEMA IF NOT EXISTS ${S}`);
            await pool.query(`CREATE TABLE IF NOT EXISTS ${S}.learner (
                id text PRIMARY KEY, name text NOT NULL, email text NOT NULL UNIQUE, phone text, org_id text, spoc_id text,
                status text NOT NULL DEFAULT 'active', join_date date NOT NULL DEFAULT CURRENT_DATE, source text NOT NULL DEFAULT 'admin',
                note text, created_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
                last_login timestamptz, logins int NOT NULL DEFAULT 0)`);
            await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS learner_phone_uq ON ${S}.learner (phone) WHERE phone IS NOT NULL AND phone <> ''`);
            await pool.query(`CREATE TABLE IF NOT EXISTS ${S}.otp (email text PRIMARY KEY, salt text NOT NULL, hash text NOT NULL,
                expires_at timestamptz NOT NULL, tries int NOT NULL DEFAULT 0, sent_at timestamptz NOT NULL DEFAULT now())`);
            await pool.query(`CREATE TABLE IF NOT EXISTS ${S}.module (
                id text PRIMARY KEY, title text NOT NULL, type text NOT NULL, version text, launch text NOT NULL, mastery numeric,
                size bigint NOT NULL DEFAULT 0, duration_min int, file_name text, rev int NOT NULL DEFAULT 1, no_skip boolean NOT NULL DEFAULT false,
                created_by text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`);
            await pool.query(`CREATE TABLE IF NOT EXISTS ${S}.course (
                id text PRIMARY KEY, title text NOT NULL, category text, description text, modules jsonb NOT NULL DEFAULT '[]',
                sequential boolean NOT NULL DEFAULT true, color text, created_by text, created_at timestamptz NOT NULL DEFAULT now(),
                updated_at timestamptz NOT NULL DEFAULT now())`);
            await pool.query(`CREATE TABLE IF NOT EXISTS ${S}.assignment (
                learner_id text NOT NULL, course_id text NOT NULL, due date, cycle text, auto boolean NOT NULL DEFAULT false,
                assigned_at timestamptz NOT NULL DEFAULT now(), assigned_by text, rem jsonb, PRIMARY KEY (learner_id, course_id))`);
            await pool.query(`CREATE INDEX IF NOT EXISTS assignment_course_idx ON ${S}.assignment (course_id)`);
            await pool.query(`CREATE TABLE IF NOT EXISTS ${S}.progress (
                learner_id text NOT NULL, module_id text NOT NULL, status text NOT NULL DEFAULT 'not_attempted',
                completion_status text, success_status text, score numeric, cmi jsonb NOT NULL DEFAULT '{}', total_sec int NOT NULL DEFAULT 0,
                launches int NOT NULL DEFAULT 0, first_launch timestamptz, last_launch timestamptz, last_access timestamptz,
                completed_at timestamptz, PRIMARY KEY (learner_id, module_id))`);
            await pool.query(`CREATE INDEX IF NOT EXISTS progress_module_idx ON ${S}.progress (module_id)`);
            await pool.query(`CREATE INDEX IF NOT EXISTS progress_access_idx ON ${S}.progress (last_access DESC)`);
            await pool.query(`CREATE TABLE IF NOT EXISTS ${S}.certificate (id text PRIMARY KEY, learner_id text NOT NULL, course_id text NOT NULL,
                issued_at timestamptz NOT NULL DEFAULT now(), score numeric, UNIQUE (learner_id, course_id))`);
            await pool.query(`CREATE TABLE IF NOT EXISTS ${S}.kv (key text PRIMARY KEY, value jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(), updated_by text)`);
            await pool.query(`CREATE TABLE IF NOT EXISTS ${S}.master (id text PRIMARY KEY, kind text NOT NULL, name text NOT NULL, data jsonb NOT NULL DEFAULT '{}',
                active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`);
            await pool.query(`CREATE UNIQUE INDEX IF NOT EXISTS master_kind_name_uq ON ${S}.master (kind, lower(name))`);
            await pool.query(`CREATE TABLE IF NOT EXISTS ${S}.outbox (id bigserial PRIMARY KEY, to_addr text, cc text, subject text, kind text, status text,
                error text, learner_id text, course_id text, created_at timestamptz NOT NULL DEFAULT now())`);
            await pool.query(`CREATE INDEX IF NOT EXISTS outbox_at_idx ON ${S}.outbox (created_at DESC)`);
            await pool.query(`CREATE TABLE IF NOT EXISTS ${S}.audit (id bigserial PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(), actor text, action text NOT NULL,
                target text, detail jsonb)`);
            await pool.query(`CREATE INDEX IF NOT EXISTS audit_at_idx ON ${S}.audit (at DESC)`);
            // pro: native lessons / quizzes, course covers + catalog, quiz attempts, ratings, announcements, activity
            await pool.query(`ALTER TABLE ${S}.module ADD COLUMN IF NOT EXISTS description text`);
            await pool.query(`ALTER TABLE ${S}.module ADD COLUMN IF NOT EXISTS content jsonb`);
            await pool.query(`ALTER TABLE ${S}.course ADD COLUMN IF NOT EXISTS cover text`);
            await pool.query(`ALTER TABLE ${S}.course ADD COLUMN IF NOT EXISTS cover_rev int NOT NULL DEFAULT 0`);
            await pool.query(`ALTER TABLE ${S}.course ADD COLUMN IF NOT EXISTS catalog boolean NOT NULL DEFAULT false`);
            await pool.query(`ALTER TABLE ${S}.course ADD COLUMN IF NOT EXISTS objectives jsonb NOT NULL DEFAULT '[]'`);
            await pool.query(`ALTER TABLE ${S}.course ADD COLUMN IF NOT EXISTS level text`);
            await pool.query(`CREATE TABLE IF NOT EXISTS ${S}.quiz_attempt (id bigserial PRIMARY KEY, learner_id text NOT NULL, module_id text NOT NULL,
                course_id text, at timestamptz NOT NULL DEFAULT now(), score numeric NOT NULL, passed boolean NOT NULL, answers jsonb NOT NULL DEFAULT '{}', sec int NOT NULL DEFAULT 0)`);
            await pool.query(`CREATE INDEX IF NOT EXISTS quiz_attempt_lm_idx ON ${S}.quiz_attempt (learner_id, module_id)`);
            await pool.query(`CREATE INDEX IF NOT EXISTS quiz_attempt_module_idx ON ${S}.quiz_attempt (module_id)`);
            await pool.query(`CREATE TABLE IF NOT EXISTS ${S}.rating (learner_id text NOT NULL, course_id text NOT NULL, stars int NOT NULL, comment text,
                at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (learner_id, course_id))`);
            await pool.query(`CREATE TABLE IF NOT EXISTS ${S}.announcement (id text PRIMARY KEY, title text NOT NULL, body text NOT NULL, tone text NOT NULL DEFAULT 'info',
                pinned boolean NOT NULL DEFAULT false, starts_on date, ends_on date, org_ids jsonb NOT NULL DEFAULT '[]',
                created_at timestamptz NOT NULL DEFAULT now(), created_by text)`);
            await pool.query(`CREATE TABLE IF NOT EXISTS ${S}.activity (id bigserial PRIMARY KEY, learner_id text NOT NULL, at timestamptz NOT NULL DEFAULT now(),
                kind text NOT NULL, course_id text, module_id text)`);
            await pool.query(`CREATE INDEX IF NOT EXISTS activity_at_idx ON ${S}.activity (at)`);
            await pool.query(`CREATE INDEX IF NOT EXISTS activity_learner_idx ON ${S}.activity (learner_id, at)`);
            await fsp.mkdir(path.join(CONTENT_DIR, 'covers'), { recursive: true });
            await fsp.mkdir(CONTENT_DIR, { recursive: true });
            await fsp.mkdir(UPLOAD_DIR, { recursive: true });
        })().catch((e) => { ready = null; throw e; });
    }
    return ready;
}

async function audit(actor, action, target, detail) {
    try { await pool.query(`INSERT INTO ${S}.audit (actor, action, target, detail) VALUES ($1,$2,$3,$4)`, [actor, action, target || null, JSON.stringify(detail || {})]); }
    catch (e) { console.error('[partner-academy] audit', e.message); }
}

async function getConfig() {
    const { rows } = await pool.query(`SELECT value FROM ${S}.kv WHERE key = 'config'`);
    const v = rows[0]?.value || {};
    return { ...DEFAULT_CONFIG, ...v, annual: { ...DEFAULT_CONFIG.annual, ...(v.annual || {}) } };
}
const portalUrl = (cfg) => (cfg.portalUrl && /^https:\/\//.test(cfg.portalUrl) ? cfg.portalUrl : PORTAL_URL);

async function getMaster() {
    const { rows } = await pool.query(`SELECT id, kind, name, data, active FROM ${S}.master ORDER BY kind, lower(name)`);
    const out = { dept: [], spoc: [], ptype: [], org: [] };
    for (const r of rows) out[r.kind]?.push({ id: r.id, name: r.name, active: r.active, ...(r.data || {}) });
    return out;
}

/** Writes one message to the outbox and sends it. Never throws. */
async function sendMail({ to, cc = [], subject, heading, paragraphs, code, button, kind, learnerId = null, courseId = null }) {
    const cfg = await getConfig().catch(() => DEFAULT_CONFIG);
    const html = mail.layout({ portal: cfg.portalName, heading, paragraphs, code, button, footer: `${cfg.orgName} · ${cfg.portalName}. This is an automated message; please do not reply.` });
    const r = await mail.send({ to, cc, subject, html });
    try {
        await pool.query(`INSERT INTO ${S}.outbox (to_addr, cc, subject, kind, status, error, learner_id, course_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
            [String(to), (cc || []).join(', ') || null, subject, kind, r.status, r.error, learnerId, courseId]);
    } catch (e) { console.error('[partner-academy] outbox', e.message); }
    return r;
}

// ------------------------------------------------------------------ admin access
function hubEmail(req) {
    const m = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
    if (!m || !JWT_SECRET) return '';
    try {
        const p = jwt.verify(m[1].trim(), JWT_SECRET, { algorithms: ['HS256'] });
        return p && !p.purpose ? core.normEmail(p.email) : '';
    } catch { return ''; }
}

async function adminRole(email) {
    const [grant, user] = await Promise.all([
        pool.query('SELECT role FROM emami_apps.authorized_user_apps WHERE email = $1 AND app_id = $2', [email, APP_ID]),
        pool.query('SELECT is_active, access_level FROM emami_apps.authorized_users WHERE email = $1', [email]),
    ]);
    const u = user.rows[0];
    if (!u || u.is_active === false) return '';
    if (u.access_level === 'Super Admin') return 'Super Admin';
    const role = String(grant.rows[0]?.role || '');
    return ROLES.includes(role) ? role : role ? 'View' : '';
}

/** Route guard: runs check(req) (which may throw fail(...)) and then the route, or answers the error as JSON. */
const gate = (check) => async (req, res, next) => {
    try {
        await ensureSchema();
        await check(req);
        next();
    } catch (e) {
        const status = e.status && e.status >= 400 && e.status < 600 ? e.status : 500;
        if (status >= 500) console.error(`[partner-academy] access check ${req.method} failed: ${e.message}`);
        res.status(status).json({ error: status === 500 ? 'Could not verify your access.' : e.message });
    }
};

const adminGate = gate(async (req) => {
    const email = hubEmail(req);
    if (!email) throw fail(401, 'Your Emami Apps session has expired or is missing. Please sign in again.');
    const role = await adminRole(email);
    if (!role) throw fail(403, 'You do not have admin access to Emami Partner Academy. Ask an Emami Apps admin for it in Admin Center.');
    req.actor = email;
    req.role = role;
    req.canEdit = role !== 'View';
    req.isSuper = role === 'Super Admin';
});
const editor = (req, res, next) => (req.canEdit ? next() : res.status(403).json({ error: 'Your Partner Academy role is View: you can look, not change.' }));
const superOnly = (req, res, next) => (req.isSuper ? next() : res.status(403).json({ error: 'Only a Super Admin can change master data.' }));

// ------------------------------------------------------------------ learner access
function learnerToken(learner, viewAs) {
    return jwt.sign({ p: 'pa-learner', lid: learner.id, email: learner.email, ...(viewAs ? { va: viewAs } : {}) }, PA_KEY, { algorithm: 'HS256', expiresIn: viewAs ? '1h' : '8h' });
}
const learnerGate = gate(async (req) => {
    const m = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
    if (!m || !PA_KEY) throw fail(401, 'Please sign in.');
    let p;
    try { p = jwt.verify(m[1].trim(), PA_KEY, { algorithms: ['HS256'] }); } catch { throw fail(401, 'Your session has ended. Please sign in again.'); }
    if (p.p !== 'pa-learner' || !p.lid) throw fail(401, 'Please sign in.');
    const { rows } = await pool.query(`SELECT *, to_char(join_date, 'YYYY-MM-DD') AS join_ymd FROM ${S}.learner WHERE id = $1`, [p.lid]);
    const l = rows[0];
    if (!l || (l.status !== 'active' && !p.va)) throw fail(401, 'Your access is not active. Contact your Emami contact.');
    req.learner = l;
    req.viewAs = p.va || null;
    req.actor = p.va ? `${p.va} (view as ${l.email})` : l.email;
});

// ------------------------------------------------------------------ data loaders
async function loadCatalog() {
    const [c, m] = await Promise.all([
        pool.query(`SELECT * FROM ${S}.course ORDER BY lower(title)`),
        pool.query(`SELECT * FROM ${S}.module ORDER BY lower(title)`),
    ]);
    const modules = new Map(m.rows.map((r) => [r.id, r]));
    const courses = new Map(c.rows.map((r) => [r.id, { ...r, modules: (r.modules || []).filter((id) => modules.has(id)) }]));
    return { courses, modules };
}

/** progress rows for some learners (or all) -> Map(learnerId -> { moduleId: row }) */
async function loadProgress(learnerIds) {
    const q = learnerIds
        ? await pool.query(`SELECT learner_id, module_id, status, score, total_sec, launches, first_launch, last_access, completed_at FROM ${S}.progress WHERE learner_id = ANY($1)`, [learnerIds])
        : await pool.query(`SELECT learner_id, module_id, status, score, total_sec, launches, first_launch, last_access, completed_at FROM ${S}.progress`);
    const out = new Map();
    for (const r of q.rows) {
        if (!out.has(r.learner_id)) out.set(r.learner_id, {});
        out.get(r.learner_id)[r.module_id] = r;
    }
    return out;
}

const ymd = (d) => (d ? String(d).slice(0, 10) : null);

/** Every assignment with its roll-up (admin reports, dashboard, reminders). */
async function assignmentRows(filter = {}) {
    const where = [];
    const params = [];
    if (filter.learnerId) { params.push(filter.learnerId); where.push(`a.learner_id = $${params.length}`); }
    if (filter.courseId) { params.push(filter.courseId); where.push(`a.course_id = $${params.length}`); }
    const { rows } = await pool.query(
        `SELECT a.learner_id, a.course_id, to_char(a.due, 'YYYY-MM-DD') AS due, a.cycle, a.auto, a.assigned_at, a.assigned_by, a.rem,
                l.name, l.email, l.phone, l.org_id, l.spoc_id, l.status AS learner_status, to_char(l.join_date, 'YYYY-MM-DD') AS join_date,
                c.id AS cert_id, c.issued_at AS cert_at
           FROM ${S}.assignment a JOIN ${S}.learner l ON l.id = a.learner_id
           LEFT JOIN ${S}.certificate c ON c.learner_id = a.learner_id AND c.course_id = a.course_id
          ${where.length ? `WHERE ${where.join(' AND ')}` : ''}`, params);
    const { courses } = await loadCatalog();
    const progress = await loadProgress(filter.learnerId ? [filter.learnerId] : null);
    const today = core.todayIst();
    const out = [];
    for (const r of rows) {
        const course = courses.get(r.course_id);
        if (!course) continue;
        const roll = core.rollup(course.modules, progress.get(r.learner_id) || {});
        const due = ymd(r.due);
        const ds = core.dueState(due, roll.status, today);
        out.push({
            learnerId: r.learner_id, courseId: r.course_id, due, cycle: r.cycle, auto: r.auto, assignedAt: r.assigned_at, assignedBy: r.assigned_by,
            rem: r.rem, name: r.name, email: r.email, phone: r.phone, orgId: r.org_id, spocId: r.spoc_id, learnerStatus: r.learner_status,
            joinDate: ymd(r.join_date), certId: r.cert_id, certAt: r.cert_at, ...roll, ...ds,
        });
    }
    return out;
}

// ------------------------------------------------------------------ certificates
function certId() {
    const y = core.todayIst().slice(2, 4);
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (const b of crypto.randomBytes(8)) s += alphabet[b % alphabet.length];
    return `EPA-${y}-${s}`;
}

/** Issue certificates for every assigned course of this learner that is now complete. Returns newly completed course ids. */
async function issueCertificates(learnerId, onlyModuleId = null) {
    const { courses } = await loadCatalog();
    const { rows: asg } = await pool.query(`SELECT course_id FROM ${S}.assignment WHERE learner_id = $1`, [learnerId]);
    const { rows: certs } = await pool.query(`SELECT course_id FROM ${S}.certificate WHERE learner_id = $1`, [learnerId]);
    const have = new Set(certs.map((r) => r.course_id));
    const progress = (await loadProgress([learnerId])).get(learnerId) || {};
    const fresh = [];
    for (const { course_id: cid } of asg) {
        const c = courses.get(cid);
        if (!c || have.has(cid) || !c.modules.length) continue;
        if (onlyModuleId && !c.modules.includes(onlyModuleId)) continue;
        const roll = core.rollup(c.modules, progress);
        if (!core.courseDone(roll.status)) continue;
        const r = await pool.query(`INSERT INTO ${S}.certificate (id, learner_id, course_id, score) VALUES ($1,$2,$3,$4) ON CONFLICT (learner_id, course_id) DO NOTHING RETURNING id`, [certId(), learnerId, cid, roll.score]);
        if (r.rows.length) fresh.push(c);
    }
    return fresh;
}


// ------------------------------------------------------------------ activity, finished modules, gamification
/** One learning event (sign-in, launch, completion, quiz, enrol) for streaks, the activity heatmap and analytics. Never throws. */
async function logActivity(learnerId, kind, courseId = null, moduleId = null) {
    if (!learnerId) return;
    try { await pool.query(`INSERT INTO ${S}.activity (learner_id, kind, course_id, module_id) VALUES ($1,$2,$3,$4)`, [learnerId, kind, courseId, moduleId]); }
    catch (e) { console.error('[partner-academy] activity', e.message); }
}

/** A module of this learner has just become completed/passed: activity, certificates and completion emails. Returns finished course titles. */
async function moduleFinished(learnerId, moduleId, courseId = null) {
    gameCache = null;
    await logActivity(learnerId, 'complete', courseId, moduleId);
    const fresh = await issueCertificates(learnerId, moduleId);
    if (fresh.length) {
        const cfg = await getConfig();
        const { rows: l } = await pool.query(`SELECT id, name, email FROM ${S}.learner WHERE id = $1`, [learnerId]);
        for (const c of fresh) {
            if (!l[0]) break;
            sendMail({
                to: l[0].email, kind: 'completed', learnerId, courseId: c.id,
                subject: `Congratulations: you completed ${c.title}`,
                heading: 'Course completed',
                paragraphs: [`Dear ${l[0].name},`, `You have completed "${c.title}". Your certificate is ready to download on My Learning.`],
                button: { label: 'Download certificate', url: portalUrl(cfg) },
            }).catch(() => {});
        }
    }
    return fresh.map((c) => c.title);
}

const isoOrNull = (t) => (t ? new Date(t).toISOString() : null);
let gameCache = null; // { at, data }: XP / ranks of every active learner, rebuilt at most every 30 s or after a completion

/** Gamification for every active learner: { byId: Map(id -> stats), list (xp desc), rank: Map, orgRank: Map, orgSize: Map, total }. */
async function allGames() {
    if (gameCache && gameCache.at > Date.now() - 30000) return gameCache.data;
    const today = core.todayIst();
    const [rows, progress, catalog, learners, days] = await Promise.all([
        assignmentRows(), loadProgress(null), loadCatalog(),
        pool.query(`SELECT id, name, org_id FROM ${S}.learner WHERE status = 'active'`),
        pool.query(`SELECT learner_id, array_agg(DISTINCT to_char(at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD')) AS days
                      FROM ${S}.activity WHERE at > now() - interval '400 days' GROUP BY learner_id`),
    ]);
    const rowsBy = new Map();
    for (const r of rows) { if (!rowsBy.has(r.learnerId)) rowsBy.set(r.learnerId, []); rowsBy.get(r.learnerId).push(r); }
    const daysBy = new Map(days.rows.map((r) => [r.learner_id, r.days || []]));
    const byId = new Map();
    for (const l of learners.rows) {
        const prog = Object.values(progress.get(l.id) || {}).map((p) => ({
            status: p.status, score: p.score === null || p.score === undefined ? null : Number(p.score),
            type: catalog.modules.get(p.module_id)?.type || null, completedAt: isoOrNull(p.completed_at),
        }));
        const courses = (rowsBy.get(l.id) || []).map((r) => ({ done: core.courseDone(r.status), completedAt: isoOrNull(r.completedAt), due: r.due, assignedAt: isoOrNull(r.assignedAt), cycle: r.cycle }));
        const d = daysBy.get(l.id) || [];
        byId.set(l.id, { id: l.id, name: l.name, orgId: l.org_id, days: d, ...core.gameStats({ progress: prog, courses, days: d, today }) });
    }
    const list = [...byId.values()].sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name));
    const rank = core.ranks(list);
    const orgRank = new Map();
    const orgSize = new Map();
    const byOrg = new Map();
    for (const x of list) { const k = x.orgId || '-'; if (!byOrg.has(k)) byOrg.set(k, []); byOrg.get(k).push(x); }
    for (const [k, xs] of byOrg) { orgSize.set(k, xs.length); for (const [id, r] of core.ranks(xs)) orgRank.set(id, r); }
    const data = { byId, list, rank, orgRank, orgSize, total: list.length };
    gameCache = { at: Date.now(), data };
    return data;
}

/** The course + module a learner is opening, after the assignment and in-order checks. */
async function learnerModule(l, courseId, moduleId) {
    const { courses, modules } = await loadCatalog();
    const c = courses.get(courseId);
    if (!c || !c.modules.includes(moduleId)) throw fail(404, 'This module is not part of the course.');
    const a = await pool.query(`SELECT 1 FROM ${S}.assignment WHERE learner_id = $1 AND course_id = $2`, [l.id, courseId]);
    if (!a.rows[0]) throw fail(403, 'This course is not assigned to you.');
    const prog = (await loadProgress([l.id])).get(l.id) || {};
    if (core.lockedModules(c, prog).has(moduleId)) throw fail(403, 'Finish the modules before this one first: this course is done in order.');
    return { c, m: modules.get(moduleId), prog };
}

/** Count a launch (first launch makes the module "incomplete") and log it. */
async function recordLaunch(learnerId, courseId, moduleId) {
    await pool.query(
        `INSERT INTO ${S}.progress (learner_id, module_id, status, launches, first_launch, last_launch, last_access) VALUES ($1,$2,'incomplete',1,now(),now(),now())
         ON CONFLICT (learner_id, module_id) DO UPDATE SET launches = ${S}.progress.launches + 1, last_launch = now(), last_access = now(),
           first_launch = COALESCE(${S}.progress.first_launch, now()), status = CASE WHEN ${S}.progress.status = 'not_attempted' THEN 'incomplete' ELSE ${S}.progress.status END`,
        [learnerId, moduleId]);
    await logActivity(learnerId, 'launch', courseId, moduleId);
}

/** Course ratings: Map(courseId -> { avg, n }). */
async function ratingMap() {
    const { rows } = await pool.query(`SELECT course_id, round(avg(stars)::numeric, 1)::float AS avg, count(*)::int AS n FROM ${S}.rating GROUP BY course_id`);
    return new Map(rows.map((r) => [r.course_id, { avg: Number(r.avg), n: r.n }]));
}
const coverPath = (c) => (c.cover ? `/public/cover/${encodeURIComponent(c.id)}?v=${c.cover_rev || 0}` : null);
const objectivesOf = (c) => (Array.isArray(c.objectives) ? c.objectives.map(String) : []);

// ------------------------------------------------------------------ annual cycle / assignment helpers
async function assign(learnerIds, courseId, due, actor, opts = {}) {
    if (!learnerIds.length) return 0;
    const r = await pool.query(
        `INSERT INTO ${S}.assignment (learner_id, course_id, due, cycle, auto, assigned_by)
         SELECT x, $2, $3, $4, $5, $6 FROM unnest($1::text[]) AS x
         ON CONFLICT (learner_id, course_id) DO ${opts.updateDue ? 'UPDATE SET due = EXCLUDED.due, cycle = COALESCE(EXCLUDED.cycle, assignment.cycle), auto = assignment.auto OR EXCLUDED.auto' : 'NOTHING'}
         RETURNING learner_id, (xmax = 0) AS inserted`,
        [learnerIds, courseId, due || null, opts.cycle || null, !!opts.auto, actor]);
    const inserted = r.rows.filter((x) => x.inserted).map((x) => x.learner_id);
    if (inserted.length && opts.notify !== false) notifyAssigned(inserted, courseId, due).catch((e) => console.error('[partner-academy] notify', e.message));
    return inserted.length;
}

async function notifyAssigned(learnerIds, courseId, due) {
    const cfg = await getConfig();
    if (!cfg.notifyOnAssign) return;
    const { rows: c } = await pool.query(`SELECT title FROM ${S}.course WHERE id = $1`, [courseId]);
    const { rows: ls } = await pool.query(`SELECT id, name, email FROM ${S}.learner WHERE id = ANY($1) AND status = 'active'`, [learnerIds]);
    for (const l of ls) {
        await sendMail({
            to: l.email, kind: 'assigned', learnerId: l.id, courseId,
            subject: `New training assigned: ${c[0]?.title || 'course'}`,
            heading: `New training: ${c[0]?.title || ''}`,
            paragraphs: [`Dear ${l.name},`, `The course "${c[0]?.title || ''}" has been assigned to you on ${cfg.portalName}.${due ? ` Please complete it by ${fmtDate(due)}.` : ''}`, 'Sign in with your official email ID. You will receive a one-time code; no password is needed.'],
            button: { label: 'Open the Academy', url: portalUrl(cfg) },
        });
    }
}

const fmtDate = (ymdStr) => {
    if (!core.isYmd(ymdStr)) return ymdStr || '';
    const d = new Date(`${ymdStr}T00:00:00Z`);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
};

/** Enrol learners in the annual cycle's courses (all active learners when learnerIds is null). */
async function enrollAnnual(learnerIds, actor, onlyCourseIds = null) {
    const cfg = await getConfig();
    const a = cfg.annual || {};
    if (!a.on || !Array.isArray(a.courses) || !a.courses.length) return 0;
    const { rows: ls } = learnerIds
        ? await pool.query(`SELECT id, to_char(join_date, 'YYYY-MM-DD') AS join_date FROM ${S}.learner WHERE id = ANY($1) AND status = 'active'`, [learnerIds])
        : await pool.query(`SELECT id, to_char(join_date, 'YYYY-MM-DD') AS join_date FROM ${S}.learner WHERE status = 'active'`);
    let n = 0;
    for (const ac of a.courses) {
        if (onlyCourseIds && !onlyCourseIds.includes(ac.courseId)) continue;
        // group learners by their own due date (new joiners get newJoinerDays from the date they were added)
        const byDue = new Map();
        for (const l of ls) {
            const due = core.annualDue(ac.due, ymd(l.join_date), a.newJoinerDays);
            if (!byDue.has(due)) byDue.set(due, []);
            byDue.get(due).push(l.id);
        }
        for (const [due, ids] of byDue) n += await assign(ids, ac.courseId, due, actor, { cycle: a.name, auto: true });
    }
    return n;
}

// ------------------------------------------------------------------ reminders
async function runReminders({ actor = 'system', manual = false, keys = null } = {}) {
    const cfg = await getConfig();
    if (!manual && !cfg.remOn) return { sent: 0, skipped: 0, failed: 0, checked: 0 };
    const rows = await assignmentRows();
    const master = await getMaster();
    const spocs = new Map(master.spoc.map((s) => [s.id, s]));
    const { courses } = await loadCatalog();
    const today = core.todayIst();
    const out = { sent: 0, skipped: 0, failed: 0, checked: 0 };
    for (const a of rows) {
        if (keys && !keys.has(`${a.learnerId}__${a.courseId}`)) continue;
        out.checked += 1;
        let kind;
        if (manual) {
            if (core.courseDone(a.status) || a.learnerStatus !== 'active') continue;
            kind = a.overdue ? 'overdue' : 'before';
        } else {
            kind = core.remindKind(a, a.status, a.learnerStatus === 'active', cfg, today);
        }
        if (!kind) continue;
        const course = courses.get(a.courseId);
        const spoc = spocs.get(a.spocId);
        const overdueDays = a.due ? -core.daysBetween(today, a.due) : 0;
        const r = await sendMail({
            to: a.email,
            cc: kind === 'overdue' && cfg.remCc && spoc?.email ? [spoc.email] : [],
            kind: `reminder-${kind}${manual ? '-manual' : ''}`, learnerId: a.learnerId, courseId: a.courseId,
            subject: kind === 'overdue' ? `Overdue: ${course.title}` : `Reminder: ${course.title}${a.due ? ` is due on ${fmtDate(a.due)}` : ''}`,
            heading: kind === 'overdue' ? `${course.title} is overdue` : `${course.title} is due soon`,
            paragraphs: [
                `Dear ${a.name},`,
                kind === 'overdue'
                    ? `The course "${course.title}" was due on ${fmtDate(a.due)} (${overdueDays} day${overdueDays === 1 ? '' : 's'} ago). The course is still open: please complete it as soon as possible.`
                    : `This is a reminder to complete "${course.title}"${a.due ? ` by ${fmtDate(a.due)}` : ''}. You have completed ${a.done} of ${a.total} module${a.total === 1 ? '' : 's'}.`,
                'Sign in with your official email ID; a one-time code will be emailed to you.',
            ],
            button: { label: 'Continue learning', url: portalUrl(cfg) },
        });
        if (r.status === 'sent' || r.status === 'skipped') {
            // a skipped mail (no mailbox yet) still counts, so the outbox does not fill with the same reminder every day
            const rem = core.nextRem(a, kind, today, manual);
            await pool.query(`UPDATE ${S}.assignment SET rem = $3 WHERE learner_id = $1 AND course_id = $2`, [a.learnerId, a.courseId, JSON.stringify(rem)]);
        }
        out[r.status === 'sent' ? 'sent' : r.status === 'skipped' ? 'skipped' : 'failed'] += 1;
    }
    if (out.sent + out.failed + out.skipped) await audit(actor, manual ? 'reminders.manual' : 'reminders.auto', null, out);
    return out;
}

// daily reminder job: after 08:00 IST, once a day across every server process sharing this database
if (process.env.PA_REMINDER_JOB !== 'off') {
    setInterval(async () => {
        try {
            const now = new Date(Date.now() + 5.5 * 3600 * 1000);
            if (now.getUTCHours() < 8) return;
            await ensureSchema();
            const today = core.todayIst();
            const { rows } = await pool.query(
                `INSERT INTO ${S}.kv (key, value) VALUES ('reminder_run', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
                 WHERE ${S}.kv.value->>'date' IS DISTINCT FROM $2 RETURNING key`, [JSON.stringify({ date: today }), today]);
            if (!rows.length) return;
            const r = await runReminders({ actor: 'daily job' });
            console.log(`[partner-academy] daily reminders: checked=${r.checked} sent=${r.sent} skipped=${r.skipped} failed=${r.failed}`);
        } catch (e) { console.error('[partner-academy] daily reminders', e.message); }
    }, 20 * 60 * 1000).unref();
}

// ================================================================== PUBLIC
router.get('/public/config', wrap(async (req, res) => {
    const cfg = await getConfig();
    let orgs = []; let spocs = [];
    if (cfg.selfReg !== 'off') {
        const m = await getMaster();
        orgs = m.org.filter((o) => o.active).map((o) => ({ id: o.id, name: o.name, domains: o.domains || [] }));
        spocs = m.spoc.filter((s) => s.active).map((s) => ({ id: s.id, name: s.name, dept: (m.dept.find((d) => d.id === s.deptId) || {}).name || '' }));
    }
    res.json({
        portalName: cfg.portalName, orgName: cfg.orgName, tagline: cfg.tagline, signInHelp: cfg.signInHelp, selfReg: cfg.selfReg,
        privacyNotice: cfg.privacyNotice, orgs, spocs, testMode: OTP_TEST_MODE && !mail.configured(),
    });
}));

router.post('/auth/request-code', wrap(async (req, res) => {
    const email = core.normEmail(req.body?.email);
    const ip = ipOf(req);
    if (limited(`ip:${ip}`, 30, 15 * 60 * 1000)) throw fail(429, 'Too many attempts from this network. Please wait 15 minutes.');
    const bad = core.emailRule(email, null);
    if (bad) throw fail(400, bad);
    if (!PA_KEY) throw fail(503, 'Sign-in is not configured on the server yet. Please contact Emami IT.');
    if (limited(`code:${email}`, 6, 15 * 60 * 1000)) throw fail(429, 'Too many codes requested for this email ID. Please wait 15 minutes.');
    const { rows } = await pool.query(`SELECT l.*, m.data AS org_data, m.name AS org_name FROM ${S}.learner l LEFT JOIN ${S}.master m ON m.id = l.org_id WHERE l.email = $1`, [email]);
    const l = rows[0];
    const generic = { ok: true, message: `If ${email} is registered and active, a 6-digit code has been sent to it. It is valid for 10 minutes.` };
    if (!l) return res.json({ ...generic, hint: 'unknown' });
    if (l.status === 'pending') throw fail(403, 'Your registration is waiting for approval by Emami. You will get an email when it is approved.');
    if (l.status !== 'active') return res.json(generic);
    const orgRule = core.emailRule(email, l.org_id ? { name: l.org_name, domains: l.org_data?.domains } : null);
    if (orgRule) throw fail(403, orgRule);
    const prev = await pool.query(`SELECT sent_at FROM ${S}.otp WHERE email = $1`, [email]);
    if (prev.rows[0] && Date.now() - new Date(prev.rows[0].sent_at).getTime() < 30 * 1000) throw fail(429, 'Please wait 30 seconds before asking for a new code.');
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.createHmac('sha256', PA_KEY).update(`${salt}:${email}:${code}`).digest('hex');
    // a new code replaces (cancels) the older one
    await pool.query(`INSERT INTO ${S}.otp (email, salt, hash, expires_at, tries, sent_at) VALUES ($1,$2,$3, now() + interval '10 minutes', 0, now())
        ON CONFLICT (email) DO UPDATE SET salt = EXCLUDED.salt, hash = EXCLUDED.hash, expires_at = EXCLUDED.expires_at, tries = 0, sent_at = now()`, [email, salt, hash]);
    const cfg = await getConfig();
    const r = await sendMail({
        to: email, kind: 'login-code', learnerId: l.id,
        subject: `${code} is your ${cfg.portalName} sign-in code`,
        heading: 'Your sign-in code',
        paragraphs: [`Dear ${l.name},`, `Use this code to sign in to ${cfg.portalName}. It is valid for 10 minutes and can be used once.`],
        code,
        footer: undefined,
    });
    const out = { ...generic };
    if (r.status !== 'sent' && OTP_TEST_MODE) { out.testCode = code; out.message = 'Test mode: email is not connected yet, so the code is shown here.'; }
    else if (r.status === 'failed') console.error('[partner-academy] login code mail failed:', r.error);
    res.json(out);
}));

router.post('/auth/verify', wrap(async (req, res) => {
    const email = core.normEmail(req.body?.email);
    const code = String(req.body?.code || '').replace(/\D/g, '');
    if (limited(`vip:${ipOf(req)}`, 60, 15 * 60 * 1000)) throw fail(429, 'Too many attempts. Please wait 15 minutes.');
    if (!email || code.length !== 6 || !PA_KEY) throw fail(400, 'Enter the 6-digit code from the email.');
    const { rows } = await pool.query(`SELECT * FROM ${S}.otp WHERE email = $1`, [email]);
    const o = rows[0];
    if (!o || new Date(o.expires_at).getTime() < Date.now()) throw fail(401, 'The code has expired. Ask for a new code.');
    if (o.tries >= 5) throw fail(401, 'Too many wrong codes. Ask for a new code.');
    const hash = crypto.createHmac('sha256', PA_KEY).update(`${o.salt}:${email}:${code}`).digest('hex');
    if (!crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(o.hash))) {
        await pool.query(`UPDATE ${S}.otp SET tries = tries + 1 WHERE email = $1`, [email]);
        const left = 4 - o.tries;
        throw fail(401, left > 0 ? `That code is not right. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Too many wrong codes. Ask for a new code.');
    }
    await pool.query(`DELETE FROM ${S}.otp WHERE email = $1`, [email]);
    const { rows: ls } = await pool.query(`UPDATE ${S}.learner SET last_login = now(), logins = logins + 1 WHERE email = $1 AND status = 'active' RETURNING *`, [email]);
    if (!ls[0]) throw fail(403, 'Your access is not active. Contact your Emami contact.');
    await audit(email, 'learner.sign-in', ls[0].id, { ip: ipOf(req) });
    await logActivity(ls[0].id, 'login');
    res.json({ token: learnerToken(ls[0]), name: ls[0].name, email });
}));

router.post('/auth/register', wrap(async (req, res) => {
    if (limited(`reg:${ipOf(req)}`, 10, 60 * 60 * 1000)) throw fail(429, 'Too many registrations from this network. Please try later.');
    const cfg = await getConfig();
    if (cfg.selfReg === 'off') throw fail(403, 'Self-registration is turned off. Please ask your Emami contact to add you.');
    const b = req.body || {};
    if (!b.consent) throw fail(400, 'Please accept the privacy notice to register.');
    const m = await getMaster();
    const org = m.org.find((o) => o.id === b.orgId && o.active);
    if (!org) throw fail(400, 'Choose your organisation.');
    const spoc = b.spocId ? m.spoc.find((s) => s.id === b.spocId && s.active) : null;
    const v = validateLearner({ name: b.name, email: b.email, phone: b.phone }, org);
    if (v.error) throw fail(400, v.error);
    const exists = await pool.query(`SELECT status FROM ${S}.learner WHERE email = $1`, [v.email]);
    if (exists.rows[0]) throw fail(409, exists.rows[0].status === 'pending' ? 'You have already registered. Your request is waiting for approval.' : 'This email ID is already registered. Sign in instead.');
    if (v.phone) {
        const dup = await pool.query(`SELECT 1 FROM ${S}.learner WHERE phone = $1`, [v.phone]);
        if (dup.rows[0]) throw fail(409, 'This mobile number is already registered with another email ID.');
    }
    const status = cfg.selfReg === 'auto' ? 'active' : 'pending';
    const id = newId('L');
    await pool.query(`INSERT INTO ${S}.learner (id, name, email, phone, org_id, spoc_id, status, source, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,'self',$3)`,
        [id, v.name, v.email, v.phone || null, org.id, spoc?.id || null, status]);
    await audit(v.email, 'learner.self-register', id, { status, org: org.name });
    if (status === 'active') await enrollAnnual([id], 'self-registration');
    res.json({ ok: true, status, message: status === 'active' ? 'You are registered. Sign in with your email ID.' : 'Thank you. Your registration has been sent to Emami for approval. You will get an email when it is approved.' });
}));

router.get('/public/verify/:certId', wrap(async (req, res) => {
    if (limited(`ver:${ipOf(req)}`, 60, 15 * 60 * 1000)) throw fail(429, 'Too many checks. Please wait.');
    const id = String(req.params.certId || '').toUpperCase().slice(0, 40);
    const { rows } = await pool.query(
        `SELECT c.id, c.issued_at, c.score, l.name, co.title, m.name AS org FROM ${S}.certificate c JOIN ${S}.learner l ON l.id = c.learner_id
           JOIN ${S}.course co ON co.id = c.course_id LEFT JOIN ${S}.master m ON m.id = l.org_id WHERE c.id = $1`, [id]);
    if (!rows[0]) return res.json({ valid: false });
    const r = rows[0];
    res.json({ valid: true, id: r.id, name: r.name, course: r.title, organisation: r.org, issuedAt: r.issued_at });
}));

router.get('/public/cover/:id', wrap(async (req, res) => {
    const id = String(req.params.id || '');
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) throw fail(404, 'Not found.');
    const { rows } = await pool.query(`SELECT cover FROM ${S}.course WHERE id = $1`, [id]);
    const ext = rows[0]?.cover;
    if (!ext || !COVER_MIME[ext]) throw fail(404, 'Not found.');
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Cache-Control', 'public, max-age=86400');
    res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    res.type(COVER_MIME[ext]);
    await new Promise((resolve) => {
        res.sendFile(`${id}.${ext}`, { root: path.join(CONTENT_DIR, 'covers'), dotfiles: 'deny' }, (err) => {
            if (err && !res.headersSent) res.status(404).json({ error: 'Not found.' });
            resolve();
        });
    });
}));

// ================================================================== PLAYER (launch token in the path)
function launchToken({ learnerId, moduleId, rev, preview, debug }) {
    return jwt.sign({ p: 'pa-launch', l: learnerId || null, m: moduleId, r: rev, pv: !!preview, ...(preview && debug ? { dbg: 1 } : {}) }, PA_KEY, { algorithm: 'HS256', expiresIn: '6h' });
}
/** Where the browser opens a file-based module: the SCORM/video player page, or the PDF itself. */
function launchPath(m, learnerId, preview, debug) {
    const t = launchToken({ learnerId, moduleId: m.id, rev: m.rev, preview, debug });
    return m.type === 'pdf' ? `/content/${t}/f/document.pdf` : `/content/${t}/player`;
}
const moduleCache = new Map();
async function moduleById(id) {
    const hit = moduleCache.get(id);
    if (hit && hit.at > Date.now() - 30000) return hit.m;
    const { rows } = await pool.query(`SELECT * FROM ${S}.module WHERE id = $1`, [id]);
    moduleCache.set(id, { m: rows[0] || null, at: Date.now() });
    return rows[0] || null;
}
async function fromLaunch(token) {
    if (!PA_KEY) throw fail(503, 'The player is not configured.');
    let p;
    try { p = jwt.verify(String(token || ''), PA_KEY, { algorithms: ['HS256'] }); } catch { throw fail(401, 'This launch link has expired. Close the player and open the module again.'); }
    if (p.p !== 'pa-launch' || !p.m) throw fail(401, 'Invalid launch link.');
    const m = await moduleById(p.m);
    if (!m) throw fail(404, 'This module no longer exists.');
    if (Number(m.rev) !== Number(p.r)) throw fail(409, 'This module was updated. Close the player and open it again.');
    return { p, m };
}
const playerHeaders = (res) => {
    res.set('Content-Security-Policy', FRAME_ANCESTORS);
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'no-referrer');
};

router.get('/content/:token/player', wrap(async (req, res) => {
    await fromLaunch(req.params.token);
    playerHeaders(res);
    res.set('Cache-Control', 'no-store');
    res.type('html').send(PLAYER_HTML);
}));

function fmtTime12(sec) {
    const s = Math.max(0, Math.round(sec));
    return `${String(Math.floor(s / 3600)).padStart(4, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
router.get('/content/:token/state', wrap(async (req, res) => {
    const { p, m } = await fromLaunch(req.params.token);
    playerHeaders(res);
    res.set('Cache-Control', 'no-store');
    let learner = { id: 'preview', name: 'Preview' };
    let prog = null;
    if (p.l) {
        const { rows } = await pool.query(`SELECT id, name FROM ${S}.learner WHERE id = $1`, [p.l]);
        if (rows[0]) learner = rows[0];
        if (!p.pv) prog = (await pool.query(`SELECT * FROM ${S}.progress WHERE learner_id = $1 AND module_id = $2`, [p.l, m.id])).rows[0] || null;
    }
    const cmi = prog?.cmi || {};
    const parts = learner.name.trim().split(/\s+/);
    const name12 = parts.length > 1 ? `${parts[parts.length - 1]}, ${parts.slice(0, -1).join(' ')}` : learner.name;
    const cfg = await getConfig();
    res.json({
        type: m.type, version: m.version || '1.2', title: m.title, launch: m.launch, mastery: m.mastery === null ? null : Number(m.mastery),
        noSkip: !!m.no_skip && !p.pv, preview: !!p.pv, debug: !!(p.pv && p.dbg), learnerId: learner.id, learnerName: learner.name, learnerName12: name12,
        cmi, resume: !!(cmi['cmi.suspend_data'] || cmi['cmi.core.lesson_location'] || cmi['cmi.location'] || Number(cmi['video.pos'] || 0) > 0),
        totalTime12: fmtTime12(prog?.total_sec || 0), totalTime04: `PT${Math.round(prog?.total_sec || 0)}S`, videoDonePct: cfg.videoDonePct,
    });
}));

router.post('/content/:token/commit', wrap(async (req, res) => {
    const { p, m } = await fromLaunch(req.params.token);
    playerHeaders(res);
    if (p.pv || !p.l) return res.json({ status: 'preview' });
    let body = req.body;
    if (!body || typeof body !== 'object' || !Object.keys(body).length) {
        // sendBeacon posts text/plain, which the global JSON parser leaves alone
        const raw = await readRaw(req, 1024 * 1024);
        try { body = JSON.parse(raw.toString('utf8') || '{}'); } catch { throw fail(400, 'Bad progress data.'); }
    }
    const incoming = body?.cmi && typeof body.cmi === 'object' ? body.cmi : {};
    const keys = Object.keys(incoming);
    if (keys.length > 5000) throw fail(413, 'Too much progress data.');
    const sessionSec = Math.max(0, Math.min(4 * 3600, Math.round(Number(body?.sessionSec) || 0)));
    const { rows: lr } = await pool.query(`SELECT status FROM ${S}.learner WHERE id = $1`, [p.l]);
    if (!lr[0] || lr[0].status !== 'active') throw fail(403, 'Your access is not active.');
    const { rows } = await pool.query(`SELECT * FROM ${S}.progress WHERE learner_id = $1 AND module_id = $2`, [p.l, m.id]);
    const prev = rows[0] || null;
    const merged = { ...(prev?.cmi || {}) };
    for (const k of keys) {
        if (!/^(cmi|adl|video)\.[\w.]{1,200}$/.test(k)) continue;
        merged[k] = String(incoming[k] ?? '').slice(0, 64000);
    }
    if (JSON.stringify(merged).length > 768 * 1024) {
        for (const k of Object.keys(merged)) if (k.startsWith('cmi.interactions.')) delete merged[k];
    }
    const cfg = await getConfig();
    const st = core.statusFromCmi(m.type, m.version, merged, prev, m.mastery === null ? null : Number(m.mastery), Number(cfg.videoDonePct) || 95);
    const nowDone = core.moduleDone(st.status) && !core.moduleDone(prev?.status);
    await pool.query(
        `INSERT INTO ${S}.progress (learner_id, module_id, status, completion_status, success_status, score, cmi, total_sec, launches, first_launch, last_launch, last_access, completed_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,1,now(),now(),now(),$9)
         ON CONFLICT (learner_id, module_id) DO UPDATE SET status = EXCLUDED.status, completion_status = EXCLUDED.completion_status, success_status = EXCLUDED.success_status,
           score = EXCLUDED.score, cmi = EXCLUDED.cmi, total_sec = ${S}.progress.total_sec + $8, last_access = now(),
           completed_at = COALESCE(${S}.progress.completed_at, EXCLUDED.completed_at)`,
        [p.l, m.id, st.status, st.completion_status, st.success_status, st.score, JSON.stringify(merged), sessionSec, nowDone ? new Date() : null]);
    const courseDone = nowDone ? await moduleFinished(p.l, m.id) : [];
    res.json({ status: st.status, score: st.score, courseDone });
}));

router.get('/content/:token/f/*path', wrap(async (req, res) => {
    const { m } = await fromLaunch(req.params.token);
    const parts = Array.isArray(req.params.path) ? req.params.path : String(req.params.path || '').split('/');
    const rel = parts.join('/');
    if (!core.safeRel(rel) || parts.some((x) => x.startsWith('.'))) throw fail(404, 'Not found.');
    const root = path.join(CONTENT_DIR, m.id, String(m.rev));
    playerHeaders(res);
    res.set('Cache-Control', 'private, max-age=3600');
    await new Promise((resolve) => {
        const headers = /\.pdf$/i.test(rel) ? { 'Content-Type': 'application/pdf', 'Content-Disposition': 'inline; filename="document.pdf"' } : undefined;
        res.sendFile(rel, { root, dotfiles: 'deny', acceptRanges: true, headers }, (err) => {
            if (err && !res.headersSent) res.status(err.status === 404 || err.code === 'ENOENT' ? 404 : 500).json({ error: 'File not found in the course package.' });
            resolve();
        });
    });
}));

// ================================================================== LEARNER
router.get('/learner/me', learnerGate, wrap(async (req, res) => {
    const l = req.learner;
    await issueCertificates(l.id).catch(() => []);
    const today = core.todayIst();
    const [cfg, master, rows, catalog, progressMap, ratings, mine, anns, enrolled] = await Promise.all([
        getConfig(), getMaster(), assignmentRows({ learnerId: l.id }), loadCatalog(), loadProgress([l.id]), ratingMap(),
        pool.query(`SELECT course_id, stars, comment FROM ${S}.rating WHERE learner_id = $1`, [l.id]),
        pool.query(`SELECT id, title, body, tone, pinned, created_at, org_ids FROM ${S}.announcement
                     WHERE (starts_on IS NULL OR starts_on <= $1::date) AND (ends_on IS NULL OR ends_on >= $1::date)
                     ORDER BY pinned DESC, created_at DESC LIMIT 30`, [today]),
        pool.query(`SELECT course_id, count(*)::int AS n FROM ${S}.assignment GROUP BY course_id`),
    ]);
    const prog = progressMap.get(l.id) || {};
    const org = master.org.find((o) => o.id === l.org_id);
    const spoc = master.spoc.find((s) => s.id === l.spoc_id);
    const myRating = new Map(mine.rows.map((r) => [r.course_id, { stars: r.stars, comment: r.comment || '' }]));
    const courses = rows.map((a) => {
        const c = catalog.courses.get(a.courseId);
        const locked = core.lockedModules(c, prog);
        return {
            courseId: c.id, title: c.title, category: c.category, description: c.description, color: c.color, sequential: c.sequential,
            due: a.due, overdue: a.overdue, daysLeft: a.daysLeft, status: a.status, done: a.done, total: a.total, pct: a.pct, score: a.score,
            totalSec: a.totalSec, lastAccess: a.lastAccess, completedAt: a.completedAt, assignedAt: a.assignedAt, cycle: a.cycle,
            certificate: a.certId ? { id: a.certId, issuedAt: a.certAt } : null,
            cover: coverPath(c), objectives: objectivesOf(c), level: c.level || null, selfEnrolled: a.assignedBy === 'self',
            rating: ratings.get(c.id) || null, myRating: myRating.get(c.id) || null,
            modules: c.modules.map((mid) => {
                const m = catalog.modules.get(mid);
                const p = prog[mid];
                return { id: mid, title: m.title, type: m.type, description: m.description || null, durationMin: m.duration_min, status: p?.status || 'not_attempted', score: p?.score === null || p?.score === undefined ? null : Number(p.score), locked: locked.has(mid), lastAccess: p?.last_access || null, totalSec: p?.total_sec || 0 };
            }),
        };
    });
    const assigned = new Set(rows.map((r) => r.courseId));
    const enrolledBy = new Map(enrolled.rows.map((r) => [r.course_id, r.n]));
    const catalogList = !cfg.catalogOn ? [] : [...catalog.courses.values()].filter((c) => c.catalog && c.modules.length && !assigned.has(c.id)).map((c) => {
        const mods = c.modules.map((id) => catalog.modules.get(id));
        return {
            courseId: c.id, title: c.title, category: c.category, description: c.description, color: c.color, cover: coverPath(c), level: c.level || null,
            objectives: objectivesOf(c), durationMin: mods.reduce((n, m) => n + (m.duration_min || 0), 0),
            modules: mods.map((m) => ({ title: m.title, type: m.type, durationMin: m.duration_min })), rating: ratings.get(c.id) || null, enrolled: enrolledBy.get(c.id) || 0,
        };
    });
    const announcements = anns.rows
        .filter((a) => { const ids = Array.isArray(a.org_ids) ? a.org_ids : []; return !ids.length || (l.org_id && ids.includes(l.org_id)); })
        .slice(0, 10).map((a) => ({ id: a.id, title: a.title, body: a.body, tone: a.tone, pinned: a.pinned, at: a.created_at }));
    let game = null;
    let leaderboard = [];
    if (cfg.gamificationOn) {
        const g = await allGames();
        const me = g.byId.get(l.id);
        const since = core.addDays(today, -83);
        if (me) {
            game = {
                xp: me.xp, level: me.level, levelName: me.levelName, levelFloorXp: me.levelFloorXp, nextLevelXp: me.nextLevelXp,
                streak: me.streak, bestStreak: me.bestStreak, badges: me.badges,
                rank: { org: g.orgRank.get(l.id) || null, orgSize: g.orgSize.get(l.org_id || '-') || 0, overall: g.rank.get(l.id) || null, total: g.total },
                activeDays: me.days.filter((d) => d >= since).sort(),
            };
        } else {
            // view-as on an inactive learner: compute alone, unranked
            const st = core.gameStats({ progress: [], courses: [], days: [], today });
            game = { ...st, rank: { org: null, orgSize: 0, overall: null, total: g.total }, activeDays: [] };
            delete game.coursesDone;
        }
        if (cfg.leaderboardOn) {
            const orgName = new Map(master.org.map((o) => [o.id, o.name]));
            leaderboard = g.list.slice(0, 10).map((x) => ({ name: core.shortName(x.name), org: orgName.get(x.orgId) || '', xp: x.xp, me: x.id === l.id }));
        }
    }
    res.json({
        today,
        viewAs: req.viewAs,
        learner: { id: l.id, name: l.name, email: l.email, phone: l.phone, org: org?.name || '', ptype: org ? (master.ptype.find((t) => t.id === org.ptypeId)?.name || '') : '', joinDate: l.join_ymd, lastLogin: l.last_login },
        spoc: spoc ? { name: spoc.name, email: spoc.email || '', phone: spoc.phone || '', dept: master.dept.find((d) => d.id === spoc.deptId)?.name || '' } : null,
        config: { portalName: cfg.portalName, orgName: cfg.orgName, tagline: cfg.tagline, certNote: cfg.certNote, gamificationOn: !!cfg.gamificationOn, leaderboardOn: !!cfg.leaderboardOn, catalogOn: !!cfg.catalogOn },
        courses, catalog: catalogList, announcements, game, leaderboard,
    });
}));

router.post('/learner/launch', learnerGate, wrap(async (req, res) => {
    const l = req.learner;
    const courseId = String(req.body?.courseId || '');
    const moduleId = String(req.body?.moduleId || '');
    const { m } = await learnerModule(l, courseId, moduleId);
    if (m.type === 'lesson' || m.type === 'quiz') throw fail(400, 'Open this module from the course page.');
    const preview = !!req.viewAs;
    if (!preview) await recordLaunch(l.id, courseId, moduleId);
    res.json({ path: launchPath(m, l.id, preview), title: m.title, type: m.type, preview });
}));

/** Fisher-Yates with crypto randomness. */
function shuffled(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i -= 1) { const j = crypto.randomInt(0, i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
}

router.get('/learner/content', learnerGate, wrap(async (req, res) => {
    const l = req.learner;
    const courseId = String(req.query.courseId || '');
    const moduleId = String(req.query.moduleId || '');
    const { m } = await learnerModule(l, courseId, moduleId);
    const preview = !!req.viewAs;
    if (m.type !== 'lesson' && m.type !== 'quiz') throw fail(400, 'This module opens in the player.');
    if (!m.content) throw fail(404, 'This module has no content yet.');
    if (!preview) await recordLaunch(l.id, courseId, moduleId);
    if (m.type === 'lesson') return res.json({ type: 'lesson', title: m.title, blocks: m.content.blocks || [], preview });
    const q = m.content;
    const { rows } = await pool.query(`SELECT count(*)::int AS n, max(score)::float AS best FROM ${S}.quiz_attempt WHERE learner_id = $1 AND module_id = $2`, [l.id, moduleId]);
    const questions = (q.shuffle ? shuffled(q.questions) : q.questions).map((x) => ({
        id: x.id, type: x.type, text: x.text,
        options: (q.shuffle && x.type !== 'truefalse' ? shuffled(x.options) : x.options).map((o) => ({ id: o.id, text: o.text })),
    }));
    res.json({
        type: 'quiz', title: m.title, passMark: q.passMark, timeLimitMin: q.timeLimitMin ?? null, attemptsAllowed: q.attempts || 0,
        attemptsUsed: rows[0]?.n || 0, best: rows[0]?.best ?? null, showAnswers: q.showAnswers !== false, questions, preview,
    });
}));

router.post('/learner/complete', learnerGate, wrap(async (req, res) => {
    const l = req.learner;
    const courseId = String(req.body?.courseId || '');
    const moduleId = String(req.body?.moduleId || '');
    const { m, prog } = await learnerModule(l, courseId, moduleId);
    if (m.type !== 'lesson' && m.type !== 'pdf') throw fail(400, 'Only lessons and documents are marked complete this way.');
    if (req.viewAs) return res.json({ status: 'completed', courseDone: [], preview: true });
    const sec = Math.max(0, Math.min(4 * 3600, Math.round(Number(req.body?.sec) || 0)));
    const wasDone = core.moduleDone(prog[moduleId]?.status);
    await pool.query(
        `INSERT INTO ${S}.progress (learner_id, module_id, status, completion_status, total_sec, launches, first_launch, last_launch, last_access, completed_at)
         VALUES ($1,$2,'completed','completed',$3,1,now(),now(),now(),now())
         ON CONFLICT (learner_id, module_id) DO UPDATE SET
           status = CASE WHEN ${S}.progress.status IN ('passed','completed') THEN ${S}.progress.status ELSE 'completed' END,
           completion_status = 'completed', total_sec = ${S}.progress.total_sec + $3, last_access = now(),
           completed_at = COALESCE(${S}.progress.completed_at, now())`, [l.id, moduleId, sec]);
    const courseDone = wasDone ? [] : await moduleFinished(l.id, moduleId, courseId);
    res.json({ status: wasDone ? prog[moduleId].status : 'completed', courseDone, preview: false });
}));

router.post('/learner/quiz', learnerGate, wrap(async (req, res) => {
    const l = req.learner;
    const courseId = String(req.body?.courseId || '');
    const moduleId = String(req.body?.moduleId || '');
    const { m, prog } = await learnerModule(l, courseId, moduleId);
    if (m.type !== 'quiz' || !m.content) throw fail(400, 'This module is not a quiz.');
    const quiz = m.content;
    const preview = !!req.viewAs;
    const used = (await pool.query(`SELECT count(*)::int AS n FROM ${S}.quiz_attempt WHERE learner_id = $1 AND module_id = $2`, [l.id, moduleId])).rows[0].n;
    const allowed = quiz.attempts || 0;
    if (!preview && allowed && used >= allowed) throw fail(403, `You have used all ${allowed} attempt${allowed === 1 ? '' : 's'} for this quiz. Contact your Emami contact if you need another.`);
    const g = core.gradeQuiz(quiz, req.body?.answers);
    const sec = Math.max(0, Math.min(4 * 3600, Math.round(Number(req.body?.sec) || 0)));
    const usedNow = preview ? used : used + 1;
    const exhausted = allowed > 0 && usedNow >= allowed;
    // correct answers and explanations are revealed only once passed or out of attempts, so a retake is not just copying
    const reveal = g.passed || exhausted;
    const review = quiz.showAnswers !== false ? g.results.map((r) => {
        const q = quiz.questions.find((x) => x.id === r.id);
        return { id: r.id, correct: r.correct, correctIds: reveal ? q.correct : [], explanation: reveal ? q.explanation || '' : '' };
    }) : null;
    if (preview) return res.json({ score: g.score, passed: g.passed, status: g.passed ? 'passed' : 'failed', attemptsUsed: used, attemptsAllowed: allowed, passMark: quiz.passMark, review, courseDone: [], preview: true });
    const answers = Object.fromEntries(g.results.map((r) => [r.id, r.given]));
    await pool.query(`INSERT INTO ${S}.quiz_attempt (learner_id, module_id, course_id, score, passed, answers, sec) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [l.id, moduleId, courseId, g.score, g.passed, JSON.stringify(answers), sec]);
    await logActivity(l.id, 'quiz', courseId, moduleId);
    const prev = prog[moduleId] || null;
    const wasPassed = prev?.status === 'passed' || prev?.status === 'completed';
    const prevScore = prev?.score === null || prev?.score === undefined ? null : Number(prev.score);
    const status = wasPassed || g.passed ? 'passed' : 'failed';
    const score = prevScore === null ? g.score : Math.max(prevScore, g.score);
    await pool.query(
        `INSERT INTO ${S}.progress (learner_id, module_id, status, completion_status, success_status, score, total_sec, launches, first_launch, last_launch, last_access, completed_at)
         VALUES ($1,$2,$3,'completed',$4,$5,$6,1,now(),now(),now(),$7)
         ON CONFLICT (learner_id, module_id) DO UPDATE SET status = EXCLUDED.status, completion_status = 'completed', success_status = EXCLUDED.success_status,
           score = EXCLUDED.score, total_sec = ${S}.progress.total_sec + $6, last_access = now(), completed_at = COALESCE(${S}.progress.completed_at, EXCLUDED.completed_at)`,
        [l.id, moduleId, status, status, score, sec, status === 'passed' ? new Date() : null]);
    gameCache = null;
    const courseDone = !wasPassed && g.passed ? await moduleFinished(l.id, moduleId, courseId) : [];
    res.json({ score: g.score, passed: g.passed, status, attemptsUsed: usedNow, attemptsAllowed: allowed, passMark: quiz.passMark, review, courseDone, preview: false });
}));

router.post('/learner/enroll', learnerGate, wrap(async (req, res) => {
    if (req.viewAs) throw fail(403, 'View-as is read only.');
    const courseId = String(req.body?.courseId || '');
    const cfg = await getConfig();
    const { rows } = await pool.query(`SELECT id, title, catalog, modules FROM ${S}.course WHERE id = $1`, [courseId]);
    const c = rows[0];
    if (!cfg.catalogOn || !c || !c.catalog || !(c.modules || []).length) throw fail(404, 'This course is not open for enrolment.');
    await pool.query(`INSERT INTO ${S}.assignment (learner_id, course_id, due, assigned_by) VALUES ($1,$2,NULL,'self') ON CONFLICT (learner_id, course_id) DO NOTHING`, [req.learner.id, courseId]);
    await logActivity(req.learner.id, 'enrol', courseId);
    await audit(req.learner.email, 'learner.enrol', courseId, { course: c.title });
    gameCache = null;
    res.json({ ok: true });
}));

router.post('/learner/rate', learnerGate, wrap(async (req, res) => {
    if (req.viewAs) throw fail(403, 'View-as is read only.');
    const l = req.learner;
    const courseId = String(req.body?.courseId || '');
    const stars = Number(req.body?.stars);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) throw fail(400, 'Choose 1 to 5 stars.');
    const comment = cleanText(req.body?.comment, 1000);
    const { rows } = await pool.query(`SELECT c.modules FROM ${S}.assignment a JOIN ${S}.course c ON c.id = a.course_id WHERE a.learner_id = $1 AND a.course_id = $2`, [l.id, courseId]);
    if (!rows[0]) throw fail(403, 'You can rate only courses assigned to you.');
    const started = await pool.query(`SELECT 1 FROM ${S}.progress WHERE learner_id = $1 AND module_id = ANY($2) AND status <> 'not_attempted' LIMIT 1`, [l.id, rows[0].modules || []]);
    if (!started.rows[0]) throw fail(400, 'Start the course before rating it.');
    await pool.query(`INSERT INTO ${S}.rating (learner_id, course_id, stars, comment) VALUES ($1,$2,$3,$4)
        ON CONFLICT (learner_id, course_id) DO UPDATE SET stars = EXCLUDED.stars, comment = EXCLUDED.comment, at = now()`, [l.id, courseId, stars, comment || null]);
    res.json({ ok: true });
}));

router.put('/learner/profile', learnerGate, wrap(async (req, res) => {
    if (req.viewAs) throw fail(403, 'View-as is read only.');
    const phone = core.normPhone(req.body?.phone);
    if (!core.phoneOk(phone)) throw fail(400, 'Enter a 10-digit Indian mobile number, or leave it empty.');
    if (phone) {
        const dup = await pool.query(`SELECT 1 FROM ${S}.learner WHERE phone = $1 AND id <> $2`, [phone, req.learner.id]);
        if (dup.rows[0]) throw fail(409, 'This mobile number is already used by another learner.');
    }
    await pool.query(`UPDATE ${S}.learner SET phone = $2, updated_at = now() WHERE id = $1`, [req.learner.id, phone || null]);
    res.json({ ok: true, phone });
}));

// ================================================================== ADMIN
const admin = express.Router();
router.use('/admin', adminGate, admin);

admin.get('/me', wrap(async (req, res) => {
    const demo = await pool.query(`SELECT 1 FROM ${S}.learner WHERE source = 'demo' LIMIT 1`);
    res.json({ email: req.actor, role: req.role, canEdit: req.canEdit, isSuper: req.isSuper, mailConfigured: mail.configured(), mailSender: mail.SENDER, testMode: OTP_TEST_MODE && !mail.configured(), portalUrl: PORTAL_URL,
        demoAllowed: !!(req.isSuper && DEMO_ALLOWED), hasDemo: !!demo.rows[0] });
}));

admin.get('/bootstrap', wrap(async (req, res) => {
    const [cfg, master, catalog, learners, usage, ratings] = await Promise.all([
        getConfig(), getMaster(), loadCatalog(),
        pool.query(`SELECT id, name, email, phone, org_id, spoc_id, status, to_char(join_date, 'YYYY-MM-DD') AS join_date, source, note, created_at, updated_at, last_login, logins FROM ${S}.learner ORDER BY lower(name)`),
        pool.query(`SELECT course_id, count(*)::int AS n FROM ${S}.assignment GROUP BY course_id`),
        ratingMap(),
    ]);
    const assigned = new Map(usage.rows.map((r) => [r.course_id, r.n]));
    res.json({
        config: cfg, master,
        courses: [...catalog.courses.values()].map((c) => ({ id: c.id, title: c.title, category: c.category, description: c.description, modules: c.modules, sequential: c.sequential, color: c.color, createdAt: c.created_at, updatedAt: c.updated_at, assigned: assigned.get(c.id) || 0,
            cover: coverPath(c), catalog: !!c.catalog, objectives: objectivesOf(c), level: c.level || null, rating: ratings.get(c.id) || null })),
        modules: [...catalog.modules.values()].map((m) => ({ id: m.id, title: m.title, type: m.type, version: m.version, launch: m.launch, mastery: m.mastery === null ? null : Number(m.mastery), size: Number(m.size), durationMin: m.duration_min, fileName: m.file_name, rev: m.rev, noSkip: m.no_skip, createdAt: m.created_at, updatedAt: m.updated_at, createdBy: m.created_by,
            description: m.description || null, content: m.content || null })),
        learners: learners.rows.map((l) => ({ id: l.id, name: l.name, email: l.email, phone: l.phone || '', orgId: l.org_id, spocId: l.spoc_id, status: l.status, joinDate: ymd(l.join_date), source: l.source, note: l.note || '', createdAt: l.created_at, updatedAt: l.updated_at, lastLogin: l.last_login, logins: l.logins })),
    });
}));

admin.get('/overview', wrap(async (req, res) => {
    res.json({ today: core.todayIst(), rows: await assignmentRows() });
}));

admin.get('/activity', wrap(async (req, res) => {
    const { rows } = await pool.query(
        `SELECT p.learner_id, p.module_id, p.status, p.score, p.last_access, p.completed_at, l.name, l.org_id, m.title AS module
           FROM ${S}.progress p JOIN ${S}.learner l ON l.id = p.learner_id JOIN ${S}.module m ON m.id = p.module_id
          WHERE p.last_access IS NOT NULL ORDER BY p.last_access DESC LIMIT 25`);
    const { rows: signins } = await pool.query(`SELECT count(*)::int AS n FROM ${S}.learner WHERE last_login > now() - interval '7 days'`);
    res.json({ items: rows, activeLearners7d: signins[0].n });
}));

/** One row per learner x module of every assigned course (Excel "Module detail" sheet). */
admin.get('/module-report', wrap(async (req, res) => {
    const { courses, modules } = await loadCatalog();
    const { rows: asg } = await pool.query(`SELECT a.learner_id, a.course_id, l.name, l.email, l.org_id FROM ${S}.assignment a JOIN ${S}.learner l ON l.id = a.learner_id`);
    const progress = await loadProgress(null);
    const out = [];
    for (const a of asg) {
        const c = courses.get(a.course_id);
        if (!c) continue;
        const p = progress.get(a.learner_id) || {};
        c.modules.forEach((mid, i) => {
            const m = modules.get(mid);
            const r = p[mid];
            out.push({ learnerId: a.learner_id, name: a.name, email: a.email, orgId: a.org_id, courseId: c.id, course: c.title, no: i + 1, module: m.title, type: m.type,
                status: r?.status || 'not_attempted', score: r?.score ?? null, totalSec: r?.total_sec || 0, launches: r?.launches || 0, firstLaunch: r?.first_launch || null, lastAccess: r?.last_access || null, completedAt: r?.completed_at || null });
        });
    }
    res.json(out);
}));

admin.get('/detail/:learnerId/:courseId', wrap(async (req, res) => {
    const { learnerId, courseId } = req.params;
    const { courses, modules } = await loadCatalog();
    const c = courses.get(courseId);
    if (!c) throw fail(404, 'Course not found.');
    const { rows } = await pool.query(`SELECT * FROM ${S}.progress WHERE learner_id = $1 AND module_id = ANY($2)`, [learnerId, c.modules]);
    const by = new Map(rows.map((r) => [r.module_id, r]));
    res.json({
        modules: c.modules.map((mid) => {
            const p = by.get(mid);
            const cmi = p?.cmi || {};
            const inter = [];
            for (let i = 0; i < 200; i += 1) {
                const id = cmi[`cmi.interactions.${i}.id`];
                if (id === undefined) break;
                inter.push({ id, type: cmi[`cmi.interactions.${i}.type`] || '', response: cmi[`cmi.interactions.${i}.learner_response`] ?? cmi[`cmi.interactions.${i}.student_response`] ?? '', result: cmi[`cmi.interactions.${i}.result`] || '', description: cmi[`cmi.interactions.${i}.description`] || '' });
            }
            return { id: mid, title: modules.get(mid).title, type: modules.get(mid).type, status: p?.status || 'not_attempted', score: p?.score ?? null, totalSec: p?.total_sec || 0, launches: p?.launches || 0, firstLaunch: p?.first_launch || null, lastAccess: p?.last_access || null, completedAt: p?.completed_at || null, interactions: inter };
        }),
    });
}));

// ---------------- learners
function validateLearner(b, org) {
    const name = clean(b.name, 120);
    const email = core.normEmail(b.email);
    const phone = core.normPhone(b.phone);
    if (name.length < 2) return { error: 'Enter the full name.' };
    const rule = core.emailRule(email, org);
    if (rule) return { error: rule };
    if (!core.phoneOk(phone)) return { error: 'Mobile number must be 10 digits (an Indian mobile number), or empty.' };
    return { name, email, phone };
}

async function saveLearner(b, actor, existingId = null) {
    const m = await getMaster();
    const org = b.orgId ? m.org.find((o) => o.id === b.orgId) : null;
    if (b.orgId && !org) throw fail(400, 'Unknown organisation.');
    if (!org && m.org.length) throw fail(400, 'Choose the organisation.');
    const spoc = b.spocId ? m.spoc.find((s) => s.id === b.spocId) : null;
    if (b.spocId && !spoc) throw fail(400, 'Unknown Emami contact.');
    const v = validateLearner(b, org);
    if (v.error) throw fail(400, v.error);
    const status = ['active', 'inactive', 'pending'].includes(b.status) ? b.status : 'active';
    const joinDate = core.isYmd(b.joinDate) ? b.joinDate : null;
    const dupE = await pool.query(`SELECT id FROM ${S}.learner WHERE email = $1 AND id <> $2`, [v.email, existingId || '']);
    if (dupE.rows[0]) throw fail(409, `${v.email} is already registered.`);
    if (v.phone) {
        const dupP = await pool.query(`SELECT id FROM ${S}.learner WHERE phone = $1 AND id <> $2`, [v.phone, existingId || '']);
        if (dupP.rows[0]) throw fail(409, `Mobile ${v.phone} is already used by another learner.`);
    }
    if (existingId) {
        const { rows } = await pool.query(`UPDATE ${S}.learner SET name=$2, email=$3, phone=$4, org_id=$5, spoc_id=$6, status=$7, join_date=COALESCE($8, join_date), note=$9, updated_at=now() WHERE id=$1 RETURNING *`,
            [existingId, v.name, v.email, v.phone || null, org?.id || null, spoc?.id || null, status, joinDate, clean(b.note, 300) || null]);
        if (!rows[0]) throw fail(404, 'Learner not found.');
        return rows[0];
    }
    const id = newId('L');
    const { rows } = await pool.query(`INSERT INTO ${S}.learner (id, name, email, phone, org_id, spoc_id, status, join_date, source, note, created_by)
        VALUES ($1,$2,$3,$4,$5,$6,$7,COALESCE($8, CURRENT_DATE),$9,$10,$11) RETURNING *`,
        [id, v.name, v.email, v.phone || null, org?.id || null, spoc?.id || null, status, joinDate, b.source === 'import' ? 'import' : 'admin', clean(b.note, 300) || null, actor]);
    return rows[0];
}

admin.post('/learners', editor, wrap(async (req, res) => {
    const l = await saveLearner(req.body || {}, req.actor);
    await audit(req.actor, 'learner.add', l.id, { email: l.email });
    if (l.status === 'active') await enrollAnnual([l.id], req.actor);
    res.json({ id: l.id });
}));

admin.put('/learners/:id', editor, wrap(async (req, res) => {
    const before = (await pool.query(`SELECT status FROM ${S}.learner WHERE id = $1`, [req.params.id])).rows[0];
    const l = await saveLearner(req.body || {}, req.actor, req.params.id);
    await audit(req.actor, 'learner.edit', l.id, { email: l.email, status: l.status });
    if (before && before.status !== 'active' && l.status === 'active') await enrollAnnual([l.id], req.actor);
    res.json({ id: l.id });
}));

admin.post('/learners/status', editor, wrap(async (req, res) => {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String).slice(0, 5000) : [];
    const status = req.body?.status;
    if (!['active', 'inactive', 'rejected'].includes(status) || !ids.length) throw fail(400, 'Choose learners and a status.');
    const { rows } = await pool.query(
        `WITH prev AS (SELECT id, status FROM ${S}.learner WHERE id = ANY($1) AND status <> $2)
         UPDATE ${S}.learner l SET status = $2, updated_at = now() FROM prev WHERE l.id = prev.id RETURNING l.id, l.name, l.email, prev.status AS was`, [ids, status]);
    await audit(req.actor, `learner.${status}`, null, { count: rows.length });
    if (status === 'active' && rows.length) {
        await enrollAnnual(rows.map((r) => r.id), req.actor);
        {
            const cfg = await getConfig();
            for (const r of rows.filter((x) => x.was === 'pending')) {
                await sendMail({
                    to: r.email, kind: 'approved', learnerId: r.id,
                    subject: `Your ${cfg.portalName} access is ready`, heading: 'Welcome to the Academy',
                    paragraphs: [`Dear ${r.name},`, `Your registration has been approved. Sign in with ${r.email}; a one-time code will be emailed to you each time.`],
                    button: { label: 'Sign in', url: portalUrl(cfg) },
                });
            }
        }
    }
    res.json({ updated: rows.length });
}));

admin.delete('/learners/:id', editor, wrap(async (req, res) => {
    const id = req.params.id;
    const { rows } = await pool.query(`DELETE FROM ${S}.learner WHERE id = $1 RETURNING email`, [id]);
    if (!rows[0]) throw fail(404, 'Learner not found.');
    await pool.query(`DELETE FROM ${S}.assignment WHERE learner_id = $1`, [id]);
    await pool.query(`DELETE FROM ${S}.progress WHERE learner_id = $1`, [id]);
    await pool.query(`DELETE FROM ${S}.certificate WHERE learner_id = $1`, [id]);
    await pool.query(`DELETE FROM ${S}.quiz_attempt WHERE learner_id = $1`, [id]);
    await pool.query(`DELETE FROM ${S}.rating WHERE learner_id = $1`, [id]);
    await pool.query(`DELETE FROM ${S}.activity WHERE learner_id = $1`, [id]);
    gameCache = null;
    await audit(req.actor, 'learner.delete', id, { email: rows[0].email });
    res.json({ ok: true });
}));

/** Bulk import: rows { name, email, phone, org (name), spoc (name) }. dryRun validates only. */
admin.post('/learners/import', editor, wrap(async (req, res) => {
    const input = Array.isArray(req.body?.rows) ? req.body.rows.slice(0, 5000) : [];
    const dryRun = !!req.body?.dryRun;
    const m = await getMaster();
    const orgByName = new Map(m.org.map((o) => [o.name.toLowerCase(), o]));
    const spocByName = new Map(m.spoc.map((s) => [s.name.toLowerCase(), s]));
    const { rows: existing } = await pool.query(`SELECT id, email, phone FROM ${S}.learner`);
    const byEmail = new Map(existing.map((r) => [r.email, r]));
    const phoneOwner = new Map(existing.filter((r) => r.phone).map((r) => [r.phone, r.email]));
    const seen = new Set();
    const results = [];
    for (let i = 0; i < input.length; i += 1) {
        const r = input[i] || {};
        const org = orgByName.get(String(r.org || '').trim().toLowerCase());
        const spoc = r.spoc ? spocByName.get(String(r.spoc).trim().toLowerCase()) : null;
        let error = '';
        if (!org) error = r.org ? `Organisation "${clean(r.org, 80)}" is not in master data.` : 'Organisation is missing.';
        else if (r.spoc && !spoc) error = `Emami contact "${clean(r.spoc, 80)}" is not in master data.`;
        const v = error ? {} : validateLearner(r, org);
        if (!error && v.error) error = v.error;
        if (!error && seen.has(v.email)) error = 'Duplicate email in this file.';
        if (!error && v.phone && phoneOwner.has(v.phone) && phoneOwner.get(v.phone) !== v.email) error = `Mobile ${v.phone} belongs to another learner.`;
        const action = error ? 'error' : byEmail.has(v.email) ? 'update' : 'add';
        if (!error) { seen.add(v.email); if (v.phone) phoneOwner.set(v.phone, v.email); }
        results.push({ row: i + 2, name: v.name || clean(r.name, 120), email: v.email || core.normEmail(r.email), action, error, orgId: org?.id, spocId: spoc?.id || null, phone: v.phone || '' });
    }
    if (dryRun) return res.json({ results });
    const added = [];
    let updated = 0;
    for (const r of results) {
        if (r.action === 'add') {
            const l = await saveLearner({ name: r.name, email: r.email, phone: r.phone, orgId: r.orgId, spocId: r.spocId, status: 'active', source: 'import' }, req.actor);
            added.push(l.id);
        } else if (r.action === 'update') {
            const id = byEmail.get(r.email).id;
            await pool.query(`UPDATE ${S}.learner SET name=$2, phone=COALESCE(NULLIF($3,''), phone), org_id=$4, spoc_id=COALESCE($5, spoc_id), updated_at=now() WHERE id=$1`, [id, r.name, r.phone, r.orgId, r.spocId]);
            updated += 1;
        }
    }
    if (added.length) await enrollAnnual(added, req.actor);
    await audit(req.actor, 'learner.import', null, { added: added.length, updated, errors: results.filter((r) => r.error).length });
    res.json({ results, added: added.length, updated });
}));

admin.post('/learners/:id/view-as', editor, wrap(async (req, res) => {
    const { rows } = await pool.query(`SELECT * FROM ${S}.learner WHERE id = $1`, [req.params.id]);
    if (!rows[0]) throw fail(404, 'Learner not found.');
    await audit(req.actor, 'learner.view-as', rows[0].id, { email: rows[0].email });
    res.json({ token: learnerToken(rows[0], req.actor), name: rows[0].name, email: rows[0].email });
}));

// ---------------- uploads (chunked, so any proxy body limit is fine)
const uploads = new Map(); // id -> { by, fileName, size, received, ext, at }
setInterval(() => {
    const cutoff = Date.now() - 6 * 3600 * 1000;
    for (const [id, u] of uploads) if (u.at < cutoff) { uploads.delete(id); fsp.rm(path.join(UPLOAD_DIR, `${id}.part`), { force: true }).catch(() => {}); }
}, 30 * 60 * 1000).unref();

admin.post('/uploads', editor, wrap(async (req, res) => {
    const fileName = clean(req.body?.fileName, 200);
    const size = Number(req.body?.size);
    const ext = path.extname(fileName).toLowerCase();
    if (ext !== '.zip' && ext !== '.pdf' && !VIDEO_EXT.has(ext)) throw fail(400, 'Upload a SCORM package (.zip), a video (.mp4, .webm, .m4v) or a PDF document.');
    if (!Number.isFinite(size) || size <= 0) throw fail(400, 'The file is empty.');
    if (size > MAX_UPLOAD) throw fail(413, `The file is larger than the ${Math.round(MAX_UPLOAD / 1048576)} MB limit.`);
    const id = crypto.randomUUID();
    await fsp.writeFile(path.join(UPLOAD_DIR, `${id}.part`), Buffer.alloc(0));
    uploads.set(id, { by: req.actor, fileName, size, received: 0, ext, at: Date.now() });
    res.json({ id, chunkSize: 4 * 1024 * 1024 });
}));

admin.put('/uploads/:id', editor, wrap(async (req, res) => {
    const u = uploads.get(req.params.id);
    if (!u || u.by !== req.actor) throw fail(404, 'Upload not found or expired. Start again.');
    const offset = Number(req.query.offset);
    const buf = await readRaw(req, CHUNK_MAX);
    if (offset !== u.received) {
        if (offset + buf.length === u.received) return res.json({ received: u.received }); // retry of a part we already have
        throw fail(409, `Upload out of order (server has ${u.received} bytes).`);
    }
    if (u.received + buf.length > u.size) throw fail(400, 'More data than the file size.');
    await fsp.appendFile(path.join(UPLOAD_DIR, `${req.params.id}.part`), buf);
    u.received += buf.length;
    u.at = Date.now();
    res.json({ received: u.received });
}));

async function dirSize(dir) {
    let total = 0;
    for (const e of await fsp.readdir(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        const st = await fsp.lstat(p);
        if (st.isSymbolicLink()) { await fsp.rm(p, { force: true }); continue; } // never serve links out of a package
        if (st.isDirectory()) total += await dirSize(p); else total += st.size;
    }
    return total;
}

/** Turns an uploaded file into module files under content/<id>/<rev>/. Returns { type, version, launch, mastery, title, size }. */
async function installPackage(uploadId, u, moduleId, rev) {
    const src = path.join(UPLOAD_DIR, `${uploadId}.part`);
    const dest = path.join(CONTENT_DIR, moduleId, String(rev));
    await fsp.rm(dest, { recursive: true, force: true });
    await fsp.mkdir(dest, { recursive: true });
    try {
        u.scan = await scanFile(src);
        if (u.ext === '.pdf') {
            if (!(await startsWith(src, '%PDF-'))) throw fail(400, 'This file is not a valid PDF document.');
            await fsp.rename(src, path.join(dest, 'document.pdf')).catch(async () => { await fsp.copyFile(src, path.join(dest, 'document.pdf')); await fsp.rm(src, { force: true }); });
            return { type: 'pdf', version: null, launch: 'document.pdf', mastery: null, title: u.fileName.replace(/\.pdf$/i, ''), size: u.size };
        }
        if (VIDEO_EXT.has(u.ext)) {
            if (!(await looksLikeVideo(src, u.ext))) throw fail(400, 'This file is not a valid video. Upload an MP4 or WebM file.');
            const name = `video${u.ext}`;
            await fsp.rename(src, path.join(dest, name)).catch(async () => { await fsp.copyFile(src, path.join(dest, name)); await fsp.rm(src, { force: true }); });
            return { type: 'video', version: null, launch: name, mastery: null, title: u.fileName.replace(/\.[^.]+$/, ''), size: u.size };
        }
        let list;
        try { list = (await run('unzip', ['-Z1', src])).split('\n').map((s) => s.trim()).filter(Boolean); }
        catch { throw fail(400, 'This file is not a valid zip package.'); }
        if (!list.length) throw fail(400, 'The zip package is empty.');
        if (list.some((n) => n.split('/').includes('..') || n.startsWith('/') || n.includes('\\'))) throw fail(400, 'The package contains unsafe file paths.');
        const blocked = list.filter((n) => BLOCKED_IN_PACKAGE.test(n));
        if (blocked.length) throw fail(400, `The package contains files that are not allowed in a course (${blocked.slice(0, 3).join(', ')}${blocked.length > 3 ? ` and ${blocked.length - 3} more` : ''}). Re-export it as SCORM without them.`);
        const manifests = list.filter((n) => /(^|\/)imsmanifest\.xml$/i.test(n)).sort((a, b) => a.length - b.length);
        if (!manifests.length) throw fail(400, 'No imsmanifest.xml found: this is not a SCORM package. Export the course as SCORM 1.2 or SCORM 2004.');
        // total unpacked size guard (zip bombs)
        const listing = await run('unzip', ['-l', src]);
        const lastLine = listing.trim().split('\n').pop() || '';
        const total = Number((/^\s*(\d+)/.exec(lastLine) || [])[1] || 0);
        if (total > MAX_UNZIPPED) throw fail(413, 'The package is too large when unpacked.');
        await run('unzip', ['-qq', '-o', src, '-d', dest]);
        await dirSize(dest);
        const manifestRel = manifests[0];
        const baseDir = manifestRel.includes('/') ? manifestRel.slice(0, manifestRel.lastIndexOf('/') + 1) : '';
        const xml = await fsp.readFile(path.join(dest, manifestRel), 'utf8');
        const info = core.parseManifest(xml);
        const launch = baseDir + info.launch;
        const launchFile = launch.split(/[?#]/)[0];
        if (!core.safeRel(launchFile)) throw fail(400, 'The manifest launch address is not safe.');
        await fsp.access(path.join(dest, launchFile)).catch(() => { throw fail(400, `The launch file "${launchFile}" named in the manifest is not in the package.`); });
        await fsp.rm(src, { force: true });
        return { type: 'scorm', version: info.version, launch, mastery: info.mastery, title: info.title || u.fileName.replace(/\.zip$/i, ''), size: u.size };
    } catch (e) {
        await fsp.rm(dest, { recursive: true, force: true }).catch(() => {});
        throw e;
    }
}

admin.post('/modules', editor, wrap(async (req, res) => {
    const b = req.body || {};
    const u = uploads.get(String(b.uploadId || ''));
    if (!u || u.by !== req.actor) throw fail(404, 'Upload not found or expired. Upload the file again.');
    if (u.received !== u.size) throw fail(400, 'The upload is not complete yet.');
    const replaceId = b.replaceModuleId ? String(b.replaceModuleId) : null;
    let id = newId('M');
    let rev = 1;
    let old = null;
    if (replaceId) {
        old = (await pool.query(`SELECT * FROM ${S}.module WHERE id = $1`, [replaceId])).rows[0];
        if (!old) throw fail(404, 'The module to replace was not found.');
        id = old.id; rev = old.rev + 1;
    }
    const info = await installPackage(b.uploadId, u, id, rev);
    uploads.delete(b.uploadId);
    if (old && old.type !== info.type) {
        await fsp.rm(path.join(CONTENT_DIR, id, String(rev)), { recursive: true, force: true });
        throw fail(400, `A ${old.type === 'video' ? 'video' : 'SCORM'} module can only be replaced by the same kind of file.`);
    }
    const title = clean(b.title, 160) || info.title || 'Untitled module';
    const mastery = b.mastery === '' || b.mastery === null || b.mastery === undefined ? info.mastery : Math.max(0, Math.min(100, Number(b.mastery)));
    const duration = Number(b.durationMin) > 0 ? Math.min(1000, Math.round(Number(b.durationMin))) : null;
    if (old) {
        await pool.query(`UPDATE ${S}.module SET title=$2, version=$3, launch=$4, mastery=$5, size=$6, duration_min=COALESCE($7, duration_min), file_name=$8, rev=$9, updated_at=now() WHERE id=$1`,
            [id, title, info.version, info.launch, Number.isFinite(mastery) ? mastery : null, info.size, duration, u.fileName, rev]);
        await fsp.rm(path.join(CONTENT_DIR, id, String(old.rev)), { recursive: true, force: true }).catch(() => {});
        await audit(req.actor, 'module.replace', id, { title, rev, file: u.fileName, scan: u.scan });
    } else {
        await pool.query(`INSERT INTO ${S}.module (id, title, type, version, launch, mastery, size, duration_min, file_name, rev, no_skip, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
            [id, title, info.type, info.version, info.launch, Number.isFinite(mastery) ? mastery : null, info.size, duration, u.fileName, rev, !!b.noSkip, req.actor]);
        await audit(req.actor, 'module.add', id, { title, type: info.type, file: u.fileName, scan: u.scan });
    }
    moduleCache.delete(id);
    res.json({ id, title, type: info.type, version: info.version, mastery: Number.isFinite(mastery) ? mastery : null, launch: info.launch });
}));

admin.put('/modules/:id', editor, wrap(async (req, res) => {
    const b = req.body || {};
    const title = clean(b.title, 160);
    if (!title) throw fail(400, 'Enter a title.');
    const mastery = b.mastery === '' || b.mastery === null || b.mastery === undefined ? null : Math.max(0, Math.min(100, Number(b.mastery)));
    const duration = Number(b.durationMin) > 0 ? Math.min(1000, Math.round(Number(b.durationMin))) : null;
    const desc = b.description === undefined ? null : cleanText(b.description, 1000);
    const { rows } = await pool.query(`UPDATE ${S}.module SET title=$2, mastery=$3, duration_min=$4, no_skip=$5, description=CASE WHEN $6 THEN $7 ELSE description END, updated_at=now() WHERE id=$1 RETURNING id`,
        [req.params.id, title, Number.isFinite(mastery) ? mastery : null, duration, !!b.noSkip, b.description !== undefined, desc || null]);
    if (!rows[0]) throw fail(404, 'Module not found.');
    moduleCache.delete(req.params.id);
    await audit(req.actor, 'module.edit', req.params.id, { title });
    res.json({ ok: true });
}));

admin.delete('/modules/:id', editor, wrap(async (req, res) => {
    const id = req.params.id;
    const { rows } = await pool.query(`DELETE FROM ${S}.module WHERE id = $1 RETURNING title`, [id]);
    if (!rows[0]) throw fail(404, 'Module not found.');
    await pool.query(`UPDATE ${S}.course SET modules = modules - $1, updated_at = now() WHERE modules ? $1`, [id]);
    await pool.query(`DELETE FROM ${S}.progress WHERE module_id = $1`, [id]);
    await pool.query(`DELETE FROM ${S}.quiz_attempt WHERE module_id = $1`, [id]);
    gameCache = null;
    await fsp.rm(path.join(CONTENT_DIR, id), { recursive: true, force: true }).catch(() => {});
    moduleCache.delete(id);
    await audit(req.actor, 'module.delete', id, { title: rows[0].title });
    res.json({ ok: true });
}));


// ---------------- native lessons and quizzes (written in the app, stored as JSON in module.content)
function nativeContent(type, content) {
    if (type === 'lesson') return core.validateLesson(content);
    if (type === 'quiz') return core.validateQuiz(content);
    throw fail(400, 'Choose a lesson or a quiz.');
}
const durationOf = (v) => (Number(v) > 0 ? Math.min(1000, Math.round(Number(v))) : null);

admin.post('/modules/native', editor, wrap(async (req, res) => {
    const b = req.body || {};
    const type = String(b.type || '');
    const content = nativeContent(type, b.content);
    const title = clean(b.title, 160);
    if (!title) throw fail(400, 'Enter a title.');
    const id = newId('M');
    await pool.query(`INSERT INTO ${S}.module (id, title, type, version, launch, mastery, size, duration_min, file_name, rev, description, content, created_by)
        VALUES ($1,$2,$3,NULL,'native',$4,0,$5,NULL,1,$6,$7,$8)`,
        [id, title, type, type === 'quiz' ? content.passMark : null, durationOf(b.durationMin), cleanText(b.description, 1000) || null, JSON.stringify(content), req.actor]);
    await audit(req.actor, 'module.add', id, { title, type, ...(type === 'quiz' ? { questions: content.questions.length } : { blocks: content.blocks.length }) });
    res.json({ id });
}));

admin.put('/modules/:id/content', editor, wrap(async (req, res) => {
    const b = req.body || {};
    const m = await moduleById(req.params.id);
    if (!m) throw fail(404, 'Module not found.');
    if (m.type !== 'lesson' && m.type !== 'quiz') throw fail(400, 'Only lessons and quizzes are edited here. Replace the file instead.');
    const content = nativeContent(m.type, b.content);
    const title = clean(b.title, 160);
    if (!title) throw fail(400, 'Enter a title.');
    const { rows } = await pool.query(`UPDATE ${S}.module SET title=$2, description=$3, duration_min=$4, content=$5, mastery=$6, rev=rev+1, updated_at=now() WHERE id=$1 RETURNING rev`,
        [m.id, title, cleanText(b.description, 1000) || null, durationOf(b.durationMin), JSON.stringify(content), m.type === 'quiz' ? content.passMark : null]);
    moduleCache.delete(m.id);
    await audit(req.actor, 'module.content', m.id, { title, rev: rows[0].rev });
    res.json({ ok: true, rev: rows[0].rev });
}));

admin.post('/preview', wrap(async (req, res) => {
    const m = await moduleById(String(req.body?.moduleId || ''));
    if (!m) throw fail(404, 'Module not found.');
    // lessons and quizzes are previewed in the admin app from bootstrap content
    res.json({ path: m.type === 'lesson' || m.type === 'quiz' ? '' : launchPath(m, null, true, req.isSuper), title: m.title, type: m.type, preview: true });
}));

// ---------------- courses
async function validCourse(b, id = null) {
    const title = clean(b.title, 160);
    if (title.length < 3) throw fail(400, 'Enter a course title (at least 3 characters).');
    const dup = await pool.query(`SELECT 1 FROM ${S}.course WHERE lower(title) = lower($1) AND id <> $2`, [title, id || '']);
    if (dup.rows[0]) throw fail(409, 'A course with this title already exists.');
    const mods = Array.isArray(b.modules) ? [...new Set(b.modules.map(String))].slice(0, 100) : [];
    if (mods.length) {
        const { rows } = await pool.query(`SELECT id FROM ${S}.module WHERE id = ANY($1)`, [mods]);
        if (rows.length !== mods.length) throw fail(400, 'Some modules no longer exist. Refresh and try again.');
    }
    return { title, category: clean(b.category, 80) || null, description: cleanText(b.description, 2000) || null, modules: mods, sequential: b.sequential !== false, color: COLORS.includes(b.color) ? b.color : COLORS[crypto.randomInt(0, COLORS.length)], ...courseMeta(b) };
}
/** catalog / objectives / level from a request body; a key that is absent stays undefined (= keep the stored value). */
function courseMeta(b) {
    const out = {};
    if (b.catalog !== undefined) out.catalog = !!b.catalog;
    if (b.objectives !== undefined) {
        const list = (Array.isArray(b.objectives) ? b.objectives : []).map((x) => clean(x, 160)).filter(Boolean);
        if (list.length > 10) throw fail(400, 'A course can list at most 10 learning objectives.');
        out.objectives = list;
    }
    if (b.level !== undefined) {
        if (b.level !== null && b.level !== '' && !LEVELS_OK.has(b.level)) throw fail(400, 'Level must be Beginner, Intermediate or Advanced.');
        out.level = b.level || null;
    }
    return out;
}
admin.post('/courses', editor, wrap(async (req, res) => {
    const c = await validCourse(req.body || {});
    const id = newId('C');
    await pool.query(`INSERT INTO ${S}.course (id, title, category, description, modules, sequential, color, created_by, catalog, objectives, level) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [id, c.title, c.category, c.description, JSON.stringify(c.modules), c.sequential, c.color, req.actor, !!c.catalog, JSON.stringify(c.objectives || []), c.level || null]);
    await audit(req.actor, 'course.add', id, { title: c.title, modules: c.modules.length });
    res.json({ id });
}));
admin.put('/courses/:id', editor, wrap(async (req, res) => {
    const c = await validCourse(req.body || {}, req.params.id);
    const { rows } = await pool.query(`UPDATE ${S}.course SET title=$2, category=$3, description=$4, modules=$5, sequential=$6, color=COALESCE($7, color),
            catalog=COALESCE($8, catalog), objectives=COALESCE($9::jsonb, objectives), level=CASE WHEN $10 THEN $11 ELSE level END, updated_at=now() WHERE id=$1 RETURNING id`,
        [req.params.id, c.title, c.category, c.description, JSON.stringify(c.modules), c.sequential, req.body?.color ? c.color : null,
            c.catalog === undefined ? null : c.catalog, c.objectives === undefined ? null : JSON.stringify(c.objectives), c.level !== undefined, c.level ?? null]);
    if (!rows[0]) throw fail(404, 'Course not found.');
    await audit(req.actor, 'course.edit', req.params.id, { title: c.title, modules: c.modules.length });
    res.json({ id: req.params.id });
}));
admin.delete('/courses/:id', editor, wrap(async (req, res) => {
    const { rows } = await pool.query(`DELETE FROM ${S}.course WHERE id = $1 RETURNING title`, [req.params.id]);
    if (!rows[0]) throw fail(404, 'Course not found.');
    const a = await pool.query(`DELETE FROM ${S}.assignment WHERE course_id = $1`, [req.params.id]);
    // drop it from the annual cycle too
    const cfg = await getConfig();
    if (cfg.annual?.courses?.some((x) => x.courseId === req.params.id)) {
        cfg.annual.courses = cfg.annual.courses.filter((x) => x.courseId !== req.params.id);
        await pool.query(`INSERT INTO ${S}.kv (key, value, updated_by) VALUES ('config', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now(), updated_by = EXCLUDED.updated_by`, [JSON.stringify(cfg), req.actor]);
    }
    await pool.query(`DELETE FROM ${S}.rating WHERE course_id = $1`, [req.params.id]);
    await removeCoverFiles(req.params.id);
    gameCache = null;
    await audit(req.actor, 'course.delete', req.params.id, { title: rows[0].title, assignments: a.rowCount });
    res.json({ ok: true });
}));


admin.put('/courses/:id/meta', editor, wrap(async (req, res) => {
    const m = courseMeta({ catalog: !!req.body?.catalog, objectives: req.body?.objectives ?? [], level: req.body?.level ?? null });
    const { rows } = await pool.query(`UPDATE ${S}.course SET catalog=$2, objectives=$3, level=$4, updated_at=now() WHERE id=$1 RETURNING title`,
        [req.params.id, m.catalog, JSON.stringify(m.objectives), m.level]);
    if (!rows[0]) throw fail(404, 'Course not found.');
    await audit(req.actor, 'course.meta', req.params.id, { title: rows[0].title, catalog: m.catalog, level: m.level });
    res.json({ ok: true });
}));

// ---------------- course cover images (CONTENT_DIR/covers/<courseId>.<ext>, served publicly: they are only artwork)
const COVER_DIR = () => path.join(CONTENT_DIR, 'covers');
const COVER_ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
async function removeCoverFiles(id) {
    if (!COVER_ID_RE.test(String(id))) return;
    for (const ext of Object.values(COVER_TYPES)) await fsp.rm(path.join(COVER_DIR(), `${id}.${ext}`), { force: true }).catch(() => {});
}
function imageKind(buf) {
    if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
    if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
    if (buf.length > 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
    return null;
}
admin.put('/courses/:id/cover', editor, wrap(async (req, res) => {
    const id = String(req.params.id);
    if (!COVER_ID_RE.test(id)) throw fail(404, 'Course not found.');
    const declared = COVER_TYPES[String(req.get('content-type') || '').split(';')[0].trim().toLowerCase()];
    if (!declared) throw fail(415, 'Upload a PNG, JPG or WebP image.');
    const buf = await readRaw(req, 3 * 1024 * 1024).catch((e) => { throw e.status === 413 ? fail(413, 'The image must be 3 MB or smaller.') : e; });
    const kind = imageKind(buf);
    if (!kind || kind !== declared) throw fail(400, 'This file is not a valid PNG, JPG or WebP image.');
    const c = (await pool.query(`SELECT id FROM ${S}.course WHERE id = $1`, [id])).rows[0];
    if (!c) throw fail(404, 'Course not found.');
    await removeCoverFiles(id);
    await fsp.mkdir(COVER_DIR(), { recursive: true });
    await fsp.writeFile(path.join(COVER_DIR(), `${id}.${kind}`), buf);
    const { rows } = await pool.query(`UPDATE ${S}.course SET cover=$2, cover_rev=cover_rev+1, updated_at=now() WHERE id=$1 RETURNING id, cover, cover_rev`, [id, kind]);
    await audit(req.actor, 'course.cover', id, { size: buf.length, kind });
    res.json({ cover: coverPath(rows[0]) });
}));
admin.delete('/courses/:id/cover', editor, wrap(async (req, res) => {
    const { rows } = await pool.query(`UPDATE ${S}.course SET cover=NULL, cover_rev=cover_rev+1, updated_at=now() WHERE id=$1 RETURNING id`, [req.params.id]);
    if (!rows[0]) throw fail(404, 'Course not found.');
    await removeCoverFiles(req.params.id);
    await audit(req.actor, 'course.cover-remove', req.params.id, {});
    res.json({ ok: true });
}));

// ---------------- assignments
admin.post('/assignments', editor, wrap(async (req, res) => {
    const b = req.body || {};
    const courseId = String(b.courseId || '');
    const c = (await pool.query(`SELECT id, title FROM ${S}.course WHERE id = $1`, [courseId])).rows[0];
    if (!c) throw fail(404, 'Course not found.');
    let ids = Array.isArray(b.learnerIds) ? b.learnerIds.map(String).slice(0, 20000) : [];
    if (b.allActive) ids = (await pool.query(`SELECT id FROM ${S}.learner WHERE status = 'active'`)).rows.map((r) => r.id);
    else if (ids.length) ids = (await pool.query(`SELECT id FROM ${S}.learner WHERE id = ANY($1) AND status = 'active'`, [ids])).rows.map((r) => r.id);
    if (!ids.length) throw fail(400, 'Choose at least one active learner.');
    const due = b.due ? String(b.due) : null;
    if (due && !core.isYmd(due)) throw fail(400, 'The due date is not valid.');
    const n = await assign(ids, courseId, due, req.actor, { updateDue: !!b.updateDue });
    await audit(req.actor, 'assignment.add', courseId, { course: c.title, learners: ids.length, added: n, due });
    res.json({ added: n, total: ids.length });
}));

admin.put('/assignments', editor, wrap(async (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 20000) : [];
    const due = req.body?.due ? String(req.body.due) : null;
    if (due && !core.isYmd(due)) throw fail(400, 'The due date is not valid.');
    let n = 0;
    for (const it of items) {
        const r = await pool.query(`UPDATE ${S}.assignment SET due = $3, rem = NULL WHERE learner_id = $1 AND course_id = $2`, [String(it.learnerId), String(it.courseId), due]);
        n += r.rowCount;
    }
    await audit(req.actor, 'assignment.due', null, { count: n, due });
    res.json({ updated: n });
}));

admin.post('/assignments/remove', editor, wrap(async (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 20000) : [];
    let n = 0;
    for (const it of items) n += (await pool.query(`DELETE FROM ${S}.assignment WHERE learner_id = $1 AND course_id = $2`, [String(it.learnerId), String(it.courseId)])).rowCount;
    await audit(req.actor, 'assignment.remove', null, { count: n });
    res.json({ removed: n });
}));

admin.post('/assignments/reset', editor, wrap(async (req, res) => {
    const learnerId = String(req.body?.learnerId || '');
    const courseId = String(req.body?.courseId || '');
    const c = (await pool.query(`SELECT modules, title FROM ${S}.course WHERE id = $1`, [courseId])).rows[0];
    if (!c) throw fail(404, 'Course not found.');
    const p = await pool.query(`DELETE FROM ${S}.progress WHERE learner_id = $1 AND module_id = ANY($2)`, [learnerId, c.modules || []]);
    await pool.query(`DELETE FROM ${S}.certificate WHERE learner_id = $1 AND course_id = $2`, [learnerId, courseId]);
    await audit(req.actor, 'assignment.reset', `${learnerId}__${courseId}`, { course: c.title, modules: p.rowCount });
    res.json({ ok: true });
}));

admin.post('/reminders', editor, wrap(async (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : null;
    const keys = items ? new Set(items.map((x) => `${x.learnerId}__${x.courseId}`)) : null;
    const r = req.body?.auto ? await runReminders({ actor: req.actor }) : await runReminders({ actor: req.actor, manual: true, keys });
    res.json(r);
}));

// ---------------- settings, master data, logs
admin.put('/config', editor, wrap(async (req, res) => {
    const b = req.body || {};
    const cur = await getConfig();
    const num = (v, lo, hi, d) => (Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Math.round(Number(v)))) : d);
    const annualIn = b.annual || cur.annual;
    const courseIds = new Set((await pool.query(`SELECT id FROM ${S}.course`)).rows.map((r) => r.id));
    const annualCourses = (Array.isArray(annualIn.courses) ? annualIn.courses : []).filter((x) => courseIds.has(x.courseId) && core.isYmd(x.due)).slice(0, 8).map((x) => ({ courseId: x.courseId, due: x.due }));
    const next = {
        portalName: clean(b.portalName ?? cur.portalName, 80) || DEFAULT_CONFIG.portalName,
        orgName: clean(b.orgName ?? cur.orgName, 80) || DEFAULT_CONFIG.orgName,
        tagline: clean(b.tagline ?? cur.tagline, 140),
        signInHelp: cleanText(b.signInHelp ?? cur.signInHelp, 400),
        certNote: clean(b.certNote ?? cur.certNote, 160),
        defaultDueDays: num(b.defaultDueDays ?? cur.defaultDueDays, 1, 365, 30),
        selfReg: ['off', 'approval', 'auto'].includes(b.selfReg) ? b.selfReg : cur.selfReg,
        notifyOnAssign: b.notifyOnAssign === undefined ? cur.notifyOnAssign : !!b.notifyOnAssign,
        videoDonePct: num(b.videoDonePct ?? cur.videoDonePct, 50, 100, 95),
        remOn: b.remOn === undefined ? cur.remOn : !!b.remOn,
        remBefore: num(b.remBefore ?? cur.remBefore, 0, 60, 3),
        remEvery: num(b.remEvery ?? cur.remEvery, 1, 60, 7),
        remMax: num(b.remMax ?? cur.remMax, 0, 50, 6),
        remCc: b.remCc === undefined ? cur.remCc : !!b.remCc,
        portalUrl: /^https:\/\/[^\s<>"']+$/.test(String(b.portalUrl || '')) ? String(b.portalUrl) : '',
        privacyNotice: cleanText(b.privacyNotice ?? cur.privacyNotice, 2000),
        annual: { on: !!annualIn.on, name: clean(annualIn.name, 80) || DEFAULT_CONFIG.annual.name, courses: annualCourses, newJoinerDays: num(annualIn.newJoinerDays, 0, 365, 30) },
        gamificationOn: b.gamificationOn === undefined ? cur.gamificationOn !== false : !!b.gamificationOn,
        leaderboardOn: b.leaderboardOn === undefined ? cur.leaderboardOn !== false : !!b.leaderboardOn,
        catalogOn: b.catalogOn === undefined ? cur.catalogOn !== false : !!b.catalogOn,
    };
    await pool.query(`INSERT INTO ${S}.kv (key, value, updated_by) VALUES ('config', $1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now(), updated_by = EXCLUDED.updated_by`, [JSON.stringify(next), req.actor]);
    await audit(req.actor, 'config.save', null, { annualOn: next.annual.on, annualCourses: annualCourses.length, selfReg: next.selfReg, remOn: next.remOn });
    let enrolled = 0;
    if (next.annual.on && req.body?.applyAnnual) enrolled = await enrollAnnual(null, req.actor);
    res.json({ config: next, enrolled });
}));

/** Bulk upload of master data from the Excel template. Body: { dryRun, dept: [], ptype: [], spoc: [], org: [] }, each row
    named by text (Department, Type of Partner) so one file can add a department and the contacts in it. Matched by name:
    an existing name updates that item, a new name adds one. Lists run in order dept -> ptype -> spoc -> org. All or nothing. */
const MASTER_ORDER = ['dept', 'ptype', 'spoc', 'org'];
const yesNo = (v) => { const t = String(v ?? '').trim().toLowerCase(); return !t ? null : ['no', 'n', 'inactive', 'false', '0'].includes(t) ? false : true; };
admin.post('/master/import', editor, superOnly, wrap(async (req, res) => {
    const b = req.body || {};
    const dryRun = !!b.dryRun;
    const cur = await getMaster();
    // working copy: rows checked earlier in the file are visible to later rows (a new department for a new contact)
    const work = { dept: [...cur.dept], ptype: [...cur.ptype], spoc: [...cur.spoc], org: [...cur.org] };
    const byName = (kind, name) => work[kind].find((x) => x.name.toLowerCase() === String(name || '').trim().toLowerCase());
    const results = [];
    const plan = [];
    let total = 0;
    for (const kind of MASTER_ORDER) {
        const input = Array.isArray(b[kind]) ? b[kind].slice(0, 2000) : [];
        total += input.length;
        const seen = new Set();
        for (let i = 0; i < input.length; i += 1) {
            const r = input[i] || {};
            const label = clean(r.name, 120);
            let error = '';
            let action = 'error';
            try {
                if (seen.has(label.toLowerCase())) throw fail(400, 'Duplicate name in this sheet.');
                const item = { name: r.name };
                if (kind === 'spoc') {
                    const dept = byName('dept', r.dept);
                    if (!dept) throw fail(400, r.dept ? `Department "${clean(r.dept, 80)}" is not in master data or the Departments sheet.` : 'Department is missing.');
                    Object.assign(item, { deptId: dept.id, email: r.email, phone: r.phone });
                }
                if (kind === 'org') {
                    const pt = r.ptype ? byName('ptype', r.ptype) : null;
                    if (r.ptype && !pt) throw fail(400, `Type of partner "${clean(r.ptype, 80)}" is not in master data or the Types of Partner sheet.`);
                    Object.assign(item, { ptypeId: pt?.id || null, domains: r.domains });
                }
                const existing = byName(kind, label);
                const { name, data } = masterData(kind, item, work, existing?.id || null);
                const active = yesNo(r.active) ?? (existing ? existing.active : true);
                if (existing && existing.name === name && existing.active === active && JSON.stringify(Object.fromEntries(Object.keys(data).map((k) => [k, existing[k] ?? null]))) === JSON.stringify(Object.fromEntries(Object.keys(data).map((k) => [k, data[k] ?? null])))) action = 'same';
                else action = existing ? 'update' : 'add';
                const id = existing ? existing.id : newId(kind.slice(0, 1).toUpperCase());
                const next = { id, name, active, ...data };
                if (existing) work[kind][work[kind].indexOf(existing)] = next; else work[kind].push(next);
                if (action !== 'same') plan.push({ kind, action, id, name, data, active });
                seen.add(name.toLowerCase());
            } catch (e) {
                if (!e.status) throw e;
                error = e.message;
            }
            results.push({ kind, row: Number.isInteger(r.row) && r.row > 0 ? r.row : i + 2, name: label, action, error });
        }
    }
    if (!total) throw fail(400, 'No rows found. Use the Master Data template and keep the sheet names and column headings.');
    if (dryRun || results.some((r) => r.error)) return res.json({ results, saved: false });
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        for (const p of plan) {
            if (p.action === 'add') await client.query(`INSERT INTO ${S}.master (id, kind, name, data, active) VALUES ($1,$2,$3,$4,$5)`, [p.id, p.kind, p.name, JSON.stringify(p.data), p.active]);
            else await client.query(`UPDATE ${S}.master SET name=$3, data=$4, active=$5, updated_at=now() WHERE id=$1 AND kind=$2`, [p.id, p.kind, p.name, JSON.stringify(p.data), p.active]);
        }
        await client.query('COMMIT');
    } catch (e) {
        await client.query('ROLLBACK').catch(() => {});
        if (e.code === '23505') throw fail(409, 'A name in the file already exists. Check the file and try again.');
        throw e;
    } finally { client.release(); }
    const count = (a) => plan.filter((p) => p.action === a).length;
    await audit(req.actor, 'master.import', null, { added: count('add'), updated: count('update') });
    res.json({ results, saved: true, added: count('add'), updated: count('update'), master: await getMaster() });
}));

/** Checks one master item against the current lists. Returns { name, data } or throws a 400. */
/** selfId: the item being edited, so it does not clash with itself. */
function masterData(kind, b, m, selfId = null) {
    const name = clean(b.name, 120);
    if (name.length < 2) throw fail(400, 'Enter a name.');
    const data = {};
    if (kind === 'spoc') {
        if (!m.dept.some((d) => d.id === b.deptId)) throw fail(400, 'Choose the department first (set up departments in step 1).');
        data.deptId = b.deptId;
        data.email = core.normEmail(b.email);
        if (data.email && !core.EMAIL_RE.test(data.email)) throw fail(400, 'Enter a valid email for the contact.');
        const sameEmail = data.email && m.spoc.find((x) => x.id !== selfId && (x.email || '').toLowerCase() === data.email);
        if (sameEmail) throw fail(400, `${data.email} is already used by the Emami contact "${sameEmail.name}".`);
        data.phone = core.normPhone(b.phone);
        if (!core.phoneOk(data.phone)) throw fail(400, 'Contact phone must be 10 digits.');
    }
    if (kind === 'org') {
        if (b.ptypeId && !m.ptype.some((t) => t.id === b.ptypeId)) throw fail(400, 'Unknown type of partner.');
        data.ptypeId = b.ptypeId || null;
        const domains = [...new Set((Array.isArray(b.domains) ? b.domains : String(b.domains || '').split(/[\s,;]+/)).map(core.normDomain).filter(Boolean))];
        for (const d of domains) {
            if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d)) throw fail(400, `"${d}" is not a valid domain.`);
            if (core.PERSONAL_DOMAINS.has(d)) throw fail(400, `@${d} is a personal email domain and cannot be used.`);
            const owner = m.org.find((x) => x.id !== selfId && (x.domains || []).includes(d));
            if (owner) throw fail(400, `@${d} already belongs to the organisation "${owner.name}". A domain can belong to only one organisation.`);
        }
        if (!domains.length) throw fail(400, 'Add at least one email domain for the organisation (for example @vendor.com).');
        data.domains = domains;
    }
    return { name, data };
}

admin.post('/master/:kind', editor, superOnly, wrap(async (req, res) => {
    const kind = req.params.kind;
    if (!MASTER_KINDS.has(kind)) throw fail(400, 'Unknown master list.');
    const b = req.body || {};
    const m = await getMaster();
    const { name, data } = masterData(kind, b, m, b.id ? String(b.id) : null);
    const active = b.active !== false;
    const id = b.id ? String(b.id) : newId(kind.slice(0, 1).toUpperCase());
    try {
        if (b.id) {
            const r = await pool.query(`UPDATE ${S}.master SET name=$3, data=$4, active=$5, updated_at=now() WHERE id=$1 AND kind=$2 RETURNING id`, [id, kind, name, JSON.stringify(data), active]);
            if (!r.rows[0]) throw fail(404, 'Item not found.');
        } else {
            await pool.query(`INSERT INTO ${S}.master (id, kind, name, data, active) VALUES ($1,$2,$3,$4,$5)`, [id, kind, name, JSON.stringify(data), active]);
        }
    } catch (e) {
        if (e.code === '23505') throw fail(409, `"${name}" already exists.`);
        throw e;
    }
    await audit(req.actor, `master.${b.id ? 'edit' : 'add'}`, id, { kind, name, active });
    res.json({ id, master: await getMaster() });
}));


// ---------------- announcements (shown on learners' home page)
const annOut = (a) => ({ id: a.id, title: a.title, body: a.body, tone: a.tone, pinned: a.pinned, startsOn: a.starts_on, endsOn: a.ends_on, orgIds: Array.isArray(a.org_ids) ? a.org_ids : [], createdAt: a.created_at, createdBy: a.created_by || '' });
admin.get('/announcements', wrap(async (req, res) => {
    const { rows } = await pool.query(`SELECT id, title, body, tone, pinned, to_char(starts_on, 'YYYY-MM-DD') AS starts_on, to_char(ends_on, 'YYYY-MM-DD') AS ends_on, org_ids, created_at, created_by
        FROM ${S}.announcement ORDER BY pinned DESC, created_at DESC LIMIT 200`);
    res.json(rows.map(annOut));
}));
admin.post('/announcements', editor, wrap(async (req, res) => {
    const b = req.body || {};
    const title = clean(b.title, 160);
    const body = cleanText(b.body, 2000);
    if (!title) throw fail(400, 'Enter a title.');
    if (!body) throw fail(400, 'Enter the message.');
    const tone = ANN_TONES.has(b.tone) ? b.tone : 'info';
    const startsOn = b.startsOn ? String(b.startsOn) : null;
    const endsOn = b.endsOn ? String(b.endsOn) : null;
    if ((startsOn && !core.isYmd(startsOn)) || (endsOn && !core.isYmd(endsOn))) throw fail(400, 'The dates are not valid.');
    if (startsOn && endsOn && endsOn < startsOn) throw fail(400, 'The end date is before the start date.');
    const m = await getMaster();
    const orgs = new Set(m.org.map((o) => o.id));
    const orgIds = [...new Set((Array.isArray(b.orgIds) ? b.orgIds : []).map(String))];
    if (orgIds.some((x) => !orgs.has(x))) throw fail(400, 'Some organisations no longer exist. Refresh and try again.');
    let id = b.id ? String(b.id) : '';
    if (id) {
        const r = await pool.query(`UPDATE ${S}.announcement SET title=$2, body=$3, tone=$4, pinned=$5, starts_on=$6, ends_on=$7, org_ids=$8 WHERE id=$1 RETURNING id`,
            [id, title, body, tone, !!b.pinned, startsOn, endsOn, JSON.stringify(orgIds)]);
        if (!r.rows[0]) throw fail(404, 'Announcement not found.');
    } else {
        id = newId('A');
        await pool.query(`INSERT INTO ${S}.announcement (id, title, body, tone, pinned, starts_on, ends_on, org_ids, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
            [id, title, body, tone, !!b.pinned, startsOn, endsOn, JSON.stringify(orgIds), req.actor]);
    }
    await audit(req.actor, `announcement.${b.id ? 'edit' : 'add'}`, id, { title, orgs: orgIds.length });
    res.json({ id });
}));
admin.delete('/announcements/:id', editor, wrap(async (req, res) => {
    const { rows } = await pool.query(`DELETE FROM ${S}.announcement WHERE id = $1 RETURNING title`, [req.params.id]);
    if (!rows[0]) throw fail(404, 'Announcement not found.');
    await audit(req.actor, 'announcement.delete', req.params.id, { title: rows[0].title });
    res.json({ ok: true });
}));

// ---------------- roles (who administers Partner Academy). Super Admin only. The grant lives in Emami Apps
// (emami_apps.authorized_user_apps), so a change here is the same as one made in Admin Center and is logged in both
// the Partner Academy audit trail and Emami Apps access history.
const roleReason = 'Only a Super Admin can manage roles.';
const superRoles = (req, res, next) => (req.isSuper ? next() : res.status(403).json({ error: roleReason }));
const nameOf = (r) => [r.first_name, r.last_name].filter(Boolean).join(' ').trim() || r.uname || '';

async function roleMembers() {
    const { rows } = await pool.query(
        `SELECT au.email, au.first_name, au.last_name, au.department, au.is_active, au.access_level,
                a.role, u.name AS uname, u.last_login_at, u.photo_url,
                h.changed_by, h.occurred_at AS changed_at
           FROM emami_apps.authorized_users au
           LEFT JOIN emami_apps.authorized_user_apps a ON a.email = au.email AND a.app_id = $1
           LEFT JOIN LATERAL (SELECT name, last_login_at, photo_url FROM emami_apps.users WHERE lower(email) = au.email
                               ORDER BY last_login_at DESC NULLS LAST LIMIT 1) u ON true
           LEFT JOIN LATERAL (SELECT changed_by, occurred_at FROM emami_apps.access_change_history
                               WHERE target_email = au.email AND app_id = $1 ORDER BY occurred_at DESC LIMIT 1) h ON true
          WHERE a.role IS NOT NULL OR au.access_level = 'Super Admin'
          ORDER BY au.email`, [APP_ID]);
    return rows.map((r) => {
        const platform = r.access_level === 'Super Admin';
        const granted = ROLES.includes(String(r.role || '')) ? r.role : r.role ? 'View' : null;
        return {
            email: r.email, name: nameOf(r), department: r.department || '', active: r.is_active !== false,
            role: platform ? 'Super Admin' : granted, grantedRole: granted, platform,
            lastLogin: r.last_login_at || null, photo: r.photo_url || null,
            changedBy: r.changed_by || null, changedAt: r.changed_at || null,
        };
    });
}

admin.get('/roles', superRoles, wrap(async (req, res) => {
    const [members, hist] = await Promise.all([
        roleMembers(),
        pool.query(`SELECT target_email, changed_by, old_value, new_value, occurred_at FROM emami_apps.access_change_history
                     WHERE app_id = $1 ORDER BY occurred_at DESC LIMIT 60`, [APP_ID]),
    ]);
    res.json({
        members,
        history: hist.rows.map((h) => ({ email: h.target_email, by: h.changed_by, from: h.old_value, to: h.new_value, at: h.occurred_at })),
        roles: ROLES,
    });
}));

admin.get('/roles/candidates', superRoles, wrap(async (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase().slice(0, 80);
    if (q.length < 2) return res.json({ users: [] });
    const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    const { rows } = await pool.query(
        `SELECT au.email, au.first_name, au.last_name, au.department, u.name AS uname
           FROM emami_apps.authorized_users au
           LEFT JOIN LATERAL (SELECT name FROM emami_apps.users WHERE lower(email) = au.email LIMIT 1) u ON true
          WHERE au.is_active IS DISTINCT FROM false
            AND au.access_level IS DISTINCT FROM 'Super Admin'
            AND NOT EXISTS (SELECT 1 FROM emami_apps.authorized_user_apps a WHERE a.email = au.email AND a.app_id = $1)
            AND (au.email LIKE $2 OR lower(coalesce(au.first_name,'') || ' ' || coalesce(au.last_name,'')) LIKE $2 OR lower(coalesce(u.name,'')) LIKE $2)
          ORDER BY au.email LIMIT 20`, [APP_ID, like]);
    res.json({ users: rows.map((r) => ({ email: r.email, name: nameOf(r), department: r.department || '' })) });
}));

/** Super Admins left after a change: platform Super Admins (always) + active Partner Academy Super Admin grants. */
async function superCountWithout(email) {
    const { rows } = await pool.query(
        `SELECT count(*)::int AS n FROM emami_apps.authorized_users au
           LEFT JOIN emami_apps.authorized_user_apps a ON a.email = au.email AND a.app_id = $1
          WHERE au.is_active IS DISTINCT FROM false AND au.email <> $2
            AND (au.access_level = 'Super Admin' OR a.role = 'Super Admin')`, [APP_ID, email]);
    return rows[0].n;
}

async function roleTarget(req) {
    const email = core.normEmail(req.params.email);
    if (!email) throw fail(400, 'Enter a valid email.');
    if (email === req.actor) throw fail(400, 'You cannot change your own role. Ask another Super Admin.');
    const { rows } = await pool.query(
        `SELECT au.is_active, au.access_level, a.role FROM emami_apps.authorized_users au
           LEFT JOIN emami_apps.authorized_user_apps a ON a.email = au.email AND a.app_id = $2
          WHERE au.email = $1`, [email, APP_ID]);
    const u = rows[0];
    if (!u) throw fail(404, 'This person is not an Emami Apps user yet. Add them in Emami Apps Admin Center first.');
    if (u.access_level === 'Super Admin') throw fail(400, 'This person is an Emami Apps Super Admin, so they are always Super Admin here. Change it in Emami Apps Admin Center.');
    return { email, user: u, before: u.role || null };
}

admin.put('/roles/:email', superRoles, wrap(async (req, res) => {
    const role = String(req.body?.role || '');
    if (!ROLES.includes(role)) throw fail(400, `Role must be one of: ${ROLES.join(', ')}.`);
    const { email, user, before } = await roleTarget(req);
    if (user.is_active === false) throw fail(400, 'This Emami Apps user is deactivated. Reactivate them in Admin Center first.');
    if (before === role) return res.json({ ok: true, role });
    if (before === 'Super Admin' && (await superCountWithout(email)) < 1) throw fail(400, 'At least one Super Admin must remain.');
    await pool.query(
        `INSERT INTO emami_apps.authorized_user_apps (email, app_id, role) VALUES ($1, $2, $3)
         ON CONFLICT (email, app_id) DO UPDATE SET role = EXCLUDED.role, tiles = NULL`, [email, APP_ID, role]);
    await recordAccessChange({ targetEmail: email, changedBy: req.actor, changeType: 'APP_ROLE', appId: APP_ID, oldValue: before, newValue: role });
    await audit(req.actor, before ? 'role.change' : 'role.grant', email, { from: before, to: role });
    res.json({ ok: true, role });
}));

admin.delete('/roles/:email', superRoles, wrap(async (req, res) => {
    const { email, before } = await roleTarget(req);
    if (!before) throw fail(404, 'This person has no Partner Academy role.');
    if (before === 'Super Admin' && (await superCountWithout(email)) < 1) throw fail(400, 'At least one Super Admin must remain.');
    await pool.query('DELETE FROM emami_apps.authorized_user_apps WHERE email = $1 AND app_id = $2', [email, APP_ID]);
    await recordAccessChange({ targetEmail: email, changedBy: req.actor, changeType: 'APP_ROLE', appId: APP_ID, oldValue: before, newValue: null });
    await audit(req.actor, 'role.revoke', email, { from: before });
    res.json({ ok: true });
}));

// ---------------- analytics
admin.get('/analytics', wrap(async (req, res) => {
    const today = core.todayIst();
    const [heat, daily, rows, attempts, catalog, ratings, games] = await Promise.all([
        pool.query(`SELECT extract(isodow FROM at AT TIME ZONE 'Asia/Kolkata')::int AS dow, extract(hour FROM at AT TIME ZONE 'Asia/Kolkata')::int AS h, count(*)::int AS n
                      FROM ${S}.activity WHERE at > now() - interval '90 days' GROUP BY 1, 2`),
        pool.query(`SELECT to_char(at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS day, count(DISTINCT learner_id)::int AS active,
                           (count(*) FILTER (WHERE kind = 'complete'))::int AS completions
                      FROM ${S}.activity WHERE at > now() - interval '31 days' GROUP BY 1`),
        assignmentRows(),
        pool.query(`SELECT learner_id, module_id, score::float AS score, passed, answers FROM ${S}.quiz_attempt ORDER BY at DESC LIMIT 50000`),
        loadCatalog(),
        pool.query(`SELECT r.course_id, r.stars, r.comment, r.at, l.name FROM ${S}.rating r JOIN ${S}.learner l ON l.id = r.learner_id ORDER BY r.at DESC`),
        allGames(),
    ]);
    const heatmap = Array.from({ length: 7 }, () => Array(24).fill(0));
    for (const r of heat.rows) if (r.dow >= 1 && r.dow <= 7 && r.h >= 0 && r.h < 24) heatmap[r.dow - 1][r.h] = r.n;
    const dayMap = new Map(daily.rows.map((r) => [r.day, r]));
    const dailyOut = [];
    for (let i = 29; i >= 0; i -= 1) { const d = core.addDays(today, -i); const r = dayMap.get(d); dailyOut.push({ day: d, active: r?.active || 0, completions: r?.completions || 0 }); }

    const live = rows.filter((r) => r.learnerStatus === 'active');
    const funnel = {
        assigned: live.length,
        started: live.filter((r) => r.launches > 0 || r.status !== 'not_started').length,
        halfway: live.filter((r) => r.pct >= 50).length,
        completed: live.filter((r) => core.courseDone(r.status)).length,
    };
    const buckets = new Map(core.COMPLETION_BUCKETS.map((b) => [b, 0]));
    for (const r of rows) {
        if (!core.courseDone(r.status) || !r.completedAt || !r.assignedAt) continue;
        const d = Math.max(0, core.daysBetween(core.istDay(r.assignedAt), core.istDay(r.completedAt)));
        const b = core.completionBucket(d);
        buckets.set(b, buckets.get(b) + 1);
    }

    const byQuiz = new Map();
    for (const a of attempts.rows) { if (!byQuiz.has(a.module_id)) byQuiz.set(a.module_id, []); byQuiz.get(a.module_id).push(a); }
    const quizzes = [...catalog.modules.values()].filter((m) => m.type === 'quiz' && m.content).map((m) => {
        const list = byQuiz.get(m.id) || [];
        const learners = new Set(list.map((a) => a.learner_id));
        const passedLearners = new Set(list.filter((a) => a.passed).map((a) => a.learner_id));
        const per = new Map(m.content.questions.map((q) => [q.id, { right: 0, n: 0 }]));
        for (const a of list) {
            const ans = a.answers || {};
            const g = core.gradeQuiz(m.content, ans);
            for (const r of g.results) { if (!(r.id in ans)) continue; const x = per.get(r.id); x.n += 1; if (r.correct) x.right += 1; }
        }
        return {
            moduleId: m.id, title: m.title, attempts: list.length, learners: learners.size,
            avgScore: list.length ? Math.round((list.reduce((n, a) => n + Number(a.score), 0) / list.length) * 10) / 10 : null,
            passRate: learners.size ? Math.round((passedLearners.size / learners.size) * 100) : null,
            questions: m.content.questions.map((q) => { const x = per.get(q.id); return { id: q.id, text: q.text, correctPct: x.n ? Math.round((x.right / x.n) * 100) : null, attempts: x.n }; }),
        };
    });

    const rByCourse = new Map();
    for (const r of ratings.rows) { if (!rByCourse.has(r.course_id)) rByCourse.set(r.course_id, []); rByCourse.get(r.course_id).push(r); }
    const ratingOut = [...rByCourse.entries()].filter(([cid]) => catalog.courses.has(cid)).map(([cid, list]) => {
        const dist = [0, 0, 0, 0, 0];
        for (const r of list) if (r.stars >= 1 && r.stars <= 5) dist[r.stars - 1] += 1;
        return {
            courseId: cid, avg: Math.round((list.reduce((n, r) => n + r.stars, 0) / list.length) * 10) / 10, n: list.length, dist,
            recent: list.filter((r) => r.comment).slice(0, 5).map((r) => ({ name: core.shortName(r.name), stars: r.stars, comment: r.comment, at: r.at })),
        };
    });

    const orgXp = new Map();
    for (const g of games.list) { const k = g.orgId || null; const o = orgXp.get(k) || { orgId: k, xp: 0, learners: 0 }; o.xp += g.xp; o.learners += 1; orgXp.set(k, o); }
    res.json({
        heatmap, daily: dailyOut, funnel,
        timeToComplete: [...buckets.entries()].map(([bucket, n]) => ({ bucket, n })),
        quizzes, ratings: ratingOut,
        topLearners: games.list.slice(0, 10).map((g) => ({ learnerId: g.id, name: g.name, orgId: g.orgId, xp: g.xp, courses: g.coursesDone })),
        xpByOrg: [...orgXp.values()].sort((a, b) => b.xp - a.xp),
    });
}));

admin.get('/outbox', wrap(async (req, res) => {
    const { rows } = await pool.query(`SELECT id, to_addr, cc, subject, kind, status, error, created_at FROM ${S}.outbox ORDER BY created_at DESC LIMIT 300`);
    res.json(rows);
}));
admin.get('/audit', wrap(async (req, res) => {
    const { rows } = await pool.query(`SELECT id, at, actor, action, target, detail FROM ${S}.audit ORDER BY at DESC LIMIT 500`);
    res.json(rows);
}));

// ---------------- demo data (test servers only; see demo.js)
require('./demo')(admin, {
    pool, S, core, wrap, fail, editor, superOnly, audit, issueCertificates, getConfig,
    saveConfig: (client, value, actor) => client.query(`INSERT INTO ${S}.kv (key, value, updated_by) VALUES ('config', $1, $2)
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now(), updated_by = EXCLUDED.updated_by`, [JSON.stringify(value), actor]),
    resetGames: () => { gameCache = null; }, contentDir: CONTENT_DIR, allowed: DEMO_ALLOWED,
});

module.exports = router;
module.exports._test = { DEFAULT_CONFIG };
