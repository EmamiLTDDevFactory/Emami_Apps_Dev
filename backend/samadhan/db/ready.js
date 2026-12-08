'use strict';
const { initSchema } = require('./schema');

/** Resolves once the Samadhan schema exists. Every request awaits it, so the first request after a cold start
 *  never races table creation. */
// After the schema: whether the open working set (7.15-open-set) is there, so queries can use its indexes.
const ready = initSchema().then(() => Promise.all([require('../lib/openSet').detect(), require('../lib/intake').detect()])).catch((err) => {
    console.error('[samadhan] schema init failed:', err.message);
    throw err;
});
ready.catch(() => {});

module.exports = { ready };
