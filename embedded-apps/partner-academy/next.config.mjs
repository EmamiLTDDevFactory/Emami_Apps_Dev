/** @type {import('next').NextConfig} */
// Static export merged into the hub's dist/ like every sibling app (repo root scripts/build-embedded-apps.js), served as plain
// files under /apps/partner-academy/. No Node server at runtime: the academy's server is backend/partnerAcademy (Emami Apps
// backend, /api/me/partner-academy). PA_API_BASE overrides the backend URL (default: <audit-capa-api>/dev-api/api on dev /
// localhost, /api on www).
const basePath = '/apps/partner-academy';

const nextConfig = {
  output: 'export',
  basePath,
  assetPrefix: basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_PA_API_BASE: process.env.PA_API_BASE ?? process.env.NEXT_PUBLIC_PA_API_BASE ?? '',
  },
};

export default nextConfig;
