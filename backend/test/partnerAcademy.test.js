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
