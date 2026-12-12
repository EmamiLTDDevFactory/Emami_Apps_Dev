// `next build` with output: 'export' always writes the static site to `out/` — that name
// isn't configurable. Every other embedded app's build-embedded-apps.js merge step (see
// repo root scripts/build-embedded-apps.js) expects each app's output at `<app>/dist/`, so
// this renames it right after the build.
const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, '..', 'out');
const distDir = path.join(__dirname, '..', 'dist');

if (fs.existsSync(distDir)) fs.rmSync(distDir, { recursive: true, force: true });
fs.renameSync(outDir, distDir);
