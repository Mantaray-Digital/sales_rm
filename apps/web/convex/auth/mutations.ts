import { v } from "convex/values";
import { mutation, internalMutation } from "../_generated/server";
import { Id } from "../_generated/dataModel";
import { ConvexError } from "convex/values";
import * as bcrypt from "bcryptjs";
import { DEFAULT_ROLES, DEFAULT_DEAL_STAGES, DEFAULT_LEAD_STAGES } from "../lib/permissions";

const BCRYPT_COST = 12;
const ACCESS_TOKEN_EXPIRY = 15 * 60 * 1000;
const REFRESH_TOKEN_EXPIRY = 7 * 24 * 60 * 60 * 1000;

function generateToken(length: number = 64): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let token = '';
  for (let i = 0; i < length; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

export const register = mutation({
  args: {
    email: v.string(),
    password: v.string(),
    name: v.string(),
    organizationName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const normalizedEmail = args.email.toLowerCase().trim();
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .first();

    if (existingUser) {
      throw new ConvexError("User with this email already exists");
    }

    const passwordHash = bcrypt.hashSync(args.password, BCRYPT_COST);
    const now = Date.now();

    const organizationId = await ctx.db.insert("organizations", {
      name: args.organizationName || `${args.name}'s Organization`,
      timezone: "UTC",
      currency: "USD",
      status: "ACTIVE",
      isLocked: false,
      createdAt: now,
      updatedAt: now,
    });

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

    const userId = await ctx.db.insert("users", {
      email: normalizedEmail,
      passwordHash,
      name: args.name,
      role: "ADMIN",
      organizationId,
      customRoleId: adminRoleId,
      isOwner: true,
      tokenVersion: 0,
      createdAt: now,
      updatedAt: now,
    });

    const refreshToken = generateToken();
    const sessionId = await ctx.db.insert("sessions", {
      userId,
      refreshToken,
      expiresAt: now + REFRESH_TOKEN_EXPIRY,
      createdAt: now,
    });

    const user = await ctx.db.get(userId);

    return {
      user: {
        _id: userId,
        email: user!.email,
        name: user!.name,
        role: user!.role,
        organizationId: user!.organizationId,
        isOwner: user!.isOwner,
        createdAt: user!.createdAt,
      },
      sessionId,
      refreshToken,
      expiresIn: ACCESS_TOKEN_EXPIRY,
    };
  },
});

export const login = mutation({
  args: {
    email: v.string(),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    const normalizedEmail = args.email.toLowerCase().trim();
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .first();

    if (!user || !user.passwordHash) {
      throw new ConvexError("Invalid credentials");
    }

    const isPasswordValid = bcrypt.compareSync(args.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new ConvexError("Invalid credentials");
    }

    const now = Date.now();

    await ctx.db.patch(user._id, { lastLoginAt: now });

    const refreshToken = generateToken();
    const sessionId = await ctx.db.insert("sessions", {
      userId: user._id,
      refreshToken,
      expiresAt: now + REFRESH_TOKEN_EXPIRY,
      createdAt: now,
    });

    return {
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId,
        teamId: user.teamId,
        avatarUrl: user.avatarUrl,
        customRoleId: user.customRoleId,
        isOwner: user.isOwner,
        createdAt: user.createdAt,
      },
      sessionId,
      refreshToken,
      expiresIn: ACCESS_TOKEN_EXPIRY,
    };
  },
});

export const refresh = mutation({
  args: {
    refreshToken: v.string(),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db
      .query("sessions")
      .withIndex("by_refresh_token", (q) => q.eq("refreshToken", args.refreshToken))
      .first();

    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Invalid or expired refresh token");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const now = Date.now();

    await ctx.db.delete(session._id);

    const newRefreshToken = generateToken();
    const newSessionId = await ctx.db.insert("sessions", {
      userId: user._id,
      refreshToken: newRefreshToken,
      expiresAt: now + REFRESH_TOKEN_EXPIRY,
      createdAt: now,
    });

    return {
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId,
        teamId: user.teamId,
        avatarUrl: user.avatarUrl,
        customRoleId: user.customRoleId,
        isOwner: user.isOwner,
        createdAt: user.createdAt,
      },
      sessionId: newSessionId,
      refreshToken: newRefreshToken,
      expiresIn: ACCESS_TOKEN_EXPIRY,
    };
  },
});

export const logout = mutation({
  args: {
    sessionId: v.id("sessions"),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (session) {
      await ctx.db.delete(session._id);
    }
    return { success: true };
  },
});

export const forgotPassword = mutation({
  args: {
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const normalizedEmail = args.email.toLowerCase().trim();
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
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

    return { 
      message: "If an account with that email exists, a password reset link has been sent.",
      _internal: { token, userId: user._id },
    };
  },
});

export const completeOnboarding = mutation({
  args: {
    sessionId: v.id("sessions"),
    plan: v.union(v.literal("STARTER"), v.literal("PRO")),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Invalid or expired session");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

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
    } else {
      const TRIAL_DURATION_DAYS = 7;
      const TRIAL_SEATS_INCLUDED = 3;
      const trialEndsAt = now + TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000;

      if (existingSubscription) {
        await ctx.db.patch(existingSubscription._id, {
          plan: "PRO",
          status: "TRIALING",
          isTrialing: true,
          trialEndsAt,
          seatsIncluded: TRIAL_SEATS_INCLUDED,
          updatedAt: now,
        });
      } else {
        await ctx.db.insert("subscriptions", {
          organizationId: user.organizationId,
          creemCustomerId: `pending_${user.organizationId}`,
          status: "TRIALING",
          plan: "PRO",
          seatsIncluded: TRIAL_SEATS_INCLUDED,
          seatsUsed: 1,
          trialEndsAt,
          isTrialing: true,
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

export const resetPassword = mutation({
  args: {
    token: v.string(),
    password: v.string(),
    confirmPassword: v.string(),
  },
  handler: async (ctx, args) => {
    if (args.password !== args.confirmPassword) {
      throw new ConvexError("Passwords do not match");
    }

    if (args.password.length < 8) {
      throw new ConvexError("Password must be at least 8 characters long");
    }

    const hasUpperCase = /[A-Z]/.test(args.password);
    const hasLowerCase = /[a-z]/.test(args.password);
    const hasNumber = /\d/.test(args.password);

    if (!hasUpperCase || !hasLowerCase || !hasNumber) {
      throw new ConvexError("Password must contain at least one uppercase letter, one lowercase letter, and one number");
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

    const sessions = await ctx.db
      .query("sessions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .collect();

    for (const session of sessions) {
      await ctx.db.delete(session._id);
    }

    return { message: "Password has been reset successfully. Please sign in with your new password." };
  },
});
