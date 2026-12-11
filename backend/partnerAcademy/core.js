/*
   Emami Partner Academy — pure rules (no database, no I/O), shared by the routes in index.js and the tests in
   test/partnerAcademy.test.js. Same rules as Soma Dutta's prototype (lms-r18): course status is calculated from module
   progress, never stored; a due date never locks a course; reminders follow remindKind().
*/

const DAY = 86400000;
const DONE = new Set(['passed', 'completed']);
const PERSONAL_DOMAINS = new Set([
    'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.in', 'yahoo.in', 'ymail.com', 'rediffmail.com', 'rediff.com',
    'outlook.com', 'outlook.in', 'hotmail.com', 'hotmail.co.in', 'live.com', 'live.in', 'msn.com', 'icloud.com', 'me.com',
    'mac.com', 'aol.com', 'protonmail.com', 'proton.me', 'zoho.com', 'zohomail.in', 'gmx.com', 'gmx.net', 'mail.com',
    'yandex.com', 'yandex.ru', 'tutanota.com', 'inbox.com', 'hey.com', 'fastmail.com', 'sify.com', 'indiatimes.com',
]);
const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;

/** Today in IST as YYYY-MM-DD (due dates are calendar days in India). */
function todayIst(now = Date.now()) {
    return new Date(now + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}
/** Whole days from a to b (YYYY-MM-DD). */
function daysBetween(a, b) {
    return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);
}
function addDays(ymd, n) {
    return new Date(Date.parse(`${ymd}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
}
const isYmd = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

function normEmail(e) {
    return String(e || '').trim().toLowerCase();
}
function domainOf(email) {
    const e = normEmail(email);
    const at = e.lastIndexOf('@');
    return at > 0 ? e.slice(at + 1) : '';
}
function normDomain(d) {
    return String(d || '').trim().toLowerCase().replace(/^@+/, '');
}

/**
 * Can this email sign in / be registered for this organisation?
 * Personal domains are always refused; when the organisation lists domains, the email's domain must be one of them.
 * Returns '' when fine, else the reason.
 */
function emailRule(email, org) {
    const e = normEmail(email);
    if (!EMAIL_RE.test(e)) return 'Enter a valid email ID.';
    const d = domainOf(e);
    if (PERSONAL_DOMAINS.has(d)) return 'Personal email IDs (Gmail, Yahoo, Outlook and similar) are not allowed. Use your official email ID.';
    if (org) {
        const domains = (org.domains || []).map(normDomain).filter(Boolean);
        if (domains.length && !domains.includes(d)) return `The email domain must be one of ${org.name}'s domains: ${domains.map((x) => '@' + x).join(', ')}.`;
    }
    return '';
}

function normPhone(p) {
    const digits = String(p || '').replace(/\D/g, '');
    if (!digits) return '';
    const ten = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits.length === 11 && digits.startsWith('0') ? digits.slice(1) : digits;
    return ten;
}
const phoneOk = (p) => !p || /^[6-9]\d{9}$/.test(p);

// ---------------------------------------------------------------- SCORM / progress

/**
 * One commit from the player -> the module status fields we keep.
 * cmi: the flat key/value map the course set (SCORM 1.2 cmi.core.* or SCORM 2004 cmi.*), or for a video
 * { 'video.pct', 'video.pos', 'video.max' }.
 * prev: the stored progress row (or null). mastery: pass mark 0-100 or null.
 * A module that is already completed/passed is never downgraded by a later review.
 */
function statusFromCmi(type, version, cmi, prev, mastery, videoDonePct = 95) {
    const p = prev || {};
    let status = p.status || 'not_attempted';
    let score = p.score ?? null;
    let completion = p.completion_status || null;
    let success = p.success_status || null;
    const num = (v) => (v === undefined || v === null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

    if (type === 'video') {
        const pct = Math.max(0, Math.min(100, num(cmi['video.max']) ?? 0));
        status = pct >= videoDonePct ? 'completed' : pct > 0 || status !== 'not_attempted' ? 'incomplete' : 'not_attempted';
        completion = status === 'completed' ? 'completed' : 'incomplete';
    } else if (version === '2004') {
        const c = cmi['cmi.completion_status'];
        const s = cmi['cmi.success_status'];
        const scaled = num(cmi['cmi.score.scaled']);
        const raw = num(cmi['cmi.score.raw']);
        const max = num(cmi['cmi.score.max']);
        if (c) completion = c;
        if (s) success = s;
        if (scaled !== null) score = Math.round(scaled * 1000) / 10;
        else if (raw !== null) score = max ? Math.round((raw / max) * 1000) / 10 : raw;
        if (success !== 'passed' && success !== 'failed' && mastery !== null && mastery !== undefined && score !== null && completion === 'completed') {
            success = score >= mastery ? 'passed' : 'failed';
        }
        if (success === 'passed') status = 'passed';
        else if (success === 'failed') status = 'failed';
        else if (completion === 'completed') status = 'completed';
        else if (completion === 'incomplete' || completion === 'not attempted' || c || Object.keys(cmi).length) status = 'incomplete';
    } else {
        // SCORM 1.2
        const ls = cmi['cmi.core.lesson_status'];
        const raw = num(cmi['cmi.core.score.raw']);
        const max = num(cmi['cmi.core.score.max']);
        if (raw !== null) score = max && max !== 100 ? Math.round((raw / max) * 1000) / 10 : raw;
        let st = ls || null;
        if ((st === 'completed' || !st) && mastery !== null && mastery !== undefined && raw !== null) st = score >= mastery ? 'passed' : 'failed';
        if (st === 'passed' || st === 'completed' || st === 'failed') status = st;
        else if (st === 'incomplete' || st === 'browsed' || Object.keys(cmi).length) status = 'incomplete';
        completion = status === 'passed' || status === 'completed' ? 'completed' : 'incomplete';
        success = status === 'passed' ? 'passed' : status === 'failed' ? 'failed' : 'unknown';
    }
    // never downgrade a finished module
    if (DONE.has(p.status) && !DONE.has(status)) {
        return { status: p.status, score: p.score ?? score, completion_status: p.completion_status || 'completed', success_status: p.success_status || success };
    }
    return { status, score, completion_status: completion, success_status: success };
}

const moduleDone = (st) => DONE.has(st);

/**
 * Course roll-up from its module progress rows.
 * modules: ordered module ids; progress: { [moduleId]: row }.
 */
function rollup(modules, progress) {
    const ids = Array.isArray(modules) ? modules : [];
    let done = 0; let started = 0; let failed = 0; let anyPassed = false;
    let scoreSum = 0; let scoreN = 0; let totalSec = 0; let launches = 0;
    let firstLaunch = null; let lastAccess = null; let completedAt = null;
    for (const id of ids) {
        const p = progress[id];
        if (!p) continue;
        if (moduleDone(p.status)) { done += 1; if (p.status === 'passed') anyPassed = true; if (!completedAt || (p.completed_at && p.completed_at > completedAt)) completedAt = p.completed_at || completedAt; }
        if (p.status === 'failed') failed += 1;
        if (p.status && p.status !== 'not_attempted') started += 1;
        if (p.score !== null && p.score !== undefined) { scoreSum += Number(p.score); scoreN += 1; }
        totalSec += Number(p.total_sec || 0);
        launches += Number(p.launches || 0);
        if (p.first_launch && (!firstLaunch || p.first_launch < firstLaunch)) firstLaunch = p.first_launch;
        if (p.last_access && (!lastAccess || p.last_access > lastAccess)) lastAccess = p.last_access;
    }
    const total = ids.length;
    let status = 'not_started';
    if (total && done === total) status = anyPassed ? 'passed' : 'completed';
    else if (failed) status = 'failed';
    else if (started) status = 'in_progress';
    return {
        status, done, total, pct: total ? Math.round((done / total) * 100) : 0,
        score: scoreN ? Math.round((scoreSum / scoreN) * 10) / 10 : null,
        totalSec, launches, firstLaunch, lastAccess, completedAt: status === 'passed' || status === 'completed' ? completedAt : null,
    };
}
const courseDone = (st) => st === 'passed' || st === 'completed';

/** In a sequential course, module i is locked until every module before it is done. */
function lockedModules(course, progress) {
    const locked = new Set();
    if (!course || !course.sequential) return locked;
    let open = true;
    for (const id of course.modules || []) {
        if (!open) locked.add(id);
        if (!moduleDone(progress[id]?.status)) open = false;
    }
    return locked;
}

function dueState(due, status, today) {
    if (courseDone(status) || !due) return { overdue: false, daysLeft: null };
    const d = daysBetween(today, due);
    return { overdue: d < 0, daysLeft: d };
}

// ---------------------------------------------------------------- reminders

const REMINDER_DEFAULTS = { remOn: true, remBefore: 3, remEvery: 7, remMax: 6, remCc: true };

/**
 * Which reminder (if any) is due today for one assignment: 'before' | 'overdue' | null.
 * a: { due, rem }, status: course roll-up status, learnerActive: bool, s: reminder settings.
 * rem keeps { due, before, lastOver, n, count, last, lastKind }. Changing the due date restarts the cycle.
 */
function remindKind(a, status, learnerActive, s, today) {
    const set = { ...REMINDER_DEFAULTS, ...(s || {}) };
    if (!set.remOn || !learnerActive || courseDone(status) || !isYmd(a.due)) return null;
    const rem = a.rem && a.rem.due === a.due ? a.rem : {};
    const d = daysBetween(today, a.due);
    if (d >= 0) {
        if (set.remBefore > 0 && d <= set.remBefore && !rem.before) return 'before';
        return null;
    }
    const n = Number(rem.n || 0);
    if (set.remMax > 0 && n >= set.remMax) return null;
    if (rem.lastOver && daysBetween(rem.lastOver, today) < Math.max(1, set.remEvery)) return null;
    return 'overdue';
}

/** The new rem object after a reminder of `kind` went out today. */
function nextRem(a, kind, today, manual = false) {
    const rem = a.rem && a.rem.due === a.due ? { ...a.rem } : { due: a.due };
    rem.due = a.due;
    rem.count = Number(rem.count || 0) + 1;
    rem.last = today;
    rem.lastKind = kind;
    if (manual) rem.manual = Number(rem.manual || 0) + 1;
    if (kind === 'before') rem.before = today;
    if (kind === 'overdue') { rem.lastOver = today; rem.n = Number(rem.n || 0) + 1; }
    return rem;
}

// ---------------------------------------------------------------- annual cycle

/**
 * Due date for an annual-cycle course for a learner who joined on joinDate:
 * the cycle deadline, or joinDate + newJoinerDays when that is later (new joiners get time to finish).
 */
function annualDue(cycleDue, joinDate, newJoinerDays) {
    if (!isYmd(cycleDue)) return null;
    if (!isYmd(joinDate) || !newJoinerDays) return cycleDue;
    const nj = addDays(joinDate, Number(newJoinerDays));
    return nj > cycleDue ? nj : cycleDue;
}

/** Financial year label for a date, e.g. 2026-12-11 -> FY 2026-27. */
function fyLabel(ymd) {
    const y = Number(ymd.slice(0, 4));
    const m = Number(ymd.slice(5, 7));
    const start = m >= 4 ? y : y - 1;
    return `FY ${start}-${String(start + 1).slice(2)}`;
}

// ---------------------------------------------------------------- SCORM manifest

function attr(tag, name) {
    const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i').exec(tag);
    return m ? (m[2] ?? m[3] ?? '') : null;
}
function decodeXml(s) {
    return String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').trim();
}

/**
 * imsmanifest.xml -> { version: '1.2' | '2004', title, launch, mastery } or throws with a readable message.
 * Launch = href of the resource the first item of the default organisation points to (+ its parameters).
 */
function parseManifest(xml) {
    const text = String(xml || '').replace(/<!--[\s\S]*?-->/g, '');
    if (!/<manifest[\s>]/i.test(text)) throw new Error('imsmanifest.xml is not a SCORM manifest (no <manifest> element).');
    const sv = /<(?:\w+:)?schemaversion>\s*([^<]+)</i.exec(text);
    const svText = sv ? sv[1].trim() : '';
    const is2004 = /2004|CAM 1\.3/i.test(svText) || /adlcp_v1p3|imsss|adlseq/i.test(text);
    const version = is2004 ? '2004' : '1.2';

    const orgsTag = /<(?:\w+:)?organizations\b[^>]*>/i.exec(text);
    const defOrg = orgsTag ? attr(orgsTag[0], 'default') : null;
    const orgRe = /<(?:\w+:)?organization\b[^>]*>([\s\S]*?)<\/(?:\w+:)?organization>/gi;
    let org = null; let m;
    while ((m = orgRe.exec(text))) {
        const id = attr(m[0].slice(0, m[0].indexOf('>') + 1), 'identifier');
        if (!org || (defOrg && id === defOrg)) org = m;
        if (defOrg && id === defOrg) break;
    }
    let title = '';
    let ref = null; let params = '';
    let mastery = null;
    if (org) {
        const t = /<(?:\w+:)?title>([\s\S]*?)<\/(?:\w+:)?title>/i.exec(org[1]);
        title = t ? decodeXml(t[1]) : '';
        const itemRe = /<(?:\w+:)?item\b[^>]*>/gi;
        let it;
        while ((it = itemRe.exec(org[1]))) {
            const r = attr(it[0], 'identifierref');
            if (r) { ref = r; params = attr(it[0], 'parameters') || ''; break; }
        }
        const ms = /<(?:\w+:)?masteryscore>\s*([\d.]+)\s*</i.exec(org[1]);
        if (ms) mastery = Number(ms[1]);
        const mn = /<(?:\w+:)?minNormalizedMeasure>\s*([\d.]+)\s*</i.exec(org[1]);
        if (mastery === null && mn) mastery = Math.round(Number(mn[1]) * 100);
    }
    const resRe = /<(?:\w+:)?resource\b[^>]*>/gi;
    let launch = ''; let firstSco = ''; let firstAny = ''; let r2;
    let base = '';
    const resourcesTag = /<(?:\w+:)?resources\b[^>]*>/i.exec(text);
    if (resourcesTag) base = attr(resourcesTag[0], 'xml:base') || '';
    while ((r2 = resRe.exec(text))) {
        const id = attr(r2[0], 'identifier');
        const href = attr(r2[0], 'href');
        const rb = attr(r2[0], 'xml:base') || '';
        if (!href) continue;
        if (ref && id === ref) { launch = base + rb + href; break; }
        if (!firstAny) firstAny = base + rb + href;
        if (!firstSco && /scormtype\s*=\s*["']sco["']/i.test(r2[0])) firstSco = base + rb + href;
    }
    if (!launch) launch = firstSco || firstAny;
    if (!launch) throw new Error('The manifest has no launchable resource (no <resource href="…">).');
    if (params) launch += (params.startsWith('?') || params.startsWith('#') ? '' : (launch.includes('?') ? '&' : '?')) + params;
    if (/^[a-z]+:/i.test(launch) || launch.startsWith('/') || launch.split(/[?#]/)[0].split('/').includes('..')) throw new Error('The manifest launch address must be a file inside the package.');
    return { version, title, launch: decodeXml(launch), mastery: mastery !== null && mastery >= 0 && mastery <= 100 ? mastery : null };
}

/** Safe relative path inside a package: no absolute paths, no .., no backslashes, no NUL, no hidden segments except .well-known is irrelevant. */
function safeRel(p) {
    const s = String(p || '');
    if (!s || s.includes('\0') || s.includes('\\') || s.startsWith('/')) return false;
    const parts = s.split('/');
    return parts.every((x) => x !== '..' && x !== '.');
}

module.exports = {
    DONE, PERSONAL_DOMAINS, EMAIL_RE, REMINDER_DEFAULTS,
    todayIst, daysBetween, addDays, isYmd, normEmail, domainOf, normDomain, emailRule, normPhone, phoneOk,
    statusFromCmi, moduleDone, rollup, courseDone, lockedModules, dueState,
    remindKind, nextRem, annualDue, fyLabel, parseManifest, safeRel,
};
