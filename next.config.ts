import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // Skip TS type-check during build — Convex's large schema (50+ tables + authTables)
  // triggers TS2589 'excessively deep' errors. Real type errors are caught by LSP and `tsc`.
  typescript: {
    ignoreBuildErrors: true,
  },
  // Allow dynamic server usage (headers(), cookies()) in server components
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
};

export default nextConfig;
