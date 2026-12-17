import { defineConfig, loadEnv, transformWithOxc } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// Migrated from Create React App (react-scripts). Everything below exists to keep the built app
// behaving exactly as the CRA build did:
//  - served under /apps/audit-capa/ (CRA: PUBLIC_URL=/apps/audit-capa), output in dist/
//  - the source keeps reading process.env.REACT_APP_* / process.env.PUBLIC_URL / NODE_ENV, which
//    are inlined at build time the way CRA's DefinePlugin did (amplify.yml writes
//    REACT_APP_API_URL into this app's .env before the build)
//  - JSX lives in plain .js files, as CRA allowed
// The CSP <meta> in index.html mirrors the production header (scripts/csp-meta.js). Drop it from
// `vite dev` only: local backends and Vite's HMR are not in the production policy. Builds keep it.
const cspMetaBuildOnly = {
  name: 'csp-meta-build-only',
  apply: 'serve',
  transformIndexHtml: (html) => html.replace(/\s*<meta\s+http-equiv="Content-Security-Policy"[^\n]*\/>/i, ''),
};

const PUBLIC_PATH = '/apps/audit-capa';
const APP_DIR = fileURLToPath(new URL('.', import.meta.url));

// CRA compiled JSX inside .js files; Vite only parses JSX in .jsx/.tsx. Compile this app's own
// src/**/*.js files (never node_modules) with the same automatic JSX runtime CRA used.
function jsxInJsFiles(command) {
  return {
    name: 'audit-capa:jsx-in-js',
    enforce: 'pre',
    async transform(code, id) {
      const file = id.split('?')[0];
      if (!/\/src\/.*\.js$/.test(file) || file.includes('/node_modules/')) return null;
      const result = await transformWithOxc(code, file, {
        lang: 'jsx',
        jsx: { runtime: 'automatic', development: command !== 'build' },
        sourcemap: true,
      });
      return { code: result.code, map: result.map };
    },
  };
}

export default defineConfig(({ command, mode, isPreview }) => {
  // `npm start` (dev server) ran at the site root under CRA (PUBLIC_URL was only set for the build).
  const isBuildLayout = command === 'build' || isPreview;
  const publicUrl = isBuildLayout ? PUBLIC_PATH : '';

  // CRA exposed NODE_ENV, PUBLIC_URL and every REACT_APP_* variable (from .env files or the real
  // environment) as process.env.X; anything else read as undefined. Mirror that exactly.
  const reactAppEnv = loadEnv(mode, APP_DIR, 'REACT_APP_');
  const clientEnv = {
    NODE_ENV: mode === 'production' ? 'production' : mode === 'test' ? 'test' : 'development',
    PUBLIC_URL: publicUrl,
    ...reactAppEnv,
  };
  const define = { 'process.env': JSON.stringify(clientEnv) };
  for (const [key, value] of Object.entries(clientEnv)) {
    define[`process.env.${key}`] = JSON.stringify(value);
  }

  return {
    base: isBuildLayout ? `${PUBLIC_PATH}/` : '/',
    plugins: [jsxInJsFiles(command), react(), cspMetaBuildOnly],
    define,
    optimizeDeps: {
      rolldownOptions: {
        moduleTypes: { '.js': 'jsx' },
      },
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      // Covers every browser CRA's browserslist (">0.2%, not dead, not op_mini all") resolves to.
      target: ['es2020', 'chrome87', 'edge88', 'firefox78', 'safari14'],
    },
    server: {
      port: 3000,
    },
    preview: {
      port: 3000,
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/setupTests.js',
    },
  };
});
