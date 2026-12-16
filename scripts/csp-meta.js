#!/usr/bin/env node
// Keeps a Content-Security-Policy <meta> tag in every hand-written / Vite-entry index.html in sync
// with the CSP response header in customHttp.yml (VAPT V4, Dec 2026: the scanner reads source files
// and cannot see response headers, so it flagged 17 index.html files as "no CSP declared").
//
// The header in customHttp.yml stays the source of truth. The meta copy is the same policy minus
// the directives a browser ignores in a <meta> (frame-ancestors, report-uri, report-to, sandbox),
// with ONE deliberate narrowing (VAPT V5, Dec 2026, "Weak CSP"): script-src and worker-src are
// strict 'self' on these pages (no 'unsafe-inline', no 'unsafe-eval', no CDN). The site-wide header
// still allows those for the Next.js/Expo apps; these 17 pages are pure external-module bundles
// and do not need them. When a page carries both, the browser enforces BOTH, so these pages get
// the strict script policy. Every other directive must equal the header - a narrower connect-src
// etc. would block production traffic - so the gate (scripts/vapt-gate.js) fails on drift, on an
// inline <script> / on*= handler / javascript: URL in a page (strict script-src would block it),
// and on any unsafe script source. After adding a host to customHttp.yml, run
//
//   node scripts/csp-meta.js --write
//
// The Vite apps strip the tag in `vite dev` (local backends such as localhost:5000 are not in the
// production policy); built output keeps it.
const fs = require('fs');
const path = require('path');

const REPO_ROOT = path.resolve(__dirname, '..');
const HEADER_FILE = path.join(REPO_ROOT, 'customHttp.yml');
const META_IGNORED = new Set(['frame-ancestors', 'report-uri', 'report-to', 'sandbox']);
const META_RE = /<meta\s+http-equiv=["']Content-Security-Policy["']\s+content="[^"]*"\s*\/?>/i;
// Directives the meta sets on its own, stricter than the header (see above).
const META_STRICT = { 'script-src': "'self'", 'worker-src': "'self'" };
const UNSAFE_SCRIPT_SRC = /'unsafe-inline'|'unsafe-eval'|'unsafe-hashes'|'wasm-unsafe-eval'|(^|\s)\*(\s|$)|(^|\s)(https?|data|blob):(\s|$)/;
const SKIP_DIRS = new Set(['node_modules', 'dist', 'out', 'build', 'public', 'docs', '.next', '.expo']);

/** The CSP value from customHttp.yml (a folded `>-` block under key: Content-Security-Policy). */
function headerPolicy() {
  const lines = fs.readFileSync(HEADER_FILE, 'utf8').split('\n');
  const i = lines.findIndex((l) => /key:\s*Content-Security-Policy\s*$/.test(l));
  if (i < 0) throw new Error('customHttp.yml has no enforced Content-Security-Policy header');
  const valueLine = lines[i + 1] || '';
  const inline = valueLine.match(/value:\s*(.+)$/);
  if (inline && !/^[>|][-+]?$/.test(inline[1].trim())) return inline[1].trim();
  const indent = (lines[i + 2] || '').match(/^\s*/)[0].length;
  const parts = [];
  for (let j = i + 2; j < lines.length; j++) {
    const l = lines[j];
    if (!l.trim() || l.match(/^\s*/)[0].length < indent) break;
    parts.push(l.trim());
  }
  return parts.join(' ');
}

function metaPolicy() {
  const seen = new Set();
  const out = headerPolicy()
    .split(';')
    .map((d) => d.trim().replace(/\s+/g, ' '))
    .filter((d) => d && !META_IGNORED.has(d.split(' ')[0].toLowerCase()))
    .map((d) => {
      const name = d.split(' ')[0].toLowerCase();
      seen.add(name);
      return META_STRICT[name] ? `${name} ${META_STRICT[name]}` : d;
    });
  for (const [name, v] of Object.entries(META_STRICT)) if (!seen.has(name)) out.push(`${name} ${v}`);
  const policy = out.join('; ');
  const script = (policy.match(/(?:^|; )script-src ([^;]*)/) || [])[1] || '';
  if (UNSAFE_SCRIPT_SRC.test(script)) throw new Error(`meta script-src is not strict: ${script}`);
  return policy;
}

/** Inline script that a strict script-src would block: <script> without src, on*= handlers, javascript: URLs. */
function inlineScriptProblems(html) {
  const out = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!/\bsrc\s*=/.test(m[1]) && m[2].trim() && !/type=["']?(application\/(ld\+)?json|importmap)/i.test(m[1])) out.push('inline <script> (move it to a .js file)');
  }
  if (/<[a-z][^>]*\son[a-z]+\s*=/i.test(html)) out.push('inline on*= event handler');
  if (/javascript:/i.test(html.replace(/<script\b[^>]*src=[^>]*><\/script>/gi, ''))) out.push('javascript: URL');
  return out;
}

function metaTag(policy) {
  return `<meta http-equiv="Content-Security-Policy" content="${policy.replace(/"/g, '&quot;')}" />`;
}

/** Source entry pages: every index.html under embedded-apps/ outside build/vendor/docs folders. */
function entryPages(dir = path.join(REPO_ROOT, 'embedded-apps'), out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (!SKIP_DIRS.has(e.name) && !e.name.startsWith('.') && !/ \d+$/.test(e.name)) entryPages(path.join(dir, e.name), out);
    } else if (e.name === 'index.html') {
      out.push(path.join(dir, e.name));
    }
  }
  return out;
}

/** Returns [{ file, problem }] for pages whose meta CSP is missing or differs from the header. */
function checkPages() {
  const want = metaTag(metaPolicy());
  const problems = [];
  for (const f of entryPages()) {
    const html = fs.readFileSync(f, 'utf8');
    const m = html.match(META_RE);
    if (!m) problems.push({ file: path.relative(REPO_ROOT, f), problem: 'no CSP <meta>' });
    else if (m[0] !== want) problems.push({ file: path.relative(REPO_ROOT, f), problem: 'CSP <meta> differs from customHttp.yml' });
    for (const p of inlineScriptProblems(html)) problems.push({ file: path.relative(REPO_ROOT, f), problem: `${p} - blocked by the strict script-src` });
  }
  return problems;
}

function writePages() {
  const want = metaTag(metaPolicy());
  let changed = 0;
  for (const f of entryPages()) {
    const html = fs.readFileSync(f, 'utf8');
    let next;
    if (META_RE.test(html)) {
      next = html.replace(META_RE, want);
    } else {
      // Right after <meta charset>, before any <link>/<script>, so it governs everything after it.
      const charset = html.match(/^([ \t]*)<meta\s+charset=[^>]*>[^\n]*\n/im);
      if (!charset) throw new Error(`${path.relative(REPO_ROOT, f)}: no <meta charset> to anchor the CSP tag`);
      const at = charset.index + charset[0].length;
      next = html.slice(0, at) + charset[1] + want + '\n' + html.slice(at);
    }
    if (next !== html) {
      fs.writeFileSync(f, next);
      changed++;
      console.log(`  updated ${path.relative(REPO_ROOT, f)}`);
    }
  }
  console.log(`${changed} file(s) updated.`);
}

module.exports = { checkPages, metaPolicy, headerPolicy };

if (require.main === module) {
  if (process.argv.includes('--write')) writePages();
  else {
    const p = checkPages();
    for (const x of p) console.log(`  ✗ ${x.file}: ${x.problem}`);
    console.log(p.length ? `${p.length} page(s) out of sync — run: node scripts/csp-meta.js --write` : 'All CSP <meta> tags match customHttp.yml.');
    process.exit(p.length ? 1 : 0);
  }
}
