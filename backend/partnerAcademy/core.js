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

// ---------------------------------------------------------------- native content (lessons and quizzes)

const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
/** Plain text for content: control characters removed (React escapes the rest when it renders). */
function txt(v, max) {
    return String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/\r\n?/g, '\n').trim().slice(0, max);
}
const cerr = (m) => Object.assign(new Error(m), { status: 400 });

/** Validate a lesson -> { blocks } with only known block types and bounded text. Throws a readable 400 error. */
function validateLesson(content) {
    const blocks = Array.isArray(content?.blocks) ? content.blocks : null;
    if (!blocks || !blocks.length) throw cerr('Add at least one block to the lesson.');
    if (blocks.length > 200) throw cerr('A lesson can have at most 200 blocks.');
    const items = (arr, maxN, maxLen, label) => {
        const out = (Array.isArray(arr) ? arr : []).map((x) => txt(x, maxLen)).filter(Boolean);
        if (!out.length) throw cerr(`The ${label} needs at least one item.`);
        if (out.length > maxN) throw cerr(`The ${label} can have at most ${maxN} items.`);
        return out;
    };
    return {
        blocks: blocks.map((b, i) => {
            const need = (v, label) => { if (!v) throw cerr(`Block ${i + 1}: enter the ${label}.`); return v; };
            switch (b?.t) {
                case 'h': return { t: 'h', text: need(txt(b.text, 200), 'heading') };
                case 'p': return { t: 'p', text: need(txt(b.text, 4000), 'paragraph text') };
                case 'list': return { t: 'list', items: items(b.items, 30, 500, 'list'), ordered: !!b.ordered };
                case 'callout': {
                    const tone = ['info', 'tip', 'warn'].includes(b.tone) ? b.tone : 'info';
                    const title = txt(b.title, 120);
                    return { t: 'callout', tone, ...(title ? { title } : {}), text: need(txt(b.text, 2000), 'callout text') };
                }
                case 'quote': { const by = txt(b.by, 120); return { t: 'quote', text: need(txt(b.text, 1000), 'quote'), ...(by ? { by } : {}) }; }
                case 'keypoints': { const title = txt(b.title, 120); return { t: 'keypoints', ...(title ? { title } : {}), items: items(b.items, 20, 500, 'key points') }; }
                case 'divider': return { t: 'divider' };
                default: throw cerr(`Block ${i + 1} has an unknown type.`);
            }
        }),
    };
}

/** Validate a quiz definition (with answers). Throws a readable 400 error. */
function validateQuiz(content) {
    const c = content || {};
    const int = (v, lo, hi, label) => {
        const n = Number(v);
        if (!Number.isInteger(n) || n < lo || n > hi) throw cerr(`${label} must be a whole number from ${lo} to ${hi}.`);
        return n;
    };
    const qs = Array.isArray(c.questions) ? c.questions : [];
    if (!qs.length) throw cerr('Add at least one question.');
    if (qs.length > 100) throw cerr('A quiz can have at most 100 questions.');
    const seen = new Set();
    const questions = qs.map((q, i) => {
        const n = i + 1;
        const id = String(q?.id || '');
        if (!ID_RE.test(id) || seen.has(id)) throw cerr(`Question ${n} has a missing or repeated id.`);
        seen.add(id);
        const type = ['single', 'multi', 'truefalse'].includes(q.type) ? q.type : null;
        if (!type) throw cerr(`Question ${n} has an unknown type.`);
        const text = txt(q.text, 1000);
        if (!text) throw cerr(`Question ${n}: enter the question.`);
        const opts = Array.isArray(q.options) ? q.options : [];
        if (opts.length < 2 || opts.length > 8) throw cerr(`Question ${n} needs 2 to 8 options.`);
        if (type === 'truefalse' && opts.length !== 2) throw cerr(`Question ${n} (true/false) needs exactly 2 options.`);
        const oseen = new Set();
        const options = opts.map((o, j) => {
            const oid = String(o?.id || '');
            if (!ID_RE.test(oid) || oseen.has(oid)) throw cerr(`Question ${n}, option ${j + 1} has a missing or repeated id.`);
            oseen.add(oid);
            const ot = txt(o.text, 500);
            if (!ot) throw cerr(`Question ${n}, option ${j + 1}: enter the option text.`);
            return { id: oid, text: ot };
        });
        const correct = [...new Set((Array.isArray(q.correct) ? q.correct : []).map(String))].filter((x) => oseen.has(x));
        if (type === 'multi' ? correct.length < 1 : correct.length !== 1) throw cerr(`Question ${n}: mark ${type === 'multi' ? 'at least one' : 'exactly one'} correct answer.`);
        const explanation = txt(q.explanation, 1000);
        return { id, type, text, options, correct, ...(explanation ? { explanation } : {}) };
    });
    const tl = c.timeLimitMin === null || c.timeLimitMin === undefined || c.timeLimitMin === '' ? null : int(c.timeLimitMin, 1, 180, 'The time limit (minutes)');
    return {
        passMark: int(c.passMark ?? 70, 0, 100, 'The pass mark'),
        shuffle: !!c.shuffle,
        attempts: int(c.attempts ?? 0, 0, 20, 'Attempts allowed'),
        showAnswers: c.showAnswers !== false,
        timeLimitMin: tl,
        questions,
    };
}

/**
 * Grade answers ({ questionId: [optionId] }) against a validated quiz. A question scores only when the chosen set equals the
 * correct set exactly. Returns { score (0-100, whole), correct, total, passed, results: [{ id, correct, given }] }.
 */
function gradeQuiz(quiz, answers) {
    const a = answers && typeof answers === 'object' ? answers : {};
    const results = quiz.questions.map((q) => {
        const valid = new Set(q.options.map((o) => o.id));
        const given = [...new Set((Array.isArray(a[q.id]) ? a[q.id] : []).map(String))].filter((x) => valid.has(x)).slice(0, 8);
        const want = new Set(q.correct);
        const correct = given.length === want.size && given.every((x) => want.has(x));
        return { id: q.id, correct, given };
    });
    const right = results.filter((r) => r.correct).length;
    const total = results.length;
    const score = total ? Math.round((right / total) * 100) : 0;
    return { score, correct: right, total, passed: score >= quiz.passMark, results };
}

// ---------------------------------------------------------------- gamification

const LEVELS = [
    { xp: 0, name: 'Newcomer' }, { xp: 300, name: 'Learner' }, { xp: 800, name: 'Achiever' },
    { xp: 1600, name: 'Expert' }, { xp: 3000, name: 'Champion' }, { xp: 5000, name: 'Legend' },
];
const XP = { module: 50, course: 200, onTime: 50 };

/** Level for an XP total: { level (1-based), levelName, levelFloorXp, nextLevelXp | null }. */
function levelFor(xp) {
    let i = 0;
    while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i += 1;
    return { level: i + 1, levelName: LEVELS[i].name, levelFloorXp: LEVELS[i].xp, nextLevelXp: i + 1 < LEVELS.length ? LEVELS[i + 1].xp : null };
}

/** Current and best run of consecutive active days. The current run counts only if it ends today or yesterday. */
function streaks(days, today) {
    const list = [...new Set((days || []).filter(isYmd))].sort();
    let best = 0; let run = 0; let prev = null;
    for (const d of list) {
        run = prev && daysBetween(prev, d) === 1 ? run + 1 : 1;
        if (run > best) best = run;
        prev = d;
    }
    const last = list[list.length - 1];
    const current = last && daysBetween(last, today) <= 1 ? run : 0;
    return { streak: current, bestStreak: best };
}

/** Timestamp (Date | ISO string) -> IST calendar day. */
const istDay = (t) => (t ? todayIst(new Date(t).getTime()) : null);

const BADGES = [
    { id: 'first_step', name: 'First Step', desc: 'Complete your first module', icon: 'step' },
    { id: 'finisher', name: 'Finisher', desc: 'Complete your first course', icon: 'finish' },
    { id: 'perfect', name: 'Perfect Score', desc: 'Score 100% in a module', icon: 'perfect' },
    { id: 'streak_7', name: 'On a Roll', desc: 'Learn on 7 days in a row', icon: 'streak' },
    { id: 'early_bird', name: 'Early Bird', desc: 'Finish a course 7 or more days before it is due', icon: 'early' },
    { id: 'compliance', name: 'Compliance Champion', desc: 'Complete every mandatory course assigned to you', icon: 'shield' },
    { id: 'scholar', name: 'Scholar', desc: 'Complete 5 courses', icon: 'scholar' },
    { id: 'quick_learner', name: 'Quick Learner', desc: 'Finish a course within a day of it being assigned', icon: 'speed' },
];

/**
 * XP, level, streaks and badges for one learner.
 * progress: [{ status, score, type, completedAt }] (every module row of the learner)
 * courses : [{ done, completedAt, due, assignedAt, cycle }] (every assigned course)
 * days    : active days YYYY-MM-DD
 */
function gameStats({ progress = [], courses = [], days = [], today }) {
    let xp = 0;
    const doneMods = progress.filter((p) => moduleDone(p.status));
    for (const p of doneMods) {
        xp += XP.module;
        if (p.type === 'quiz' && p.status === 'passed' && p.score !== null && p.score !== undefined) xp += Math.round(Number(p.score) / 2);
    }
    const doneCourses = courses.filter((c) => c.done);
    for (const c of doneCourses) {
        xp += XP.course;
        if (c.due && isYmd(c.due) && istDay(c.completedAt) && istDay(c.completedAt) <= c.due) xp += XP.onTime;
    }
    const st = streaks(days, today);
    const first = (arr) => arr.map((x) => x.completedAt).filter(Boolean).sort()[0] || null;
    const perfect = doneMods.filter((p) => Number(p.score) >= 100);
    const early = doneCourses.filter((c) => c.due && isYmd(c.due) && istDay(c.completedAt) && daysBetween(istDay(c.completedAt), c.due) >= 7);
    const quick = doneCourses.filter((c) => c.assignedAt && c.completedAt && daysBetween(istDay(c.assignedAt), istDay(c.completedAt)) <= 1);
    const cycle = courses.filter((c) => c.cycle);
    const sortedDone = doneCourses.map((c) => c.completedAt).filter(Boolean).sort();
    const earned = {
        first_step: doneMods.length ? first(doneMods) || today : null,
        finisher: doneCourses.length ? sortedDone[0] || today : null,
        perfect: perfect.length ? first(perfect) || today : null,
        streak_7: st.bestStreak >= 7 ? today : null,
        early_bird: early.length ? first(early) || today : null,
        compliance: cycle.length && cycle.every((c) => c.done) ? cycle.map((c) => c.completedAt).filter(Boolean).sort().pop() || today : null,
        scholar: doneCourses.length >= 5 ? sortedDone[4] || today : null,
        quick_learner: quick.length ? first(quick) || today : null,
    };
    return {
        xp, ...levelFor(xp), ...st,
        coursesDone: doneCourses.length,
        badges: BADGES.map((b) => ({ ...b, earned: !!earned[b.id], at: earned[b.id] ? String(earned[b.id]) : null })),
    };
}

/** Competition ranking (1, 2, 2, 4) by xp, highest first. items: [{ id, xp }] -> Map(id -> rank). */
function ranks(items) {
    const sorted = [...items].sort((a, b) => b.xp - a.xp);
    const out = new Map();
    sorted.forEach((x, i) => out.set(x.id, i > 0 && sorted[i - 1].xp === x.xp ? out.get(sorted[i - 1].id) : i + 1));
    return out;
}

/** "Ravi Kumar Sharma" -> "Ravi S." */
function shortName(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length < 2) return parts[0] || 'Learner';
    return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

/** Days from course assignment to completion -> report bucket label. */
function completionBucket(days) {
    if (days <= 1) return '≤1 day';
    if (days <= 3) return '2–3 days';
    if (days <= 7) return '4–7 days';
    if (days <= 14) return '1–2 weeks';
    if (days <= 28) return '2–4 weeks';
    return '4+ weeks';
}
const COMPLETION_BUCKETS = ['≤1 day', '2–3 days', '4–7 days', '1–2 weeks', '2–4 weeks', '4+ weeks'];

module.exports = {
    DONE, PERSONAL_DOMAINS, EMAIL_RE, REMINDER_DEFAULTS,
    todayIst, daysBetween, addDays, isYmd, normEmail, domainOf, normDomain, emailRule, normPhone, phoneOk,
    statusFromCmi, moduleDone, rollup, courseDone, lockedModules, dueState,
    remindKind, nextRem, annualDue, fyLabel, parseManifest, safeRel,
    ID_RE, validateLesson, validateQuiz, gradeQuiz, LEVELS, XP, levelFor, streaks, istDay, BADGES, gameStats, ranks, shortName,
    completionBucket, COMPLETION_BUCKETS,
};
