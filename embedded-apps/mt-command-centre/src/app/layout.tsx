import type { Metadata, Viewport } from 'next';
// Inter is served from this app (VAPT): no request to Google, nothing to tamper with in transit, no visitor data to a
// third party.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'MT Command Centre',
  description: 'Modern Trade order to cash: orders, short stock, dispatch, invoices and cash on SAP',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#241e3d' };

/**
 * Content-Security-Policy for the static pages (VAPT). Scripts, styles, fonts and images only from this site (Excel
 * downloads are blob: links); data calls only to the Emami Apps API this build talks to (src/lib/api.ts); no plugins,
 * frames, <base> or form posts elsewhere. 'unsafe-inline' scripts are needed by the Next.js static export (it inlines
 * its page data). frame-ancestors / HSTS can't be set in a <meta>: they belong in the hosting headers (see VAPT.md).
 * Production builds only: `next dev` needs eval for hot reload.
 */
const API_ORIGINS = (() => {
  const out = new Set(['https://audit-capa-api.emamiapps.in']);
  try { if (process.env.NEXT_PUBLIC_MTCC_API_URL) out.add(new URL(process.env.NEXT_PUBLIC_MTCC_API_URL).origin); } catch { /* keep the default */ }
  return [...out].join(' ');
})();
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  `connect-src 'self' ${API_ORIGINS}`,
  "worker-src 'self' blob:",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {process.env.NODE_ENV === 'production' && <meta httpEquiv="Content-Security-Policy" content={CSP} />}
      </head>
      <body>{children}</body>
    </html>
  );
}
