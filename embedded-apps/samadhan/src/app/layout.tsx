import type { Metadata } from 'next';
// Inter is served from this app (no request to Google: nothing to tamper with in transit, no visitor data to a third party).
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Samadhan',
  description: 'Emami service desk: tickets, SLA timers, severity matrix and the daily report',
};

/**
 * Content-Security-Policy for the static pages (VAPT). Scripts, styles and fonts only from this site; data calls only to
 * the Emami Apps API this build talks to; no plugins, no <base> or form posts elsewhere. Remote images stay allowed
 * because an agent may choose "load images" on an email. 'unsafe-inline' scripts are needed by the Next.js static
 * export (it inlines its page data). frame-ancestors can't be set here - it belongs in the Amplify headers
 * (backend/samadhan/deploy/SERVER-HARDENING.md). Production builds only: `next dev` needs eval for hot reload.
 */
const API_ORIGIN = (() => {
  try { return new URL(process.env.NEXT_PUBLIC_SAMADHAN_API_URL || 'https://audit-capa-api.emamiapps.in').origin; } catch { return 'https://audit-capa-api.emamiapps.in'; }
})();
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob: https:",
  `connect-src 'self' ${API_ORIGIN}`,
  `frame-src 'self' blob: ${API_ORIGIN}`,
  `media-src 'self' blob: ${API_ORIGIN}`,
  "worker-src 'self' blob:",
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
