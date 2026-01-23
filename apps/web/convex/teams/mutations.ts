import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";
import { userRole } from "../schema";

function generateToken(length: number = 32): string {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const create = mutation({
  args: {
    sessionId: v.id("sessions"),
    name: v.string(),
    description: v.optional(v.string()),
    managerId: v.optional(v.id("users")),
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

    if (user.role !== "ADMIN") {
      throw new ConvexError("Only admins can create teams");
    }

    const managerId = args.managerId || user._id;

    if (args.managerId) {
      const manager = await ctx.db.get(args.managerId);
      if (!manager || manager.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid manager");
      }
    }

    const now = Date.now();

    const teamId = await ctx.db.insert("teams", {
      name: args.name,
      organizationId: user.organizationId,
      managerId,
      createdAt: now,
      updatedAt: now,
    });

    return teamId;
  },
});

export const update = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("teams"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    managerId: v.optional(v.id("users")),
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

    if (user.role !== "ADMIN") {
      throw new ConvexError("Only admins can update teams");
    }

    const team = await ctx.db.get(args.id);
    if (!team || team.deletedAt || team.organizationId !== user.organizationId) {
      throw new ConvexError("Team not found");
    }

    if (args.managerId) {
      const manager = await ctx.db.get(args.managerId);
      if (!manager || manager.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid manager");
      }
    }

    const { sessionId, id, ...updateData } = args;

    await ctx.db.patch(id, {
      ...updateData,
      updatedAt: Date.now(),
    });

    return id;
  },
});

export const remove = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("teams"),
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

    if (user.role !== "ADMIN") {
      throw new ConvexError("Only admins can delete teams");
    }

    const team = await ctx.db.get(args.id);
    if (!team || team.deletedAt || team.organizationId !== user.organizationId) {
      throw new ConvexError("Team not found");
    }

    await ctx.db.delete(args.id);

    return { success: true };
  },
});

export const addMember = mutation({
  args: {
    sessionId: v.id("sessions"),
    teamId: v.id("teams"),
    userId: v.id("users"),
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

    if (user.role !== "ADMIN") {
      throw new ConvexError("Only admins can manage team members");
    }

    const team = await ctx.db.get(args.teamId);
    if (!team || team.deletedAt || team.organizationId !== user.organizationId) {
      throw new ConvexError("Team not found");
    }

    const targetUser = await ctx.db.get(args.userId);
    if (!targetUser || targetUser.organizationId !== user.organizationId) {
      throw new ConvexError("User not found");
    }

    await ctx.db.patch(args.userId, {
      teamId: args.teamId,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const removeMember = mutation({
  args: {
    sessionId: v.id("sessions"),
    teamId: v.id("teams"),
    userId: v.id("users"),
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

    if (user.role !== "ADMIN") {
      throw new ConvexError("Only admins can manage team members");
    }

    const team = await ctx.db.get(args.teamId);
    if (!team || team.deletedAt || team.organizationId !== user.organizationId) {
      throw new ConvexError("Team not found");
    }

    await ctx.db.patch(args.userId, {
      teamId: undefined,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const updateOrganization = mutation({
  args: {
    sessionId: v.id("sessions"),
    name: v.optional(v.string()),
    timezone: v.optional(v.string()),
    currency: v.optional(v.string()),
    dateFormat: v.optional(v.string()),
    logoUrl: v.optional(v.string()),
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

    if (user.role !== "ADMIN") {
      throw new ConvexError("Only admins can update organization settings");
    }

    const { sessionId, ...updateData } = args;

    await ctx.db.patch(user.organizationId, {
      ...updateData,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const inviteUser = mutation({
  args: {
    sessionId: v.id("sessions"),
    email: v.string(),
    name: v.string(),
    role: v.optional(userRole),
    customRoleId: v.optional(v.id("roles")),
    teamId: v.optional(v.id("teams")),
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

    if (user.role !== "ADMIN") {
      throw new ConvexError("Only admins can invite users");
    }

    const normalizedEmail = args.email.toLowerCase().trim();
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .first();

    if (existingUser) {
      throw new ConvexError("User with this email already exists");
    }

    const org = await ctx.db.get(user.organizationId);
    if (!org) {
      throw new ConvexError("Organization not found");
    }

    if (org.isLocked) {
      throw new ConvexError("Organization is locked. Please resubscribe to invite users.");
    }

    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .first();

    const activeUsers = await ctx.db
      .query("users")
      .withIndex("by_organization_deleted", (q) => 
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    const seatsIncluded = subscription?.seatsIncluded ?? 1;
    if (activeUsers.length >= seatsIncluded) {
      throw new ConvexError("Seat limit reached. Please add more seats to invite users.");
    }

    const token = generateToken(32);
    const now = Date.now();

    const invitationId = await ctx.db.insert("invitations", {
      organizationId: user.organizationId,
      email: normalizedEmail,
      role: args.role || "REP",
      customRoleId: args.customRoleId,
      teamId: args.teamId,
      token,
      status: "PENDING",
      invitedById: user._id,
      expiresAt: now + 7 * 24 * 60 * 60 * 1000,
      createdAt: now,
      updatedAt: now,
    });

    return { invitationId, token };
  },
});

export const updateUserRole = mutation({
  args: {
    sessionId: v.id("sessions"),
    userId: v.id("users"),
    role: v.optional(userRole),
    customRoleId: v.optional(v.id("roles")),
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

    if (user.role !== "ADMIN") {
      throw new ConvexError("Only admins can update user roles");
    }

    const targetUser = await ctx.db.get(args.userId);
    if (!targetUser || targetUser.organizationId !== user.organizationId) {
      throw new ConvexError("User not found");
    }

    await ctx.db.patch(args.userId, {
      ...(args.role && { role: args.role }),
      ...(args.customRoleId && { customRoleId: args.customRoleId }),
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const deleteUser = mutation({
  args: {
    sessionId: v.id("sessions"),
    userId: v.id("users"),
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

    if (user.role !== "ADMIN") {
      throw new ConvexError("Only admins can delete users");
    }

    const targetUser = await ctx.db.get(args.userId);
    if (!targetUser || targetUser.organizationId !== user.organizationId) {
      throw new ConvexError("User not found");
    }

    if (targetUser.isOwner) {
      throw new ConvexError("Cannot delete organization owner");
    }

    await ctx.db.patch(args.userId, {
      deletedAt: Date.now(),
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const deleteInvitation = mutation({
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

    if (user.role !== "ADMIN") {
      throw new ConvexError("Only admins can delete invitations");
    }

    const invitation = await ctx.db.get(args.invitationId);
    if (!invitation || invitation.organizationId !== user.organizationId) {
      throw new ConvexError("Invitation not found");
    }

    await ctx.db.delete(args.invitationId);

    return { success: true };
  },
});
