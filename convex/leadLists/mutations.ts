import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";

export const create = mutation({
  args: {
    sessionId: v.id("sessions"),
    name: v.string(),
    description: v.optional(v.string()),
    color: v.string(),
    icon: v.optional(v.string()),
    defaultOwnerId: v.optional(v.id("users")),
    defaultTeamId: v.optional(v.id("teams")),
    useCustomStages: v.optional(v.boolean()),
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

    if (user.role !== "ADMIN" && user.role !== "MANAGER") {
      throw new ConvexError("Only admins and managers can create lead lists");
    }

    const existingLists = await ctx.db
      .query("leadLists")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    const activeLists = existingLists.filter((l) => !l.deletedAt);
    const maxOrder = activeLists.length > 0 ? Math.max(...activeLists.map((l) => l.order)) : -1;

    const now = Date.now();
    const listId = await ctx.db.insert("leadLists", {
      organizationId: user.organizationId,
      name: args.name,
      description: args.description,
      color: args.color,
      icon: args.icon,
      isDefault: activeLists.length === 0,
      defaultOwnerId: args.defaultOwnerId,
      defaultTeamId: args.defaultTeamId,
      useCustomStages: args.useCustomStages ?? false,
      order: maxOrder + 1,
      createdAt: now,
      updatedAt: now,
    });

    return listId;
  },
});

export const update = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("leadLists"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    color: v.optional(v.string()),
    icon: v.optional(v.string()),
    defaultOwnerId: v.optional(v.id("users")),
    defaultTeamId: v.optional(v.id("teams")),
    useCustomStages: v.optional(v.boolean()),
    customScoringRules: v.optional(v.any()),
    customFields: v.optional(v.array(v.object({
      key: v.string(),
      label: v.string(),
      type: v.string(),
      required: v.boolean(),
      options: v.optional(v.array(v.string())),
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

    if (user.role !== "ADMIN" && user.role !== "MANAGER") {
      throw new ConvexError("Only admins and managers can update lead lists");
    }

    const list = await ctx.db.get(args.id);
    if (!list || list.deletedAt || list.organizationId !== user.organizationId) {
      throw new ConvexError("List not found");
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
    id: v.id("leadLists"),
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
      throw new ConvexError("Only admins can delete lead lists");
    }

    const list = await ctx.db.get(args.id);
    if (!list || list.deletedAt || list.organizationId !== user.organizationId) {
      throw new ConvexError("List not found");
    }

    if (list.isDefault) {
      throw new ConvexError("Cannot delete the default list");
    }

    await ctx.db.patch(args.id, {
      deletedAt: Date.now(),
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const setDefault = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("leadLists"),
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
      throw new ConvexError("Only admins can set default list");
    }

    const list = await ctx.db.get(args.id);
    if (!list || list.deletedAt || list.organizationId !== user.organizationId) {
      throw new ConvexError("List not found");
    }

    const allLists = await ctx.db
      .query("leadLists")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    const activeLists = allLists.filter((l) => !l.deletedAt);

    for (const l of activeLists) {
      if (l._id === args.id) {
        await ctx.db.patch(l._id, { isDefault: true, updatedAt: Date.now() });
      } else if (l.isDefault) {
        await ctx.db.patch(l._id, { isDefault: false, updatedAt: Date.now() });
      }
    }

    return { success: true };
  },
});

export const reorder = mutation({
  args: {
    sessionId: v.id("sessions"),
    listIds: v.array(v.id("leadLists")),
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

    if (user.role !== "ADMIN" && user.role !== "MANAGER") {
      throw new ConvexError("Only admins and managers can reorder lists");
    }

    const now = Date.now();
    for (let i = 0; i < args.listIds.length; i++) {
      const list = await ctx.db.get(args.listIds[i]);
      if (list && list.organizationId === user.organizationId && !list.deletedAt) {
        await ctx.db.patch(args.listIds[i], { order: i, updatedAt: now });
      }
    }

    return { success: true };
  },
});

export const linkForm = mutation({
  args: {
    sessionId: v.id("sessions"),
    listId: v.id("leadLists"),
    formId: v.id("forms"),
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

    const list = await ctx.db.get(args.listId);
    if (!list || list.deletedAt || list.organizationId !== user.organizationId) {
      throw new ConvexError("List not found");
    }

    const form = await ctx.db.get(args.formId);
    if (!form || form.organizationId !== user.organizationId) {
      throw new ConvexError("Form not found");
    }

    await ctx.db.patch(args.formId, {
      listId: args.listId,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const unlinkForm = mutation({
  args: {
    sessionId: v.id("sessions"),
    formId: v.id("forms"),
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

    const form = await ctx.db.get(args.formId);
    if (!form || form.organizationId !== user.organizationId) {
      throw new ConvexError("Form not found");
    }

    await ctx.db.patch(args.formId, {
      listId: undefined,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});
