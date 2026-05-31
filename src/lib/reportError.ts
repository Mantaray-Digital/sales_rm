/**
 * Central client-side error reporting seam.
 *
 * Today this logs to the console. It is the single integration point for an
 * error-tracking service (Sentry, etc.) — wire the SDK here and every error
 * boundary / catch site that calls `reportError` is covered, prod-only:
 *
 *   import * as Sentry from "@sentry/nextjs";
 *   if (process.env.NEXT_PUBLIC_SENTRY_DSN && process.env.NODE_ENV === "production") {
 *     Sentry.captureException(error, { extra: context });
 *   }
 */
export function reportError(error: unknown, context?: Record<string, unknown>): void {
  // Always surface in the console for local/dev debugging.
  if (context) {
    console.error("[reportError]", error, context);
  } else {
    console.error("[reportError]", error);
  }

  // Production error-tracking integration goes here (no-op until configured).
}
