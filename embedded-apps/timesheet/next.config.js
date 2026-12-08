/** @type {import('next').NextConfig} */
// Static export so this merges into the hub's dist/ the same way every other embedded app does
// (see repo root scripts/build-embedded-apps.js) — no Node server at runtime, this is served as
// plain static files under /apps/timesheet/ by Amplify, same hosting model as fm-po-deviation and
// every sibling app. basePath/assetPrefix make every internal link and asset resolve correctly at
// that path instead of the site root.
const nextConfig = {
  output: 'export',
  basePath: '/apps/timesheet',
  assetPrefix: '/apps/timesheet',
  trailingSlash: true,
  images: {
    // next/image's optimization API needs a server — unavailable on static export.
    unoptimized: true,
  },
  reactStrictMode: true,
  webpack(config) {
    // unzipper >= 0.12 can read from S3 through an optional @aws-sdk/client-s3; exceljs here only writes workbooks, so that source is never used
    config.resolve.alias = { ...(config.resolve.alias || {}), '@aws-sdk/client-s3': false };
    return config;
  },
};

module.exports = nextConfig;
