import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";

export const list = query({
  args: {
    sessionId: v.id("sessions"),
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

    const roles = await ctx.db
      .query("roles")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    const data = await Promise.all(
      roles.map(async (role) => {
        const permissions = await ctx.db
          .query("rolePermissions")
          .withIndex("by_role", (q) => q.eq("roleId", role._id))
          .collect();

        return {
          ...role,
          permissions,
        };
      })
    );

    data.sort((a, b) => {
      if (a.isDefault && !b.isDefault) return -1;
      if (!a.isDefault && b.isDefault) return 1;
      return a.name.localeCompare(b.name);
    });

    return data;
  },
});

export const getById = query({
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

    const role = await ctx.db.get(args.id);
    if (!role || role.organizationId !== user.organizationId) {
      throw new ConvexError("Role not found");
    }

    const permissions = await ctx.db
      .query("rolePermissions")
      .withIndex("by_role", (q) => q.eq("roleId", role._id))
      .collect();

    return {
      ...role,
      permissions,
    };
  },
});
