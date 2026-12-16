/** @type {import('next').NextConfig} */
// Static export merged into the hub's dist/ like every sibling app (repo root scripts/build-embedded-apps.js),
// served as plain files under /apps/my-day/. No Node server at runtime; data comes from <api>/me/my-day (backend/myDay.js).
// MYDAY_API_BASE overrides the backend URL (default: <audit-capa-api>/dev-api/api on dev / localhost, /api on www).
const basePath = '/apps/my-day';

const nextConfig = {
  output: 'export',
  basePath,
  assetPrefix: basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_MYDAY_API_BASE: process.env.MYDAY_API_BASE ?? process.env.NEXT_PUBLIC_MYDAY_API_BASE ?? '',
  },
};

export default nextConfig;
