/*
   Emami Partner Academy — demo data (Settings -> Demo data, Super Admin only).
   Allowed only on a server with PA_OTP_TEST_MODE=1 or PA_DEMO=1, i.e. never on production by default.

   Seed creates realistic data for a presentation: master data, 42 partner learners at reserved *.example domains (never
   emailed: mail.js skips them), four native courses with real content, 60 days of simulated progress, quiz attempts,
   certificates, activity, ratings and announcements. Every demo row has an id starting with "demo-" (real ids never
   contain "-"), so Remove deletes exactly the demo data and nothing else.
*/
const crypto = require('crypto');
const fsp = require('fs/promises');
const path = require('path');
const content = require('./demoContent');

const PREFIX = 'demo-';
const did = (kind) => `${PREFIX}${kind}${crypto.randomBytes(5).toString('hex')}`;
const ri = (a, b) => crypto.randomInt(a, b + 1);
const pick = (arr) => arr[crypto.randomInt(0, arr.length)];
const chance = (pct) => crypto.randomInt(0, 100) < pct;

module.exports = function mountDemo(admin, d) {
    const { pool, S, core, wrap, fail, editor, superOnly, audit, issueCertificates, getConfig, saveConfig, resetGames, contentDir, allowed } = d;

    const guard = (req) => {
        if (!allowed) throw fail(403, 'Demo data is available only on a test server (PA_DEMO=1 or test mode).');
    };

    admin.post('/demo/seed', editor, superOnly, wrap(async (req, res) => {
        guard(req);
        const exists = await pool.query(`SELECT 1 FROM ${S}.learner WHERE id LIKE 'demo-%' LIMIT 1`);
        if (exists.rows[0]) throw fail(409, 'Demo data is already loaded. Remove it first to load it again.');
        const r = await seed(req.actor);
        resetGames();
        await audit(req.actor, 'demo.seed', null, r);
        res.json(r);
    }));

    admin.post('/demo/clear', editor, superOnly, wrap(async (req, res) => {
        guard(req);
        const r = await clear();
        resetGames();
        await audit(req.actor, 'demo.clear', null, { removed: r });
        res.json({ removed: r });
    }));

    // --------------------------------------------------------------- time helpers (IST)
    const nowMs = () => Date.now();
    /** ISO timestamp for an IST calendar day + hour:minute, never in the future. */
    function at(day, hour, minute) {
        let t = Date.parse(`${day}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00+05:30`);
        if (t > nowMs()) t = nowMs() - ri(5, 90) * 60000;
        return new Date(t).toISOString();
    }
    const WORK_HOURS = [9, 10, 10, 11, 11, 11, 12, 12, 13, 14, 15, 15, 16, 16, 17, 17, 18, 19, 20, 21];
    /** A plausible working day on/after `day` (weekends mostly skipped), not after today. */
    function workDay(day, today) {
        let x = day > today ? today : day;
        const dow = new Date(`${x}T00:00:00Z`).getUTCDay();
        if ((dow === 0 || dow === 6) && chance(80)) {
            const next = core.addDays(x, dow === 6 ? 2 : 1);
            x = next > today ? core.addDays(x, dow === 6 ? -1 : -2) : next;
        }
        return x;
    }
    const session = (day) => ({ day, hour: pick(WORK_HOURS), minute: ri(0, 59) });

    // --------------------------------------------------------------- seed
    async function seed(actor) {
        const today = core.todayIst();
        const cfg = await getConfig();
        const client = await pool.connect();
        const outCourses = [];
        const learners = [];
        const certAt = []; // [learnerId, courseId, ISO]
        try {
            await client.query('BEGIN');
            // master data (names must be unique per kind: skip names that already exist)
            const master = { ptype: new Map(), dept: new Map(), spoc: new Map(), org: new Map() };
            const addMaster = async (kind, name, data) => {
                const id = did(kind[0]);
                const r = await client.query(`INSERT INTO ${S}.master (id, kind, name, data, active) VALUES ($1,$2,$3,$4,true) ON CONFLICT DO NOTHING RETURNING id`, [id, kind, name, JSON.stringify(data)]);
                if (r.rows[0]) return id;
                const ex = await client.query(`SELECT id FROM ${S}.master WHERE kind = $1 AND lower(name) = lower($2)`, [kind, name]);
                return ex.rows[0]?.id || null;
            };
            for (const t of content.PTYPES) master.ptype.set(t, await addMaster('ptype', t, {}));
            for (const n of content.DEPTS) master.dept.set(n, await addMaster('dept', n, {}));
            for (const s of content.SPOCS) master.spoc.set(s.name, await addMaster('spoc', s.name, { deptId: master.dept.get(s.dept), email: s.email, phone: s.phone }));
            for (const o of content.ORGS) master.org.set(o.name, await addMaster('org', o.name, { ptypeId: master.ptype.get(o.ptype), domains: [o.domain] }));
            const spocIds = [...master.spoc.values()].filter(Boolean);

            // modules + courses
            const takenTitles = new Set((await client.query(`SELECT lower(title) AS t FROM ${S}.course`)).rows.map((r) => r.t));
            for (const c of content.COURSES) {
                const modIds = [];
                const mods = [];
                for (const m of c.modules) {
                    const id = did('m');
                    const valid = m.type === 'quiz' ? core.validateQuiz(m.content) : core.validateLesson(m.content);
                    await client.query(`INSERT INTO ${S}.module (id, title, type, version, launch, mastery, size, duration_min, file_name, rev, description, content, created_by)
                        VALUES ($1,$2,$3,NULL,'native',$4,0,$5,NULL,1,$6,$7,$8)`,
                    [id, m.title, m.type, m.type === 'quiz' ? valid.passMark : null, m.durationMin, m.description, JSON.stringify(valid), actor]);
                    modIds.push(id);
                    mods.push({ id, type: m.type, dur: m.durationMin, quiz: m.type === 'quiz' ? valid : null });
                }
                let title = c.title;
                if (takenTitles.has(title.toLowerCase())) title = `${title} (demo)`;
                const id = did('c');
                await client.query(`INSERT INTO ${S}.course (id, title, category, description, modules, sequential, color, created_by, catalog, objectives, level)
                    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
                [id, title, c.category, c.description, JSON.stringify(modIds), c.sequential, c.color, actor, c.catalog, JSON.stringify(c.objectives), c.level]);
                outCourses.push({ ...c, id, title, mods });
            }

            // annual cycle: use it only if the server has none, and remember the old setting for Remove
            const cyber = outCourses.find((c) => c.key === 'cyber');
            const fyEnd = `${Number(today.slice(5, 7)) >= 4 ? Number(today.slice(0, 4)) + 1 : today.slice(0, 4)}-03-31`;
            const cycleName = cfg.annual?.name || `${core.fyLabel(today)} Mandatory Training`;
            let annualChanged = false;
            if (!cfg.annual?.on && !(cfg.annual?.courses || []).length) {
                await saveConfig(client, { ...cfg, annual: { ...cfg.annual, on: true, name: cycleName, courses: [{ courseId: cyber.id, due: fyEnd }] } }, actor);
                annualChanged = true;
            }

            // learners
            const usedEmails = new Set();
            const orgList = content.ORGS.map((o) => ({ ...o, id: master.org.get(o.name) }));
            for (let i = 0; i < 42; i += 1) {
                const first = content.FIRST[i % content.FIRST.length];
                const last = pick(content.LAST);
                const org = orgList[i % orgList.length];
                let email = `${first}.${last}@${org.domain}`.toLowerCase();
                if (usedEmails.has(email)) email = `${first}.${last}${i}@${org.domain}`.toLowerCase();
                usedEmails.add(email);
                learners.push({
                    id: did('l'), name: `${first} ${last}`, email, orgId: org.id, spocId: pick(spocIds),
                    joinDate: core.addDays(today, -ri(70, 160)), phone: `9${ri(100000000, 999999999)}`, acts: [], logins: 0,
                });
            }
            await client.query(`INSERT INTO ${S}.learner (id, name, email, phone, org_id, spoc_id, status, join_date, source, created_by)
                SELECT x.id, x.name, x.email, x.phone, x.org_id, x.spoc_id, 'active', x.join_date::date, 'demo', $2
                  FROM jsonb_to_recordset($1::jsonb) AS x(id text, name text, email text, phone text, org_id text, spoc_id text, join_date text)
                ON CONFLICT DO NOTHING`,
            [JSON.stringify(learners.map((l) => ({ id: l.id, name: l.name, email: l.email, phone: l.phone, org_id: l.orgId, spoc_id: l.spocId, join_date: l.joinDate }))), actor]);

            // assignments + simulated learning
            const assignments = [];
            const progress = [];
            const attempts = [];
            const ratings = [];
            const doneKeys = [];
            const conduct = outCourses.find((c) => c.key === 'conduct');
            const privacy = outCourses.find((c) => c.key === 'privacy');
            const safety = outCourses.find((c) => c.key === 'safety');
            for (const [li, l] of learners.entries()) {
                const plan = [
                    { c: cyber, assignedDay: core.addDays(today, -ri(25, 58)), due: chance(30) ? core.addDays(today, -ri(2, 12)) : core.addDays(today, ri(4, 35)), cycle: cycleName, by: actor, auto: true },
                    { c: conduct, assignedDay: core.addDays(today, -ri(12, 45)), due: core.addDays(today, ri(-6, 28)), cycle: null, by: actor, auto: false },
                ];
                if (li % 5 === 0 || li % 7 === 0) plan.push({ c: privacy, assignedDay: core.addDays(today, -ri(5, 30)), due: null, cycle: null, by: 'self', auto: false });
                if (li % 6 === 1) plan.push({ c: safety, assignedDay: core.addDays(today, -ri(5, 30)), due: null, cycle: null, by: 'self', auto: false });
                for (const p of plan) {
                    assignments.push({ learner_id: l.id, course_id: p.c.id, due: p.due, cycle: p.cycle, auto: p.auto, assigned_at: at(p.assignedDay, ri(9, 12), ri(0, 59)), assigned_by: p.by });
                    const roll = ri(1, 100);
                    const outcome = roll <= 56 ? 'done' : roll <= 81 ? 'progress' : 'none';
                    const n = p.c.mods.length;
                    const doneCount = outcome === 'done' ? n : outcome === 'progress' ? ri(1, n - 1) : 0;
                    // stop before the due date for most completions; early birds finish soon after assignment
                    let day = core.addDays(p.assignedDay, ri(0, 5));
                    if (day > today) day = today;
                    let lastIso = null;
                    for (let i = 0; i < doneCount; i += 1) {
                        const m = p.c.mods[i];
                        const s = session(workDay(day, today));
                        const startIso = at(s.day, s.hour, s.minute);
                        l.acts.push({ at: startIso, kind: 'login' }, { at: startIso, kind: 'launch', course_id: p.c.id, module_id: m.id });
                        l.logins += 1;
                        const finishIso = at(s.day, Math.min(23, s.hour + (s.minute + m.dur > 59 ? 1 : 0)), (s.minute + m.dur) % 60);
                        if (m.type === 'quiz') {
                            const tries = chance(28) ? 2 : 1;
                            let best = null;
                            for (let t = 0; t < tries; t += 1) {
                                const pass = t === tries - 1;
                                const g = simulateQuiz(m.quiz, pass);
                                const tIso = t === 0 ? finishIso : at(s.day, Math.min(23, s.hour + 1), ri(0, 59));
                                attempts.push({ learner_id: l.id, module_id: m.id, course_id: p.c.id, at: tIso, score: g.score, passed: g.passed, answers: g.answers, sec: m.dur * 60 + ri(-120, 240) });
                                l.acts.push({ at: tIso, kind: 'quiz', course_id: p.c.id, module_id: m.id });
                                best = best === null ? g.score : Math.max(best, g.score);
                            }
                            progress.push(prow(l.id, m, 'passed', best, startIso, finishIso, tries));
                        } else {
                            progress.push(prow(l.id, m, 'completed', null, startIso, finishIso, ri(1, 2)));
                        }
                        l.acts.push({ at: finishIso, kind: 'complete', course_id: p.c.id, module_id: m.id });
                        lastIso = finishIso;
                        day = core.addDays(s.day, chance(55) ? 0 : ri(1, 3));
                    }
                    if (outcome === 'progress' && doneCount < n) {
                        const m = p.c.mods[doneCount];
                        const s = session(workDay(day, today));
                        const startIso = at(s.day, s.hour, s.minute);
                        l.acts.push({ at: startIso, kind: 'login' }, { at: startIso, kind: 'launch', course_id: p.c.id, module_id: m.id });
                        l.logins += 1;
                        if (m.type === 'quiz' && chance(45)) {
                            const g = simulateQuiz(m.quiz, false);
                            attempts.push({ learner_id: l.id, module_id: m.id, course_id: p.c.id, at: startIso, score: g.score, passed: false, answers: g.answers, sec: m.dur * 60 });
                            l.acts.push({ at: startIso, kind: 'quiz', course_id: p.c.id, module_id: m.id });
                            progress.push(prow(l.id, m, 'failed', g.score, startIso, null, 1));
                        } else {
                            progress.push(prow(l.id, m, 'incomplete', null, startIso, null, 1, Math.round(m.dur * 60 * (ri(20, 70) / 100))));
                        }
                    }
                    if (outcome === 'done') {
                        doneKeys.push([l.id, p.c.id, lastIso]);
                        if (ratings.length < 16 && chance(45)) {
                            ratings.push({ learner_id: l.id, course_id: p.c.id, stars: pick([5, 5, 5, 4, 4, 4, 4, 3, 5, 4]), comment: chance(70) ? pick(content.COMMENTS) : null, at: lastIso });
                        }
                    }
                }
            }
            // a handful of keen learners with a daily streak up to today
            for (const l of learners.slice(0, 42).filter((_, i) => i % 7 === 3)) {
                const n = ri(7, 12);
                for (let k = 0; k < n; k += 1) {
                    const day = core.addDays(today, -k);
                    l.acts.push({ at: at(day, pick([9, 10, 11, 17, 18]), ri(0, 59)), kind: 'login' });
                    l.logins += 1;
                }
            }

            await bulk(client, 'assignment', assignments, 'learner_id text, course_id text, due text, cycle text, auto boolean, assigned_at text, assigned_by text',
                'learner_id, course_id, due, cycle, auto, assigned_at, assigned_by', 'x.learner_id, x.course_id, x.due::date, x.cycle, x.auto, x.assigned_at::timestamptz, x.assigned_by');
            await bulk(client, 'progress', progress,
                'learner_id text, module_id text, status text, completion_status text, success_status text, score numeric, total_sec int, launches int, first_launch text, last_launch text, last_access text, completed_at text',
                'learner_id, module_id, status, completion_status, success_status, score, total_sec, launches, first_launch, last_launch, last_access, completed_at',
                'x.learner_id, x.module_id, x.status, x.completion_status, x.success_status, x.score, x.total_sec, x.launches, x.first_launch::timestamptz, x.last_launch::timestamptz, x.last_access::timestamptz, x.completed_at::timestamptz');
            await bulk(client, 'quiz_attempt', attempts, 'learner_id text, module_id text, course_id text, at text, score numeric, passed boolean, answers jsonb, sec int',
                'learner_id, module_id, course_id, at, score, passed, answers, sec', 'x.learner_id, x.module_id, x.course_id, x.at::timestamptz, x.score, x.passed, x.answers, greatest(x.sec, 0)');
            await bulk(client, 'rating', ratings, 'learner_id text, course_id text, stars int, comment text, at text',
                'learner_id, course_id, stars, comment, at', 'x.learner_id, x.course_id, x.stars, x.comment, x.at::timestamptz');
            const acts = learners.flatMap((l) => l.acts.map((a) => ({ learner_id: l.id, at: a.at, kind: a.kind, course_id: a.course_id || null, module_id: a.module_id || null })));
            await bulk(client, 'activity', acts, 'learner_id text, at text, kind text, course_id text, module_id text',
                'learner_id, at, kind, course_id, module_id', 'x.learner_id, x.at::timestamptz, x.kind, x.course_id, x.module_id');
            // sign-in counters from the simulated logins
            for (const l of learners) {
                const last = l.acts.map((a) => a.at).sort().pop() || null;
                await client.query(`UPDATE ${S}.learner SET logins = $2, last_login = $3 WHERE id = $1`, [l.id, l.logins, last]);
            }
            // announcements
            for (const [i, a] of content.ANNOUNCEMENTS.entries()) {
                await client.query(`INSERT INTO ${S}.announcement (id, title, body, tone, pinned, starts_on, created_at, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
                    [did('a'), a.title, a.body, a.tone, a.pinned, core.addDays(today, -20 + i * 6), at(core.addDays(today, -20 + i * 6), 10, 0), actor]);
            }
            await client.query(`INSERT INTO ${S}.kv (key, value, updated_by) VALUES ('demo', $1, $2)
                ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now(), updated_by = EXCLUDED.updated_by`,
            [JSON.stringify({ annualChanged, previousAnnual: annualChanged ? cfg.annual : null, at: new Date().toISOString() }), actor]);
            certAt.push(...doneKeys);
            await client.query('COMMIT');
        } catch (e) {
            await client.query('ROLLBACK').catch(() => {});
            throw e;
        } finally {
            client.release();
        }
        // certificates through the normal rules, dated when the course was finished
        for (const l of learners) await issueCertificates(l.id);
        for (const [lid, cid, iso] of certAt) {
            if (iso) await pool.query(`UPDATE ${S}.certificate SET issued_at = $3 WHERE learner_id = $1 AND course_id = $2`, [lid, cid, iso]);
        }
        return { learners: learners.length, courses: outCourses.length, modules: outCourses.reduce((n, c) => n + c.mods.length, 0) };
    }

    function prow(learnerId, m, status, score, startIso, finishIso, launches, sec) {
        const done = status === 'passed' || status === 'completed';
        return {
            learner_id: learnerId, module_id: m.id, status,
            completion_status: done || status === 'failed' ? 'completed' : 'incomplete',
            success_status: status === 'passed' ? 'passed' : status === 'failed' ? 'failed' : null,
            score, total_sec: sec ?? Math.max(60, m.dur * 60 + ri(-90, 300)), launches,
            first_launch: startIso, last_launch: startIso, last_access: finishIso || startIso, completed_at: done ? finishIso : null,
        };
    }

    /** Answers for a quiz that pass (or fail) its pass mark, with a realistic number of wrong questions. */
    function simulateQuiz(quiz, pass) {
        const n = quiz.questions.length;
        const options = [];
        for (let w = 0; w <= n; w += 1) {
            const score = Math.round(((n - w) / n) * 100);
            if ((score >= quiz.passMark) === pass && (pass || score >= 30)) options.push(w);
        }
        const wrongCount = pick(options.length ? options : [0]);
        const order = quiz.questions.map((q) => q.id);
        for (let i = order.length - 1; i > 0; i -= 1) { const j = crypto.randomInt(0, i + 1); [order[i], order[j]] = [order[j], order[i]]; }
        const wrong = new Set(order.slice(0, wrongCount));
        const answers = {};
        for (const q of quiz.questions) {
            if (!wrong.has(q.id)) { answers[q.id] = [...q.correct]; continue; }
            const bad = q.options.map((o) => o.id).filter((id) => !q.correct.includes(id));
            answers[q.id] = q.type === 'multi' && q.correct.length > 1 && chance(50) ? q.correct.slice(1) : [pick(bad.length ? bad : q.options.map((o) => o.id))];
        }
        const g = core.gradeQuiz(quiz, answers);
        return { score: g.score, passed: g.passed, answers };
    }

    async function bulk(client, table, rows, cols, target, select) {
        for (let i = 0; i < rows.length; i += 2000) {
            const part = rows.slice(i, i + 2000);
            if (!part.length) continue;
            await client.query(`INSERT INTO ${S}.${table} (${target}) SELECT ${select} FROM jsonb_to_recordset($1::jsonb) AS x(${cols}) ON CONFLICT DO NOTHING`, [JSON.stringify(part)]);
        }
    }

    // --------------------------------------------------------------- clear
    async function clear() {
        const client = await pool.connect();
        let removed = 0;
        let courseIds = [];
        try {
            await client.query('BEGIN');
            courseIds = (await client.query(`SELECT id FROM ${S}.course WHERE id LIKE 'demo-%'`)).rows.map((r) => r.id);
            const del = async (sql) => { removed += (await client.query(sql)).rowCount; };
            await del(`DELETE FROM ${S}.activity WHERE learner_id LIKE 'demo-%' OR course_id LIKE 'demo-%' OR module_id LIKE 'demo-%'`);
            await del(`DELETE FROM ${S}.quiz_attempt WHERE learner_id LIKE 'demo-%' OR module_id LIKE 'demo-%'`);
            await del(`DELETE FROM ${S}.rating WHERE learner_id LIKE 'demo-%' OR course_id LIKE 'demo-%'`);
            await del(`DELETE FROM ${S}.certificate WHERE learner_id LIKE 'demo-%' OR course_id LIKE 'demo-%'`);
            await del(`DELETE FROM ${S}.progress WHERE learner_id LIKE 'demo-%' OR module_id LIKE 'demo-%'`);
            await del(`DELETE FROM ${S}.assignment WHERE learner_id LIKE 'demo-%' OR course_id LIKE 'demo-%'`);
            await del(`DELETE FROM ${S}.outbox WHERE learner_id LIKE 'demo-%'`);
            await del(`DELETE FROM ${S}.learner WHERE id LIKE 'demo-%'`);
            await del(`DELETE FROM ${S}.course WHERE id LIKE 'demo-%'`);
            await del(`DELETE FROM ${S}.module WHERE id LIKE 'demo-%'`);
            await del(`DELETE FROM ${S}.announcement WHERE id LIKE 'demo-%'`);
            await del(`DELETE FROM ${S}.master WHERE id LIKE 'demo-%'`);
            // annual cycle: restore what was there before demo data, and drop deleted demo courses from it
            const kv = (await client.query(`SELECT value FROM ${S}.kv WHERE key = 'demo'`)).rows[0]?.value || null;
            const cfg = await getConfig();
            let annual = { ...cfg.annual, courses: (cfg.annual?.courses || []).filter((x) => !String(x.courseId).startsWith(PREFIX)) };
            if (kv?.annualChanged && kv.previousAnnual && !annual.courses.length) annual = kv.previousAnnual;
            await saveConfig(client, { ...cfg, annual }, 'demo.clear');
            await client.query(`DELETE FROM ${S}.kv WHERE key = 'demo'`);
            await client.query('COMMIT');
        } catch (e) {
            await client.query('ROLLBACK').catch(() => {});
            throw e;
        } finally {
            client.release();
        }
        for (const id of courseIds) {
            for (const ext of ['png', 'jpg', 'webp']) await fsp.rm(path.join(contentDir, 'covers', `${id}.${ext}`), { force: true }).catch(() => {});
        }
        return removed;
    }
};
