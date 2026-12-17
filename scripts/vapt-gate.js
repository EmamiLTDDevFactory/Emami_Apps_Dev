#!/usr/bin/env node
// VAPT gate — the security standard every push to DEV (Emami_Apps_Dev) and PRD (Emami_Apps_New)
// must meet. Same script in both repos. Standards in docs/VAPT_STANDARDS.md.
//
// It checks two things and FAILS (exit 1) on either:
//   1. Dependencies: `npm audit --omit=dev` on each package folder in scope must report no CRITICAL or
//      HIGH advisory, unless that advisory is listed (with a reason and an expiry) in
//      .vapt-allowlist.json. Moderate/low are reported as warnings.
//   2. Code rules (hard rules below) on the source files in scope.
//
// Where it runs:
//   - scripts/build-embedded-apps.js (Amplify, DEV and PRD): for every embedded app being rebuilt,
//     before its npm install — a failing app stops the deploy.
//   - amplify.yml: hub-next and the repo root, before hub-next builds.
//   - .github/workflows/vapt-gate.yml: every push / pull request, on what changed.
//   - .githooks/pre-push: on the commits being pushed (enabled by `npm install` at the repo root).
//
// Usage:
//   node scripts/vapt-gate.js --dirs hub-next,embedded-apps/market-rate   # these package folders
//   node scripts/vapt-gate.js --changed <base-ref>                      # what changed since <base-ref>
//   node scripts/vapt-gate.js --all                                     # every package folder in the repo
// Env:
//   VAPT_GATE=warn   report only, never fail (emergency use only — set by an admin in the Amplify
//                    console, and remove again right after).
//   VAPT_AUDIT=off   skip npm audit (no network); code rules still run.
//
// No dependencies: Node built-ins only, so it runs before any npm install.

'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const REPO_ROOT = path.resolve(__dirname, '..');
const ALLOWLIST_FILE = path.join(REPO_ROOT, '.vapt-allowlist.json');
const WARN_ONLY = process.env.VAPT_GATE === 'warn';
const SKIP_AUDIT = process.env.VAPT_AUDIT === 'off';
const SOURCE_EXT = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs']);
const SKIP_DIRS = new Set(['node_modules', 'dist', 'out', '.next', '.expo', 'build', 'coverage', '.git', 'test-results']);
const MAX_FILE_BYTES = 2 * 1024 * 1024; // bundled/vendored files are not source

// ---------------------------------------------------------------------------------------------
// Code rules. `hard` rules fail the gate; `soft` rules are warnings to review.
// Each `test` gets the file's text and returns [{line, text}] hits.
// A line can opt out of one rule with a trailing comment:  // vapt-ignore <rule-id>: <reason>
// ---------------------------------------------------------------------------------------------
function lineHits(text, re, { code = false } = {}) {
  const hits = [];
  text.split('\n').forEach((l, i) => {
    // Code-pattern rules skip comment lines (a word like "eval" in a comment is not a call).
    if (code && /^\s*(\/\/|\*|\/\*)/.test(l)) return;
    if (re.test(l)) hits.push({ line: i + 1, text: l.trim().slice(0, 160) });
  });
  return hits;
}

// "a.b.c" >= "x.y.z"
function versionAtLeast(v, min) {
  const a = String(v).split('.').map((n) => parseInt(n, 10) || 0);
  const b = min.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  return true;
}

// Installed version of a package for a source file = from the nearest package-lock.json above it.
const lockCache = new Map();
function lockedVersion(file, pkgName) {
  let dir = path.dirname(path.join(REPO_ROOT, file));
  while (dir.startsWith(REPO_ROOT)) {
    const lock = path.join(dir, 'package-lock.json');
    if (fs.existsSync(lock)) {
      if (!lockCache.has(lock)) {
        try { lockCache.set(lock, JSON.parse(fs.readFileSync(lock, 'utf8')).packages || {}); } catch { lockCache.set(lock, {}); }
      }
      const e = lockCache.get(lock)['node_modules/' + pkgName];
      return e ? e.version : null;
    }
    if (dir === REPO_ROOT) break;
    dir = path.dirname(dir);
  }
  return null;
}

const CODE_RULES = [
  {
    id: 'secret-private-key',
    hard: true,
    why: 'Private key committed to the repo.',
    test: (t) => lineHits(t, /-----BEGIN (RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/),
  },
  {
    id: 'secret-aws-key',
    hard: true,
    why: 'AWS access key id committed to the repo (use Amplify / server env variables).',
    test: (t) => lineHits(t, /\b(AKIA|ASIA)[0-9A-Z]{16}\b/),
  },
  {
    id: 'secret-anthropic-openai-key',
    hard: true,
    why: 'API key committed to the repo (keep keys in server env variables).',
    test: (t) => lineHits(t, /\b(sk-ant-[A-Za-z0-9_-]{20,}|sk-proj-[A-Za-z0-9_-]{20,}|gsk_[A-Za-z0-9]{30,})\b/),
  },
  {
    id: 'shell-exec-interpolation',
    hard: true,
    why: 'Shell command built from a template/concatenated string (OS command injection, CWE-78). Use execFileSync(cmd, [args]) / spawn without a shell.',
    test: (t) =>
      /child_process/.test(t)
        ? lineHits(t, /\b(exec|execSync)\s*\(\s*(`[^`]*\$\{|['"][^'"]*['"]\s*\+)/, { code: true })
        : [],
  },
  {
    id: 'eval-new-function',
    hard: true,
    why: 'eval() / new Function() on dynamic input (code injection, CWE-95).',
    test: (t) => lineHits(t, /(^|[^.\w])eval\s*\(\s*[^'"`)]|new Function\s*\(\s*[^'"`)]/, { code: true }),
  },
  {
    id: 'pdfjs-eval-enabled',
    hard: true,
    why: 'pdf.js getDocument() without isEvalSupported: false (CVE-2024-4367 on pdfjs-dist < 4.2.67).',
    test: (t, file) => {
      if (!/pdfjs/i.test(t)) return [];
      const v = lockedVersion(file, 'pdfjs-dist');
      if (v && versionAtLeast(v, '4.2.67')) return []; // fixed upstream
      const hits = [];
      const re = /getDocument\s*\(/g;
      let m;
      while ((m = re.exec(t))) {
        const call = t.slice(m.index, m.index + 400);
        if (!/isEvalSupported\s*:\s*false/.test(call)) {
          const line = t.slice(0, m.index).split('\n').length;
          hits.push({ line, text: t.split('\n')[line - 1].trim().slice(0, 160) });
        }
      }
      return hits;
    },
  },
  {
    id: 'sql-interpolation',
    hard: true,
    why: 'Request data placed straight into SQL text (SQL injection, CWE-89). Pass every value as a bound parameter ($1, $2...); only constant identifiers may be interpolated.',
    test: (t) =>
      lineHits(t, /\.query\s*\(\s*`[^`]*\$\{[^}]*\b(req\.(body|query|params|headers)|request\.(body|query|params))/, { code: true }),
  },
  {
    id: 'html-injection',
    hard: false,
    why: 'Raw HTML from variables (XSS, CWE-79) — escape every value (& < > " \').',
    test: (t) => lineHits(t, /\.innerHTML\s*=\s*`[^`]*\$\{|document\.write\s*\(\s*`[^`]*\$\{|dangerouslySetInnerHTML=\{\{\s*__html:\s*[^'"`\s}]/, { code: true }),
  },
];

// package.json rules (hard): libraries with a known-bad npm line that has to come from elsewhere.
function packageJsonRules(pkgDir) {
  const out = [];
  const file = path.join(pkgDir, 'package.json');
  let pkg;
  try {
    pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return out;
  }
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  const xlsxOk = (spec) => {
    const m = /^(https:\/\/cdn\.sheetjs\.com\/.*|file:.*)xlsx-(\d+\.\d+\.\d+)\.tgz$/.exec(spec);
    return !!m && versionAtLeast(m[2], '0.20.2');
  };
  if (deps.xlsx && !xlsxOk(deps.xlsx)) {
    out.push({
      rule: 'xlsx-from-npm',
      hard: true,
      file: rel(file),
      line: 0,
      text: `"xlsx": "${deps.xlsx}"`,
      why: 'SheetJS on npm stops at 0.18.5 (CVE-2023-30533, CVE-2024-22363). Use "xlsx": "https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz" (or a vendored copy of that tarball).',
    });
  }
  if (!fs.existsSync(path.join(pkgDir, 'package-lock.json')) && Object.keys(pkg.dependencies || {}).length) {
    out.push({
      rule: 'missing-lockfile',
      hard: true,
      file: rel(file),
      line: 0,
      text: 'no package-lock.json',
      why: 'Every package folder must commit its package-lock.json (reproducible, auditable installs).',
    });
  }
  return out;
}

// Tracked .env files (hard). .env.example / .env.sample are fine.
function trackedEnvFiles(paths) {
  return paths
    .filter((p) => /(^|\/)\.env(\.[\w-]+)?$/.test(p) && !/\.(example|sample|template)$/.test(p))
    .filter((p) => fs.existsSync(path.join(REPO_ROOT, p)))
    .map((p) => ({ rule: 'secret-env-file', hard: true, file: p, line: 0, text: p, why: '.env file committed — keep it out of git (add to .gitignore) and rotate what it held.' }));
}

// ---------------------------------------------------------------------------------------------
function rel(p) {
  return path.relative(REPO_ROOT, p) || '.';
}

function git(args) {
  return execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).trim();
}

function trackedFiles() {
  try {
    return git(['ls-files']).split('\n').filter(Boolean);
  } catch {
    return [];
  }
}

function allPackageDirs(files) {
  return files
    .filter((f) => f.endsWith('package-lock.json') && !f.split('/').some((s) => SKIP_DIRS.has(s)))
    .map((f) => path.dirname(f))
    .sort();
}

// The package folder a file belongs to = deepest folder above it that holds a package-lock.json.
function owningPackageDir(file, pkgDirs) {
  let best = null;
  for (const d of pkgDirs) {
    const prefix = d === '.' ? '' : d + '/';
    if (file.startsWith(prefix) && (best === null || d.length > best.length)) best = d;
  }
  return best;
}

function loadAllowlist() {
  if (!fs.existsSync(ALLOWLIST_FILE)) return [];
  try {
    const list = JSON.parse(fs.readFileSync(ALLOWLIST_FILE, 'utf8')).allow || [];
    const today = new Date().toISOString().slice(0, 10);
    return list.filter((e) => {
      if (e.expires && e.expires < today) {
        console.log(`  ! allowlist entry ${e.advisory} for ${e.package} expired on ${e.expires} — no longer accepted`);
        return false;
      }
      return true;
    });
  } catch (e) {
    console.log(`  ! .vapt-allowlist.json unreadable (${e.message}) — ignoring it`);
    return [];
  }
}

function advisoryId(via) {
  const m = String(via.url || '').match(/GHSA-[\w-]+/);
  return m ? m[0] : String(via.source || via.title);
}

function isAllowed(allow, dir, pkgName, id) {
  return allow.some(
    (e) => e.package === pkgName && e.advisory === id && (!e.paths || e.paths.some((p) => p === dir || dir.startsWith(p + '/')))
  );
}

// npm audit against the committed lockfile — no install needed.
function auditDir(dir, allow) {
  const abs = path.join(REPO_ROOT, dir);
  const r = spawnSync('npm', ['audit', '--omit=dev', '--json', '--package-lock-only'], {
    cwd: abs,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    shell: process.platform === 'win32',
  });
  let json;
  try {
    json = JSON.parse(r.stdout || '{}');
  } catch {
    json = null;
  }
  if (!json || (json.error && !json.vulnerabilities)) {
    const msg = (json && json.error && (json.error.summary || json.error.code)) || (r.stderr || '').split('\n')[0] || 'no output';
    return { dir, error: `npm audit could not run (${msg})`, blocking: [], warnings: [], allowed: [] };
  }
  const blocking = [];
  const warnings = [];
  const allowed = [];
  const seen = new Set();
  for (const [name, v] of Object.entries(json.vulnerabilities || {})) {
    for (const via of v.via || []) {
      if (typeof via !== 'object') continue; // transitive pointer; the advisory itself is listed on its own package
      const id = advisoryId(via);
      const key = `${name}|${id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const item = { package: name, advisory: id, severity: via.severity, title: via.title, range: via.range };
      if (isAllowed(allow, dir, name, id)) allowed.push(item);
      else if (via.severity === 'critical' || via.severity === 'high') blocking.push(item);
      else warnings.push(item);
    }
  }
  return { dir, blocking, warnings, allowed };
}

function walkSources(dir, out) {
  const abs = path.join(REPO_ROOT, dir);
  if (!fs.existsSync(abs)) return out;
  for (const ent of fs.readdirSync(abs, { withFileTypes: true })) {
    if (SKIP_DIRS.has(ent.name) || ent.name.startsWith('.')) continue;
    const p = dir === '.' ? ent.name : `${dir}/${ent.name}`;
    if (ent.isDirectory()) walkSources(p, out);
    else if (SOURCE_EXT.has(path.extname(ent.name))) out.push(p);
  }
  return out;
}

function scanCode(files) {
  const findings = [];
  for (const f of files) {
    if (!SOURCE_EXT.has(path.extname(f)) || f.split('/').some((s) => SKIP_DIRS.has(s))) continue;
    if (/\.min\.js$/.test(f) || /(^|\/)public\//.test(f)) continue;
    const abs = path.join(REPO_ROOT, f);
    let text;
    try {
      if (fs.statSync(abs).size > MAX_FILE_BYTES) continue;
      text = fs.readFileSync(abs, 'utf8');
    } catch {
      continue;
    }
    const lines = text.split('\n');
    for (const rule of CODE_RULES) {
      for (const h of rule.test(text, f)) {
        const ignore = new RegExp(`vapt-ignore\\s+${rule.id}\\b`);
        if (ignore.test(lines[h.line - 1] || '') || ignore.test(lines[h.line - 2] || '')) continue;
        findings.push({ rule: rule.id, hard: rule.hard, file: f, line: h.line, text: h.text, why: rule.why });
      }
    }
  }
  return findings;
}

// ---------------------------------------------------------------------------------------------
function parseArgs(argv) {
  const a = { dirs: null, changed: null, all: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--dirs') a.dirs = argv[++i].split(',').map((s) => s.trim().replace(/\/$/, '') || '.').filter(Boolean);
    else if (argv[i] === '--changed') a.changed = argv[++i];
    else if (argv[i] === '--all') a.all = true;
  }
  return a;
}

/** Runs the gate. Returns true when it passes. Exported for build-embedded-apps.js. */
function runGate({ dirs = null, changed = null, all = false, label = '' } = {}) {
  const tracked = trackedFiles();
  const pkgDirs = allPackageDirs(tracked);
  let scopeDirs;
  let codeFiles;
  let envFiles;

  if (changed) {
    let changedFiles = [];
    try {
      changedFiles = git(['diff', '--name-only', '--diff-filter=ACMR', `${changed}...HEAD`]).split('\n').filter(Boolean);
    } catch {
      try {
        changedFiles = git(['diff', '--name-only', '--diff-filter=ACMR', changed, 'HEAD']).split('\n').filter(Boolean);
      } catch (e) {
        console.log(`  ! could not diff against ${changed} (${e.message.split('\n')[0]}) — checking everything`);
        return runGate({ all: true, label });
      }
    }
    scopeDirs = [...new Set(changedFiles.map((f) => owningPackageDir(f, pkgDirs)).filter((d) => d !== null))];
    codeFiles = changedFiles;
    envFiles = changedFiles;
  } else if (dirs) {
    scopeDirs = dirs;
    codeFiles = dirs.flatMap((d) => (d === '.' ? walkSources('scripts', []) : walkSources(d, [])));
    envFiles = tracked.filter((f) => dirs.some((d) => d === '.' ? !f.includes('/') : f.startsWith(d + '/')));
  } else {
    scopeDirs = pkgDirs;
    codeFiles = tracked;
    envFiles = tracked;
  }

  const head = `VAPT gate${label ? ` [${label}]` : ''}${WARN_ONLY ? ' (WARN-ONLY mode)' : ''}`;
  console.log(`\n=== ${head}: ${scopeDirs.length} package folder(s), ${codeFiles.length} file(s) ===`);

  const allow = loadAllowlist();
  let failed = false;

  // 1. Dependencies
  for (const d of scopeDirs) {
    const findings = [...packageJsonRules(path.join(REPO_ROOT, d))];
    let audit = { blocking: [], warnings: [], allowed: [] };
    if (!SKIP_AUDIT && fs.existsSync(path.join(REPO_ROOT, d, 'package-lock.json'))) audit = auditDir(d, allow);
    const status = audit.error ? 'AUDIT-UNAVAILABLE' : audit.blocking.length || findings.some((f) => f.hard) ? 'FAIL' : 'ok';
    console.log(`  ${status.padEnd(4)}  ${d}${audit.allowed.length ? `  (${audit.allowed.length} accepted in allowlist)` : ''}`);
    if (audit.error) console.log(`        ! ${audit.error} — not blocking; re-run when the registry is reachable`);
    for (const b of audit.blocking) console.log(`        ✗ ${b.severity.toUpperCase()} ${b.package} ${b.range} — ${b.title} (${b.advisory})`);
    for (const w of audit.warnings) console.log(`        · ${w.severity} ${w.package} ${w.range} — ${w.title} (${w.advisory})`);
    for (const f of findings) console.log(`        ✗ ${f.rule}: ${f.text} — ${f.why}`);
    if (audit.blocking.length || findings.some((f) => f.hard)) failed = true;
  }

  // 2. Code rules + committed .env files
  const code = [...scanCode(codeFiles), ...trackedEnvFiles(envFiles)];
  const hard = code.filter((c) => c.hard);
  const soft = code.filter((c) => !c.hard);
  if (hard.length) {
    failed = true;
    console.log(`\n  Code rules — ${hard.length} blocking:`);
    for (const c of hard) console.log(`    ✗ ${c.file}${c.line ? ':' + c.line : ''}  [${c.rule}] ${c.why}\n        ${c.text}`);
  }
  if (soft.length) {
    console.log(`\n  Code rules — ${soft.length} to review (not blocking):`);
    for (const c of soft.slice(0, 40)) console.log(`    · ${c.file}:${c.line}  [${c.rule}] ${c.text}`);
    if (soft.length > 40) console.log(`    · ... ${soft.length - 40} more`);
  }

  // 3. CSP <meta> in the source index.html pages must equal the customHttp.yml header (VAPT V4).
  //    A narrower meta would block production traffic the header allows; a missing one re-opens
  //    the scanner finding. Cheap, so it runs on every gate regardless of scope.
  try {
    const cspProblems = require('./csp-meta').checkPages();
    if (cspProblems.length) {
      failed = true;
      console.log(`\n  CSP <meta> — ${cspProblems.length} blocking (run: node scripts/csp-meta.js --write):`);
      for (const p of cspProblems) console.log(`    ✗ ${p.file}  ${p.problem}`);
    }
  } catch (e) {
    console.log(`  ! CSP <meta> check could not run: ${e.message}`);
  }

  if (failed) {
    console.log(
      `\n  VAPT gate FAILED. Fix the ✗ items (docs/VAPT_STANDARDS.md says how).` +
        `\n  An advisory that genuinely cannot be fixed yet goes in .vapt-allowlist.json with a reason, the mitigation and an expiry date.` +
        (WARN_ONLY ? '\n  VAPT_GATE=warn is set, so this is NOT stopping the build — remove it as soon as possible.' : '')
    );
  } else {
    console.log('  VAPT gate passed.');
  }
  return !failed || WARN_ONLY;
}

module.exports = { runGate };

if (require.main === module) {
  const ok = runGate(parseArgs(process.argv.slice(2)));
  process.exit(ok ? 0 : 1);
}
