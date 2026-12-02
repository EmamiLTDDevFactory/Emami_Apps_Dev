// VAPT (Nov 2026): expo-router -> query-string@7 still require()s decode-uri-component@^0.2,
// whose 0.2.x line has DoS advisories. package.json overrides it to the fixed 0.5.x, which is
// ESM-only (export default). Metro hands a CommonJS require() of an ESM module its namespace
// object, so query-string would get { default: fn } instead of fn. metro.config.js points
// query-string's require at this file, which unwraps the default export. Same function, same
// behaviour, just the patched version.
const mod = require('decode-uri-component');
module.exports = mod && mod.default ? mod.default : mod;
