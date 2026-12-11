const test = require('node:test');
const assert = require('node:assert');
const core = require('../partnerAcademy/core');

test('emailRule: personal domains refused, organisation domains enforced', () => {
    assert.match(core.emailRule('a@gmail.com', null), /Personal/);
    assert.match(core.emailRule('not-an-email', null), /valid/);
    assert.strictEqual(core.emailRule('ravi@vendor.co.in', { name: 'Vendor', domains: ['vendor.co.in'] }), '');
    assert.match(core.emailRule('ravi@other.com', { name: 'Vendor', domains: ['@vendor.co.in'] }), /Vendor's domains/);
    assert.strictEqual(core.emailRule('ravi@other.com', { name: 'Vendor', domains: [] }), '');
});

test('normPhone / phoneOk', () => {
    assert.strictEqual(core.normPhone('+91 98765 43210'), '9876543210');
    assert.strictEqual(core.normPhone('09876543210'), '9876543210');
    assert.ok(core.phoneOk('9876543210'));
    assert.ok(!core.phoneOk('12345'));
    assert.ok(core.phoneOk(''));
});

test('statusFromCmi: SCORM 1.2 status, mastery and no downgrade', () => {
    assert.strictEqual(core.statusFromCmi('scorm', '1.2', { 'cmi.core.lesson_status': 'incomplete' }, null, null).status, 'incomplete');
    assert.strictEqual(core.statusFromCmi('scorm', '1.2', { 'cmi.core.lesson_status': 'completed', 'cmi.core.score.raw': '85' }, null, 80).status, 'passed');
    assert.strictEqual(core.statusFromCmi('scorm', '1.2', { 'cmi.core.lesson_status': 'completed', 'cmi.core.score.raw': '60' }, null, 80).status, 'failed');
    assert.strictEqual(core.statusFromCmi('scorm', '1.2', { 'cmi.core.lesson_status': 'passed' }, null, null).status, 'passed');
    const prev = { status: 'passed', score: 90 };
    const again = core.statusFromCmi('scorm', '1.2', { 'cmi.core.lesson_status': 'incomplete' }, prev, null);
    assert.strictEqual(again.status, 'passed');
    assert.strictEqual(again.score, 90);
});

test('statusFromCmi: SCORM 2004 completion / success', () => {
    assert.strictEqual(core.statusFromCmi('scorm', '2004', { 'cmi.completion_status': 'completed', 'cmi.success_status': 'unknown' }, null, null).status, 'completed');
    assert.strictEqual(core.statusFromCmi('scorm', '2004', { 'cmi.completion_status': 'completed', 'cmi.success_status': 'passed', 'cmi.score.scaled': '0.9' }, null, null).score, 90);
    assert.strictEqual(core.statusFromCmi('scorm', '2004', { 'cmi.completion_status': 'completed', 'cmi.score.scaled': '0.5' }, null, 70).status, 'failed');
    assert.strictEqual(core.statusFromCmi('scorm', '2004', { 'cmi.completion_status': 'incomplete' }, null, null).status, 'incomplete');
});

test('statusFromCmi: video completes at the watched threshold', () => {
    assert.strictEqual(core.statusFromCmi('video', null, { 'video.max': '50' }, null, null, 95).status, 'incomplete');
    assert.strictEqual(core.statusFromCmi('video', null, { 'video.max': '96' }, null, null, 95).status, 'completed');
});

test('rollup + lockedModules', () => {
    const p = { a: { status: 'completed', total_sec: 60, completed_at: '2026-12-01' }, b: { status: 'passed', score: 80, total_sec: 30, completed_at: '2026-12-05' } };
    const r = core.rollup(['a', 'b'], p);
    assert.strictEqual(r.status, 'passed');
    assert.strictEqual(r.pct, 100);
    assert.strictEqual(r.totalSec, 90);
    assert.strictEqual(r.completedAt, '2026-12-05');
    assert.strictEqual(core.rollup(['a', 'b', 'c'], p).status, 'in_progress');
    assert.strictEqual(core.rollup(['x'], {}).status, 'not_started');
    assert.strictEqual(core.rollup(['a', 'f'], { ...p, f: { status: 'failed' } }).status, 'failed');
    const locked = core.lockedModules({ sequential: true, modules: ['a', 'c', 'd'] }, p);
    assert.deepStrictEqual([...locked], ['d']);
    assert.strictEqual(core.lockedModules({ sequential: false, modules: ['c', 'd'] }, {}).size, 0);
});

test('dueState: overdue never applies to a completed course', () => {
    assert.deepStrictEqual(core.dueState('2026-12-01', 'in_progress', '2026-12-11'), { overdue: true, daysLeft: -10 });
    assert.deepStrictEqual(core.dueState('2026-12-01', 'completed', '2026-12-11'), { overdue: false, daysLeft: null });
    assert.strictEqual(core.dueState('2026-12-20', 'not_started', '2026-12-11').daysLeft, 9);
});

test('remindKind: before, overdue every N days, max, completed and due-date change', () => {
    const s = { remOn: true, remBefore: 3, remEvery: 7, remMax: 2 };
    assert.strictEqual(core.remindKind({ due: '2026-12-14', rem: null }, 'in_progress', true, s, '2026-12-11'), 'before');
    assert.strictEqual(core.remindKind({ due: '2026-12-20', rem: null }, 'in_progress', true, s, '2026-12-11'), null);
    const a = { due: '2026-12-14' };
    a.rem = core.nextRem(a, 'before', '2026-12-11');
    assert.strictEqual(core.remindKind(a, 'in_progress', true, s, '2026-12-12'), null);
    assert.strictEqual(core.remindKind(a, 'in_progress', true, s, '2026-12-15'), 'overdue');
    a.rem = core.nextRem(a, 'overdue', '2026-12-15');
    assert.strictEqual(core.remindKind(a, 'in_progress', true, s, '2026-12-20'), null);
    assert.strictEqual(core.remindKind(a, 'in_progress', true, s, '2026-12-22'), 'overdue');
    a.rem = core.nextRem(a, 'overdue', '2026-12-22');
    assert.strictEqual(core.remindKind(a, 'in_progress', true, s, '2026-12-30'), null, 'stops after remMax');
    assert.strictEqual(core.remindKind(a, 'completed', true, s, '2026-12-15'), null);
    assert.strictEqual(core.remindKind(a, 'in_progress', false, s, '2026-12-15'), null);
    assert.strictEqual(core.remindKind({ due: '2027-01-02', rem: a.rem }, 'in_progress', true, s, '2026-12-30'), 'before', 'new due date restarts');
    assert.strictEqual(core.remindKind({ due: '2026-12-14', rem: null }, 'in_progress', true, { ...s, remOn: false }, '2026-12-11'), null);
});

test('annualDue + fyLabel', () => {
    assert.strictEqual(core.annualDue('2027-03-31', '2026-04-10', 30), '2027-03-31');
    assert.strictEqual(core.annualDue('2027-03-31', '2027-03-20', 30), '2027-04-19');
    assert.strictEqual(core.fyLabel('2026-12-11'), 'FY 2026-27');
    assert.strictEqual(core.fyLabel('2027-02-01'), 'FY 2026-27');
});

test('parseManifest: SCORM 1.2 and 2004, launch and mastery', () => {
    const m12 = `<?xml version="1.0"?><manifest identifier="m" xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2">
      <metadata><schema>ADL SCORM</schema><schemaversion>1.2</schemaversion></metadata>
      <organizations default="o1"><organization identifier="o1"><title>Cyber &amp; Security</title>
        <item identifier="i1" identifierref="r1"><title>Intro</title><adlcp:masteryscore>80</adlcp:masteryscore></item></organization></organizations>
      <resources><resource identifier="r1" type="webcontent" adlcp:scormtype="sco" href="res/index.html"/></resources></manifest>`;
    assert.deepStrictEqual(core.parseManifest(m12), { version: '1.2', title: 'Cyber & Security', launch: 'res/index.html', mastery: 80 });
    const m04 = `<manifest identifier="m"><metadata><schemaversion>2004 4th Edition</schemaversion></metadata>
      <organizations default="B"><organization identifier="A"><title>Wrong</title><item identifier="x" identifierref="ra"/></organization>
      <organization identifier="B"><title>Right</title><item identifier="y" identifierref="rb" parameters="?lang=en"/></organization></organizations>
      <resources><resource identifier="ra" href="a.html"/><resource identifier="rb" adlcp:scormType="sco" href="story.html"/></resources></manifest>`;
    const r = core.parseManifest(m04);
    assert.strictEqual(r.version, '2004');
    assert.strictEqual(r.title, 'Right');
    assert.strictEqual(r.launch, 'story.html?lang=en');
    assert.throws(() => core.parseManifest('<x/>'), /not a SCORM manifest/);
    assert.throws(() => core.parseManifest('<manifest><resources><resource identifier="r" href="../evil.html"/></resources></manifest>'), /inside the package/);
});

test('safeRel blocks traversal', () => {
    assert.ok(core.safeRel('res/index.html'));
    assert.ok(!core.safeRel('../x'));
    assert.ok(!core.safeRel('/etc/passwd'));
    assert.ok(!core.safeRel('a\\b'));
    assert.ok(!core.safeRel('a/./b'));
});

// ---------------------------------------------------------------- pro: native content, grading, gamification
const QUIZ = {
    passMark: 70, shuffle: true, attempts: 3, showAnswers: true, timeLimitMin: null,
    questions: [
        { id: 'q1', type: 'single', text: 'One?', options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }], correct: ['a'] },
        { id: 'q2', type: 'multi', text: 'Two?', options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }], correct: ['a', 'c'] },
        { id: 'q3', type: 'truefalse', text: 'Three?', options: [{ id: 't', text: 'True' }, { id: 'f', text: 'False' }], correct: ['f'] },
    ],
};

test('validateQuiz: accepts a good quiz, rejects bad structure', () => {
    const v = core.validateQuiz(QUIZ);
    assert.strictEqual(v.questions.length, 3);
    assert.strictEqual(v.passMark, 70);
    assert.throws(() => core.validateQuiz({ ...QUIZ, questions: [] }), /at least one question/);
    assert.throws(() => core.validateQuiz({ ...QUIZ, passMark: 120 }), /pass mark/);
    assert.throws(() => core.validateQuiz({ ...QUIZ, questions: [{ ...QUIZ.questions[0], correct: ['a', 'b'] }] }), /exactly one/);
    assert.throws(() => core.validateQuiz({ ...QUIZ, questions: [{ ...QUIZ.questions[1], correct: ['zz'] }] }), /at least one/);
    assert.throws(() => core.validateQuiz({ ...QUIZ, questions: [{ ...QUIZ.questions[0], id: 'bad id!' }] }), /id/);
    assert.throws(() => core.validateQuiz({ ...QUIZ, questions: [{ ...QUIZ.questions[2], options: [{ id: 't', text: 'T' }, { id: 'f', text: 'F' }, { id: 'x', text: 'X' }] }] }), /exactly 2/);
    assert.throws(() => core.validateQuiz({ ...QUIZ, questions: [QUIZ.questions[0], QUIZ.questions[0]] }), /repeated/);
});

test('validateLesson: only known blocks, text bounded', () => {
    const v = core.validateLesson({ blocks: [{ t: 'h', text: ' Title ' }, { t: 'list', items: ['a', '', 'b'] }, { t: 'divider' }, { t: 'callout', tone: 'bogus', text: 'x' }] });
    assert.deepStrictEqual(v.blocks[0], { t: 'h', text: 'Title' });
    assert.deepStrictEqual(v.blocks[1].items, ['a', 'b']);
    assert.strictEqual(v.blocks[3].tone, 'info');
    assert.throws(() => core.validateLesson({ blocks: [] }), /at least one block/);
    assert.throws(() => core.validateLesson({ blocks: [{ t: 'script', text: 'x' }] }), /unknown type/);
    assert.throws(() => core.validateLesson({ blocks: [{ t: 'p', text: '   ' }] }), /enter/);
    assert.strictEqual(core.validateLesson({ blocks: [{ t: 'p', text: 'x'.repeat(5000) }] }).blocks[0].text.length, 4000);
});

test('gradeQuiz: exact set match only, unknown options ignored', () => {
    const quiz = core.validateQuiz(QUIZ);
    let g = core.gradeQuiz(quiz, { q1: ['a'], q2: ['c', 'a'], q3: ['f'] });
    assert.strictEqual(g.score, 100);
    assert.ok(g.passed);
    g = core.gradeQuiz(quiz, { q1: ['a'], q2: ['a'], q3: ['f'] }); // partial multi = wrong
    assert.strictEqual(g.score, 67);
    assert.ok(!g.passed);
    g = core.gradeQuiz(quiz, { q1: ['a', 'zz'], q2: ['a', 'b', 'c'], q3: [] });
    assert.deepStrictEqual(g.results.map((r) => r.correct), [true, false, false]);
    assert.strictEqual(core.gradeQuiz(quiz, null).score, 0);
});

test('levels and XP', () => {
    assert.deepStrictEqual(core.levelFor(0), { level: 1, levelName: 'Newcomer', levelFloorXp: 0, nextLevelXp: 300 });
    assert.strictEqual(core.levelFor(800).levelName, 'Achiever');
    assert.strictEqual(core.levelFor(99999).nextLevelXp, null);
    const g = core.gameStats({
        today: '2026-12-11',
        progress: [
            { status: 'completed', score: null, type: 'lesson', completedAt: '2026-12-01T06:00:00.000Z' },
            { status: 'passed', score: 90, type: 'quiz', completedAt: '2026-12-01T07:00:00.000Z' },
            { status: 'incomplete', score: null, type: 'lesson', completedAt: null },
        ],
        courses: [{ done: true, completedAt: '2026-12-01T07:00:00.000Z', due: '2026-12-20', assignedAt: '2026-11-30T05:00:00.000Z', cycle: 'FY' }],
        days: ['2026-12-01'],
    });
    // 2 modules x 50 + quiz 90/2 + course 200 + on time 50
    assert.strictEqual(g.xp, 100 + 45 + 200 + 50);
    const earned = Object.fromEntries(g.badges.map((b) => [b.id, b.earned]));
    assert.deepStrictEqual(earned, { first_step: true, finisher: true, perfect: false, streak_7: false, early_bird: true, compliance: true, scholar: false, quick_learner: true });
    assert.strictEqual(g.badges.length, 8);
});

test('streaks: current counts only to today or yesterday', () => {
    assert.deepStrictEqual(core.streaks(['2026-12-09', '2026-12-10'], '2026-12-11'), { streak: 2, bestStreak: 2 });
    assert.deepStrictEqual(core.streaks(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-08'], '2026-12-11'), { streak: 0, bestStreak: 3 });
    const week = Array.from({ length: 7 }, (_, i) => core.addDays('2026-12-05', i));
    const g = core.gameStats({ today: '2026-12-11', days: week });
    assert.strictEqual(g.streak, 7);
    assert.ok(g.badges.find((b) => b.id === 'streak_7').earned);
    assert.deepStrictEqual(core.streaks([], '2026-12-11'), { streak: 0, bestStreak: 0 });
});

test('ranks, short names, completion buckets', () => {
    const r = core.ranks([{ id: 'a', xp: 10 }, { id: 'b', xp: 30 }, { id: 'c', xp: 30 }, { id: 'd', xp: 5 }]);
    assert.deepStrictEqual([r.get('b'), r.get('c'), r.get('a'), r.get('d')], [1, 1, 3, 4]);
    assert.strictEqual(core.shortName('Ravi Kumar Sharma'), 'Ravi S.');
    assert.strictEqual(core.shortName('Madonna'), 'Madonna');
    assert.strictEqual(core.completionBucket(0), '≤1 day');
    assert.strictEqual(core.completionBucket(10), '1–2 weeks');
    assert.strictEqual(core.completionBucket(40), '4+ weeks');
});

test('demo content is valid and uses every lesson block type', () => {
    const d = require('../partnerAcademy/demoContent');
    const types = new Set();
    for (const c of d.COURSES) for (const m of c.modules) {
        if (m.type === 'quiz') core.validateQuiz(m.content);
        else for (const b of core.validateLesson(m.content).blocks) types.add(b.t);
    }
    assert.deepStrictEqual([...types].sort(), ['callout', 'divider', 'h', 'keypoints', 'list', 'p', 'quote']);
    assert.ok(d.ORGS.every((o) => o.domain.endsWith('.example')));
    assert.ok(d.SPOCS.every((s) => s.email.endsWith('.example')));
});

test('mail: demo (*.example) addresses are never sent', async () => {
    const mail = require('../partnerAcademy/mail');
    assert.ok(mail.isDemoAddress('ravi@brightline-logistics.example'));
    assert.ok(!mail.isDemoAddress('ravi@vendor.co.in'));
    const r = await mail.send({ to: 'ravi@brightline-logistics.example', subject: 's', html: 'h' });
    assert.deepStrictEqual(r, { status: 'skipped', error: 'demo address' });
});
