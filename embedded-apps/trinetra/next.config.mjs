/** @type {import('next').NextConfig} */
const nextConfig = {
  // This machine's dev server has intermittently crashed with
  // "Jest worker encountered N child process exceptions" on the
  // /tile/[tileId] route. Capping build worker parallelism to 1
  // trades some compile speed for avoiding that worker-pool crash.
  experimental: {
    cpus: 1,
  },
  // Static export — served same-origin at /apps/trinetra by the hub's own build
  // (see repo root scripts/build-embedded-apps.js), same pattern as every other
  // embedded app. The Anthropic-calling API routes moved to backend/ (a separate
  // Express service) since a static export can't run server route handlers.
  output: 'export',
  basePath: '/apps/trinetra',
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
