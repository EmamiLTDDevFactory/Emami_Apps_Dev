const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

process.env.HUB_AUTH_JWT_SECRET ||= 'test-secret';
process.env.MYDAY_TOKEN_KEY = Buffer.alloc(32, 7).toString('base64');
// myDay.js creates its tables when it loads: give it a database stub that accepts every query.
require.cache[path.join(__dirname, '..', 'db.js')] = { id: 'db', loaded: true, exports: { pool: { query: async () => ({ rows: [] }) } } };
const { classifyMail, encrypt, decrypt, istDay } = require('../myDay')._test;

const ME = 'me@emamigroup.com';
const r = (address, name = address) => ({ emailAddress: { address, name } });
const msg = (o) => ({
    id: o.id, subject: o.subject || 'Hello', from: r(o.from || 'boss@emamigroup.com'), toRecipients: (o.to || [ME]).map((a) => r(a)),
    ccRecipients: (o.cc || []).map((a) => r(a)), receivedDateTime: o.at || '2026-12-16T05:00:00Z', conversationId: o.conv || o.id,
    bodyPreview: o.body || '', importance: o.importance || 'normal', flag: { flagStatus: o.flagged ? 'flagged' : 'notFlagged' },
    inferenceClassification: o.focus || 'focused', webLink: 'https://outlook/x', ...(o.extra || {}),
});

test('needs reply: sent only to me, a question, flagged, high importance', () => {
    const { needsReply } = classifyMail([
        msg({ id: 'a', body: 'Can you share the numbers?', to: [ME, 'x@e.com'] }),
        msg({ id: 'b', body: 'Update attached.' }),
        msg({ id: 'c', flagged: true, to: ['team@e.com'], cc: [ME] }),
        msg({ id: 'd', importance: 'high', to: [ME, 'a@e.com', 'b@e.com'] }),
    ], [], ME);
    assert.deepEqual(needsReply.map((m) => [m.id, m.why]), [
        ['a', 'Addressed to you with a question or request'],
        ['b', 'Sent only to you'],
        ['c', 'You flagged it'],
        ['d', 'Marked high importance'],
    ]);
});

test('FYI or skipped: cc only, automated, newsletters, invitations, my own mail, already replied', () => {
    const { needsReply, fyi } = classifyMail([
        msg({ id: 'cc', to: ['x@e.com'], cc: [ME], body: 'please review' }),
        msg({ id: 'auto', from: 'no-reply@portal.com', body: 'please confirm' }),
        msg({ id: 'ooo', subject: 'Automatic reply: Leave', body: 'kindly contact' }),
        msg({ id: 'other', focus: 'other', body: 'please' }),
        msg({ id: 'invite', extra: { meetingMessageType: 'meetingRequest' } }),
        msg({ id: 'mine', from: ME }),
        msg({ id: 'done', conv: 'c1', at: '2026-12-16T05:00:00Z', body: 'Can you?' }),
    ], [{ conversationId: 'c1', sentDateTime: '2026-12-16T06:00:00Z' }], ME);
    assert.deepEqual(needsReply, []);
    assert.deepEqual(fyi.map((m) => m.id), ['cc']);
});

test('one entry per conversation (the newest message decides)', () => {
    const { needsReply } = classifyMail([
        msg({ id: 'new', conv: 'k', at: '2026-12-16T07:00:00Z', body: 'thanks' }),
        msg({ id: 'old', conv: 'k', at: '2026-12-16T05:00:00Z', body: 'Can you?' }),
    ], [], ME);
    assert.deepEqual(needsReply.map((m) => m.id), ['new']);
});

test('refresh tokens round-trip through AES-256-GCM and tampering is refused', () => {
    const blob = encrypt('secret-refresh-token');
    assert.notEqual(blob, 'secret-refresh-token');
    assert.equal(decrypt(blob), 'secret-refresh-token');
    const [iv, tag, enc] = blob.split('.');
    assert.throws(() => decrypt([iv, tag, Buffer.from('x' + enc).toString('base64')].join('.')));
});

test('IST day boundaries are 18:30 UTC', () => {
    assert.match(istDay(0), /T18:30:00\.000Z$/);
    assert.equal(Date.parse(istDay(1)) - Date.parse(istDay(0)), 86400000);
});
