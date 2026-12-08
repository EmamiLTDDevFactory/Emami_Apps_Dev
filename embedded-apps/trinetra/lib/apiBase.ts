/**
 * Backend base URL — same pattern as Non CTC Expense's src/config/api.ts. The pipeline's
 * own API routes moved out of this (now statically-exported) Next.js app into backend/, a
 * separate Express service, so calls here need an absolute URL to reach it.
 */
function getApiBaseUrl(): string {
  if (
    process.env.NEXT_PUBLIC_API_URL &&
    process.env.NEXT_PUBLIC_API_URL.trim() !== ""
  ) {
    return process.env.NEXT_PUBLIC_API_URL.trim().replace(/\/+$/, "");
  }

  // Local dev: backend on :5001. Anywhere else (production) it's the PM2 process on the
  // 172.17.2.21 server, reached via nginx at /api/trinetra/ — hardcoded like Timesheet's API
  // base, so no Amplify Console env var is needed.
  const host = typeof window === "undefined" ? "localhost" : window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1") {
    return `http://${host}:5001`;
  }

  return "https://audit-capa-api.emamiapps.in/api/trinetra";
}

export const API_BASE_URL = getApiBaseUrl();
