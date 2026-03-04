import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";

export const create = mutation({
  args: {
    sessionId: v.id("sessions"),
    name: v.string(),
    description: v.optional(v.string()),
    permissions: v.optional(v.array(v.object({
      permission: v.string(),
      scope: v.string(),
    }))),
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
      throw new ConvexError("Only admins can create roles");
    }

    const existing = await ctx.db
      .query("roles")
      .withIndex("by_organization_name", (q) =>
        q.eq("organizationId", user.organizationId).eq("name", args.name)
      )
      .first();

    if (existing) {
      throw new ConvexError("Role with this name already exists");
    }

    const now = Date.now();

    const roleId = await ctx.db.insert("roles", {
      organizationId: user.organizationId,
      name: args.name,
      description: args.description,
      isDefault: false,
      createdAt: now,
      updatedAt: now,
    });

    if (args.permissions) {
      for (const perm of args.permissions) {
        await ctx.db.insert("rolePermissions", {
          roleId,
          permission: perm.permission,
          scope: perm.scope,
        });
      }
    }

    return roleId;
  },
});

export const update = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("roles"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    permissions: v.optional(v.array(v.object({
      permission: v.string(),
      scope: v.string(),
    }))),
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
      throw new ConvexError("Only admins can update roles");
    }

    const role = await ctx.db.get(args.id);
    if (!role || role.organizationId !== user.organizationId) {
      throw new ConvexError("Role not found");
    }

    if (role.isDefault) {
      throw new ConvexError("Cannot modify default roles");
    }

    if (args.name && args.name !== role.name) {
      const newName = args.name;
      const existing = await ctx.db
        .query("roles")
        .withIndex("by_organization_name", (q) =>
          q.eq("organizationId", user.organizationId).eq("name", newName)
        )
        .first();

      if (existing) {
        throw new ConvexError("Role with this name already exists");
      }
    }

    const { sessionId, id, permissions, ...updateData } = args;

    await ctx.db.patch(id, {
      ...updateData,
      updatedAt: Date.now(),
    });

    if (permissions !== undefined) {
      const existingPerms = await ctx.db
        .query("rolePermissions")
        .withIndex("by_role", (q) => q.eq("roleId", id))
        .collect();

      for (const perm of existingPerms) {
        await ctx.db.delete(perm._id);
      }

      for (const perm of permissions) {
        await ctx.db.insert("rolePermissions", {
          roleId: id,
          permission: perm.permission,
          scope: perm.scope,
        });
      }
    }

    return id;
  },
});

export const remove = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("roles"),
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
      throw new ConvexError("Only admins can delete roles");
    }

    const role = await ctx.db.get(args.id);
    if (!role || role.organizationId !== user.organizationId) {
      throw new ConvexError("Role not found");
    }

    if (role.isDefault) {
      throw new ConvexError("Cannot delete default roles");
    }

    const usersWithRole = await ctx.db
      .query("users")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    const usersUsingRole = usersWithRole.filter((u) => u.customRoleId === args.id);

    if (usersUsingRole.length > 0) {
      throw new ConvexError("Cannot delete role that is assigned to users");
    }

    const permissions = await ctx.db
      .query("rolePermissions")
      .withIndex("by_role", (q) => q.eq("roleId", args.id))
      .collect();

    for (const perm of permissions) {
      await ctx.db.delete(perm._id);
    }

    await ctx.db.delete(args.id);

    return { success: true };
  },
});
