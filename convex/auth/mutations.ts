import { v } from "convex/values";
import { mutation, internalMutation } from "../_generated/server";
import { ConvexError } from "convex/values";
import { makeFunctionReference } from "convex/server";
import * as bcrypt from "bcryptjs";
import { rateLimiter } from "../lib/rateLimiter";
import { requireAuth } from "../lib/auth";
import { validatePasswordStrength } from "../lib/utils";
import { DEFAULT_ROLES, DEFAULT_DEAL_STAGES, DEFAULT_LEAD_STAGES } from "../lib/permissions";

const BCRYPT_COST = 12;

// Internal email action, referenced by string to avoid the TS2589 "excessively
// deep" error that resolving `internal.*` triggers against the 59-table schema.
const sendPasswordResetRef = makeFunctionReference<
  "action",
  { email: string; resetUrl: string; userName?: string }
>("actions/email:sendPasswordReset");

// Cryptographically secure token. Math.random() is NOT a CSPRNG and must never
// be used to mint password-reset secrets.
function generateToken(length: number = 64): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let token = '';
  for (let i = 0; i < length; i++) {
    token += chars.charAt(bytes[i] % chars.length);
  }
  return token;
}

// ---------------------------------------------------------------------------
// Internal mutations used by ConvexCredentials authorize handler
// ---------------------------------------------------------------------------

export const createUserWithOrg = internalMutation({
  args: {
    email: v.string(),
    name: v.string(),
    passwordHash: v.string(),
    organizationName: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();

    // Create organization
    const organizationId = await ctx.db.insert("organizations", {
      name: args.organizationName,
      timezone: "UTC",
      currency: "USD",
      status: "ACTIVE",
      isLocked: false,
      createdAt: now,
      updatedAt: now,
    });

    // Create default roles
    const adminRoleData = DEFAULT_ROLES.ADMIN;
    const adminRoleId = await ctx.db.insert("roles", {
      organizationId,
      name: adminRoleData.name,
      description: adminRoleData.description,
      isDefault: false,
      createdAt: now,
      updatedAt: now,
    });

    for (const perm of adminRoleData.permissions) {
      await ctx.db.insert("rolePermissions", {
        roleId: adminRoleId,
        permission: perm.permission,
        scope: perm.scope,
      });
    }

    for (const [key, roleData] of Object.entries(DEFAULT_ROLES)) {
      if (key === "ADMIN") continue;
      const roleId = await ctx.db.insert("roles", {
        organizationId,
        name: roleData.name,
        description: roleData.description,
        isDefault: key === "REP",
        createdAt: now,
        updatedAt: now,
      });
      for (const perm of roleData.permissions) {
        await ctx.db.insert("rolePermissions", {
          roleId,
          permission: perm.permission,
          scope: perm.scope,
        });
      }
    }

    // Create default deal stages
    for (const stage of DEFAULT_DEAL_STAGES) {
      await ctx.db.insert("dealStages", {
        organizationId,
        name: stage.name,
        probability: stage.probability,
        color: stage.color,
        order: stage.order,
        isDefault: stage.isDefault,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Create default lead stages
    for (const stage of DEFAULT_LEAD_STAGES) {
      await ctx.db.insert("leadStages", {
        organizationId,
        name: stage.name,
        description: stage.description,
        color: stage.color,
        order: stage.order,
        isDefault: stage.isDefault,
        isConvertible: stage.isConvertible,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Create user
    const userId = await ctx.db.insert("users", {
      email: args.email,
      passwordHash: args.passwordHash,
      name: args.name,
      role: "ADMIN",
      organizationId,
      customRoleId: adminRoleId,
      isOwner: true,
      tokenVersion: 0,
      createdAt: now,
      updatedAt: now,
    });

    return { userId, organizationId };
  },
});

export const updateLastLogin = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.userId, { lastLoginAt: Date.now() });
  },
});

/**
 * Rate-limit a login attempt by normalized email.
 * Wraps the rate-limiter check so it can be called from the
 * ConvexCredentials.authorize handler (which isn't a MutationCtx).
 * Called BEFORE password verification — counts attempts, not just failures.
 */
export const checkLoginRateLimit = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    await rateLimiter.limit(ctx, "login", { key: args.email, throws: true });
  },
});

/**
 * Record a failed login attempt against the loginFailed bucket so
 * brute-force attempts get locked out faster than the normal login bucket.
 */
export const recordFailedLogin = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    await rateLimiter.limit(ctx, "loginFailed", { key: args.email, throws: true });
  },
});

/**
 * Rate-limit a registration attempt. Keyed by normalized email since IP
 * is not available to ConvexCredentials.authorize.
 */
export const checkRegisterRateLimit = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    await rateLimiter.limit(ctx, "register", { key: args.email, throws: true });
  },
});

// ---------------------------------------------------------------------------
// Public mutations
// ---------------------------------------------------------------------------

export const completeOnboarding = mutation({
  args: {
    plan: v.union(v.literal("STARTER"), v.literal("PRO")),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const now = Date.now();

    const existingSubscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .first();

    if (args.plan === "STARTER") {
      if (existingSubscription) {
        await ctx.db.patch(existingSubscription._id, {
          plan: "STARTER",
          status: "ACTIVE",
          isTrialing: false,
          trialEndsAt: undefined,
          seatsIncluded: 1,
          updatedAt: now,
        });
      } else {
        await ctx.db.insert("subscriptions", {
          organizationId: user.organizationId,
          creemCustomerId: `free_${user.organizationId}`,
          status: "ACTIVE",
          plan: "STARTER",
          seatsIncluded: 1,
          seatsUsed: 1,
          isTrialing: false,
          cancelAtPeriodEnd: false,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    await ctx.db.patch(user._id, {
      hasCompletedOnboarding: true,
      updatedAt: now,
    });

    return { success: true, plan: args.plan };
  },
});

export const forgotPassword = mutation({
  args: {
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const normalizedEmail = args.email.toLowerCase().trim();
    
    await rateLimiter.limit(ctx, "forgotPassword", { key: normalizedEmail, throws: true });
    
    const user = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", normalizedEmail))
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .first();

    if (!user || !user.passwordHash) {
      return { message: "If an account with that email exists, a password reset link has been sent." };
    }

    const token = generateToken();
    const now = Date.now();
    const expiresAt = now + 60 * 60 * 1000;

    await ctx.db.insert("passwordResets", {
      organizationId: user.organizationId,
      userId: user._id,
      email: user.email,
      token,
      expiresAt,
      createdAt: now,
      updatedAt: now,
    });

    // Deliver the reset link by email server-side. The token must NEVER be
    // returned to the caller — doing so allows account takeover for any email.
    const siteUrl = process.env.SITE_URL ?? "https://salesrm.mantaray.digital";
    const resetUrl = `${siteUrl.replace(/\/$/, "")}/reset-password?token=${token}`;
    await ctx.scheduler.runAfter(0, sendPasswordResetRef, {
      email: user.email,
      resetUrl,
      userName: user.name,
    });

    return {
      message: "If an account with that email exists, a password reset link has been sent.",
    };
  },
});

export const resetPassword = mutation({
  args: {
    token: v.string(),
    password: v.string(),
    confirmPassword: v.string(),
  },
  handler: async (ctx, args) => {
    await rateLimiter.limit(ctx, "resetPassword", { key: args.token, throws: true });
    
    if (args.password !== args.confirmPassword) {
      throw new ConvexError("Passwords do not match");
    }

    const passwordError = validatePasswordStrength(args.password);
    if (passwordError) {
      throw new ConvexError(passwordError);
    }

    const resetRecord = await ctx.db
      .query("passwordResets")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();

    if (!resetRecord) {
      throw new ConvexError("Invalid or expired reset token");
    }

    if (resetRecord.usedAt) {
      throw new ConvexError("This reset token has already been used");
    }

    if (Date.now() > resetRecord.expiresAt) {
      throw new ConvexError("Reset token has expired");
    }

    const passwordHash = bcrypt.hashSync(args.password, BCRYPT_COST);
    const now = Date.now();

    const user = await ctx.db.get(resetRecord.userId);
    if (!user) {
      throw new ConvexError("User not found");
    }

    await ctx.db.patch(user._id, {
      passwordHash,
      tokenVersion: user.tokenVersion + 1,
      updatedAt: now,
    });

    await ctx.db.patch(resetRecord._id, {
      usedAt: now,
      updatedAt: now,
    });

    // Invalidate old custom sessions (kept for backward compat during migration)
    const sessions = await ctx.db
      .query("sessions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();
    for (const session of sessions) {
      await ctx.db.delete(session._id);
    }

    // Invalidate auth sessions so user must re-authenticate
    const authSessions = await ctx.db
      .query("authSessions")
      .filter((q) => q.eq(q.field("userId"), user._id))
      .collect();
    for (const authSession of authSessions) {
      await ctx.db.delete(authSession._id);
    }

    return { message: "Password has been reset successfully. Please sign in with your new password." };
  },
});
