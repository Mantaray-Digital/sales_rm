import type { NextConfig } from "next";

// Security headers are applied in production only. In local dev the Convex
// backend is served over plain HTTP (http://127.0.0.1:3210); HSTS and
// `upgrade-insecure-requests` would break those connections, so we skip them.
const isProd = process.env.NODE_ENV === "production";

// Origins the browser legitimately talks to:
// - Convex: HTTPS + WSS to *.convex.cloud (functions/realtime) and *.convex.site (HTTP actions/webhooks)
// - PostHog: us.i.posthog.com (ingest) + us-assets.i.posthog.com (remote config / array.js)
const connectSrc = [
  "'self'",
  "https://*.convex.cloud",
  "wss://*.convex.cloud",
  "https://*.convex.site",
  "https://us.i.posthog.com",
  "https://us-assets.i.posthog.com",
].join(" ");

// Next.js injects inline bootstrap/hydration scripts; without a nonce pipeline
// these require 'unsafe-inline'. No 'unsafe-eval' is needed in production.
function buildCsp(frameAncestors: string): string {
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://us-assets.i.posthog.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src ${connectSrc}`,
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${frameAncestors}`,
    "upgrade-insecure-requests",
  ].join("; ");
}

const baseSecurityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Skip TS type-check during build — Convex's large schema (50+ tables + authTables)
  // triggers TS2589 'excessively deep' errors. Real type errors are caught by CI's
  // dedicated `tsc --noEmit` step (see .github/workflows/ci.yml) and the LSP.
  typescript: {
    ignoreBuildErrors: true,
  },
  // Allow dynamic server usage (headers(), cookies()) in server components
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb",
    },
  },
  async headers() {
    if (!isProd) return [];
    return [
      // Public lead-capture forms are intentionally embeddable on customer
      // sites (embedEnabled / embedAllowedDomains). Allow framing here; the
      // per-form domain allowlist is enforced at the application layer.
      // TODO(forms): derive `frame-ancestors` from embedAllowedDomains in middleware.
      {
        source: "/f/:path*",
        headers: [
          ...baseSecurityHeaders,
          { key: "Content-Security-Policy", value: buildCsp("*") },
        ],
      },
      // Everything else: deny framing (clickjacking protection).
      {
        source: "/((?!f/).*)",
        headers: [
          ...baseSecurityHeaders,
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: buildCsp("'self'") },
        ],
      },
    ];
  },
};

export default nextConfig;
