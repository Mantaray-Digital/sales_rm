import { RateLimiter, MINUTE, HOUR } from "@convex-dev/rate-limiter";
import { components } from "../_generated/api";
import type { MutationCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";

/**
 * Rate limiter configuration for SalesRM
 *
 * Protects against:
 * - Brute force login attempts
 * - Registration spam
 * - Password reset abuse
 * - API abuse
 */
export const rateLimiter = new RateLimiter(components.rateLimiter, {
  // Auth rate limits - per IP/email
  login: {
    kind: "token bucket",
    rate: 5, // 5 attempts
    period: MINUTE, // per minute
    capacity: 10, // burst capacity of 10
  },

  loginFailed: {
    kind: "fixed window",
    rate: 5, // 5 failed attempts
    period: 15 * MINUTE, // per 15 minutes
  },

  register: {
    kind: "fixed window",
    rate: 3, // 3 registrations
    period: HOUR, // per hour per IP
  },

  forgotPassword: {
    kind: "fixed window",
    rate: 3, // 3 reset requests
    period: HOUR, // per hour per email
  },

  resetPassword: {
    kind: "fixed window",
    rate: 5, // 5 reset attempts
    period: HOUR, // per hour per token
  },

  // API rate limits - per user
  apiMutation: {
    kind: "token bucket",
    rate: 100, // 100 mutations
    period: MINUTE, // per minute
    capacity: 200, // burst capacity
  },

  apiBulkOperation: {
    kind: "fixed window",
    rate: 10, // 10 bulk operations
    period: MINUTE, // per minute
  },

  // Data export limits
  dataExport: {
    kind: "fixed window",
    rate: 5, // 5 exports
    period: HOUR, // per hour
  },

  // Public form submission - per IP address
  formSubmit: {
    kind: "fixed window",
    rate: 20, // 20 submissions
    period: HOUR, // per hour per IP
  },

  // Invitation accept/lookup - per token
  inviteAccept: {
    kind: "fixed window",
    rate: 10, // 10 attempts
    period: HOUR, // per hour per token
  },
});

export type RateLimitName = keyof typeof rateLimiter.limits;

/**
 * Throttle a bulk operation (bulkDelete / bulkUpdate* / bulkMove*) per user.
 * Call right after auth in any bulk mutation. Throws when the limit is exceeded.
 */
export async function enforceBulkLimit(ctx: MutationCtx, userId: Id<"users">): Promise<void> {
  await rateLimiter.limit(ctx, "apiBulkOperation", { key: userId, throws: true });
}
