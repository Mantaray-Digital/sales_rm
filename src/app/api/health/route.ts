import { NextResponse } from "next/server";

// Liveness/readiness probe. Unauthenticated (allow-listed in middleware) so
// load balancers and uptime monitors can reach it. Returns 200 when the
// process is up and required runtime config is present, 503 otherwise.
export const dynamic = "force-dynamic";

export function GET() {
  const convexConfigured = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL);

  const body = {
    status: convexConfigured ? "ok" : "degraded",
    service: "salesrm-web",
    version: process.env.npm_package_version ?? "1.0.0",
    timestamp: new Date().toISOString(),
    checks: {
      convexConfigured,
    },
  };

  return NextResponse.json(body, {
    status: convexConfigured ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
