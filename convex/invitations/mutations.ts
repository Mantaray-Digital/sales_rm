import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";

export const accept = mutation({
  args: {
    token: v.string(),
    name: v.string(),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    const invitation = await ctx.db
      .query("invitations")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();

    if (!invitation) {
      throw new ConvexError("Invalid invitation token");
    }

    if (invitation.status !== "PENDING") {
      throw new ConvexError("Invitation has already been used or expired");
    }

    if (invitation.expiresAt < Date.now()) {
      await ctx.db.patch(invitation._id, { status: "EXPIRED" });
      throw new ConvexError("Invitation has expired");
    }

    const normalizedEmail = invitation.email.toLowerCase().trim();
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .first();

    if (existingUser && !existingUser.deletedAt) {
      throw new ConvexError("A user with this email already exists");
    }

    const organization = await ctx.db.get(invitation.organizationId);
    if (!organization) {
      throw new ConvexError("Organization not found");
    }

    if (organization.isLocked) {
      throw new ConvexError("Organization is locked. Please resubscribe to continue.");
    }

    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_organization", (q) => q.eq("organizationId", invitation.organizationId))
      .first();

    const userCount = await ctx.db
      .query("users")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", invitation.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    const seatsIncluded = subscription?.seatsIncluded ?? 1;
    if (userCount.length >= seatsIncluded) {
      throw new ConvexError("Seat limit reached. Please add more seats to continue.");
    }

    const now = Date.now();

    const userId = await ctx.db.insert("users", {
      organizationId: invitation.organizationId,
      teamId: invitation.teamId,
      email: normalizedEmail,
      passwordHash: args.password,
      name: args.name,
      role: invitation.role,
      customRoleId: invitation.customRoleId,
      isOwner: false,
      tokenVersion: 0,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.patch(invitation._id, {
      status: "ACCEPTED",
      acceptedAt: now,
      updatedAt: now,
    });

    const refreshToken = `refresh_${Math.random().toString(36).substring(2)}${Date.now()}`;
    const sessionExpiresAt = now + 7 * 24 * 60 * 60 * 1000;

    const sessionId = await ctx.db.insert("sessions", {
      userId,
      refreshToken,
      expiresAt: sessionExpiresAt,
      createdAt: now,
    });

    return {
      userId,
      sessionId,
      refreshToken,
      user: {
        _id: userId,
        email: normalizedEmail,
        name: args.name,
        role: invitation.role,
        organizationId: invitation.organizationId,
      },
    };
  },
});

export const getByToken = mutation({
  args: {
    token: v.string(),
  },
  handler: async (ctx, args) => {
    const invitation = await ctx.db
      .query("invitations")
      .withIndex("by_token", (q) => q.eq("token", args.token))
      .first();

    if (!invitation) {
      throw new ConvexError("Invalid invitation token");
    }

    if (invitation.status !== "PENDING") {
      throw new ConvexError("Invitation has already been used or expired");
    }

    if (invitation.expiresAt < Date.now()) {
      await ctx.db.patch(invitation._id, { status: "EXPIRED" });
      throw new ConvexError("Invitation has expired");
    }

    const organization = await ctx.db.get(invitation.organizationId);

    return {
      email: invitation.email,
      role: invitation.role,
      organization: organization ? { name: organization.name } : null,
      expiresAt: invitation.expiresAt,
    };
  },
});

export const resend = mutation({
  args: {
    sessionId: v.id("sessions"),
    invitationId: v.id("invitations"),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Permission denied");
    }

    const invitation = await ctx.db.get(args.invitationId);
    if (!invitation || invitation.organizationId !== user.organizationId) {
      throw new ConvexError("Invitation not found");
    }

    if (invitation.status !== "PENDING") {
      throw new ConvexError("Can only resend pending invitations");
    }

    const now = Date.now();
    const newToken = `inv_${Math.random().toString(36).substring(2)}${Date.now()}`;
    const newExpiresAt = now + 7 * 24 * 60 * 60 * 1000;

    await ctx.db.patch(args.invitationId, {
      token: newToken,
      expiresAt: newExpiresAt,
      updatedAt: now,
    });

    return {
      token: newToken,
      expiresAt: newExpiresAt,
    };
  },
});

export const revoke = mutation({
  args: {
    sessionId: v.id("sessions"),
    invitationId: v.id("invitations"),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Permission denied");
    }

    const invitation = await ctx.db.get(args.invitationId);
    if (!invitation || invitation.organizationId !== user.organizationId) {
      throw new ConvexError("Invitation not found");
    }

    if (invitation.status !== "PENDING") {
      throw new ConvexError("Can only revoke pending invitations");
    }

    await ctx.db.patch(args.invitationId, {
      status: "REVOKED",
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});
