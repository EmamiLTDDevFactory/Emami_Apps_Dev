const test = require('node:test');
const assert = require('node:assert/strict');

process.env.HUB_AUTH_JWT_SECRET ||= 'test-secret';
// initSchema() runs when the module loads: record its SQL instead of touching a database.
const statements = [];
require.cache[require.resolve('../db')] = {
    id: 'db', filename: 'db', loaded: true,
    exports: { pool: { query: async (sql, params) => { statements.push({ sql: String(sql), params }); return { rows: [], rowCount: 0 }; } } },
};
const changeControl = require('../changeControl');

// The CHECK lists in initSchema() are fixed SQL text (VAPT: no SQL built from strings). They must keep
// matching the constants the routes validate against, or new values would be refused by the database.
test('CCB CHECK lists in initSchema() match the code constants', () => {
    assert.deepEqual(changeControl.ddlListDrift(), []);
});

test('CCB schema SQL has no values built into it', async () => {
    await new Promise((resolve) => setImmediate(resolve));
    const ddl = statements.filter((s) => /^\s*(CREATE|ALTER)\b/i.test(s.sql));
    assert.ok(ddl.length > 10, 'initSchema ran');
    for (const s of ddl) assert.ok(!s.sql.includes('${'), s.sql);
});
