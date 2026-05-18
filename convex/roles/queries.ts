import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";
import { requireAuth } from "../lib/auth";

export const list = query({
  args: {},
  handler: async (ctx, _args) => {
    const user = await requireAuth(ctx);

    const [roles, orgUsers] = await Promise.all([
      ctx.db
        .query("roles")
        .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
        .collect(),
      ctx.db
        .query("users")
        .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
        .collect(),
    ]);

    const usersPerRole = new Map<string, number>();
    for (const u of orgUsers) {
      if (!u.customRoleId) continue;
      usersPerRole.set(u.customRoleId, (usersPerRole.get(u.customRoleId) ?? 0) + 1);
    }

    const data = await Promise.all(
      roles.map(async (role) => {
        const permissions = await ctx.db
          .query("rolePermissions")
          .withIndex("by_role", (q) => q.eq("roleId", role._id))
          .collect();

        return {
          ...role,
          permissions,
          _count: { users: usersPerRole.get(role._id) ?? 0 },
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
    id: v.id("roles"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const role = await ctx.db.get(args.id);
    if (!role || role.organizationId !== user.organizationId) {
      throw new ConvexError("Role not found");
    }

    const [permissions, orgUsers] = await Promise.all([
      ctx.db
        .query("rolePermissions")
        .withIndex("by_role", (q) => q.eq("roleId", role._id))
        .collect(),
      ctx.db
        .query("users")
        .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
        .collect(),
    ]);

    const userCount = orgUsers.filter((u) => u.customRoleId === role._id).length;

    return {
      ...role,
      permissions,
      _count: { users: userCount },
    };
  },
});
