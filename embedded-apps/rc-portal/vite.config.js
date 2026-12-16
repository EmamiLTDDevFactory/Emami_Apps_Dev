import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The CSP <meta> in index.html mirrors the production header (scripts/csp-meta.js). Drop it from
// `vite dev` only: local backends and Vite's HMR are not in the production policy. Builds keep it.
const cspMetaBuildOnly = {
  name: 'csp-meta-build-only',
  apply: 'serve',
  transformIndexHtml: (html) => html.replace(/\s*<meta\s+http-equiv="Content-Security-Policy"[^\n]*\/>/i, ''),
};

export default defineConfig({
  base: '/apps/rc-portal/',
  plugins: [react(), cspMetaBuildOnly],
  server: {
    port: 3000,
  },
});
