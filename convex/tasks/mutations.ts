import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";
import { priority, taskStatus } from "../schema";
import { requireAuth } from "../lib/auth";

export const create = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    dueDate: v.optional(v.number()),
    priority: v.optional(priority),
    status: v.optional(taskStatus),
    assigneeId: v.optional(v.id("users")),
    contactId: v.optional(v.id("contacts")),
    accountId: v.optional(v.id("accounts")),
    dealId: v.optional(v.id("deals")),
    leadId: v.optional(v.id("leads")),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    if (args.assigneeId) {
      const assignee = await ctx.db.get(args.assigneeId);
      if (!assignee || assignee.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid assignee");
      }
    }

    if (args.contactId) {
      const contact = await ctx.db.get(args.contactId);
      if (!contact || contact.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid contact");
      }
    }

    if (args.dealId) {
      const deal = await ctx.db.get(args.dealId);
      if (!deal || deal.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid deal");
      }
    }

    const data = args;
    const now = Date.now();

    const taskId = await ctx.db.insert("tasks", {
      ...data,
      organizationId: user.organizationId,
      assigneeId: data.assigneeId || user._id,
      createdById: user._id,
      priority: data.priority || "MEDIUM",
      status: data.status || "TODO",
      reminderSent: false,
      escalationLevel: 0,
      createdAt: now,
      updatedAt: now,
    });

    return taskId;
  },
});

export const update = mutation({
  args: {
    id: v.id("tasks"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    dueDate: v.optional(v.number()),
    priority: v.optional(priority),
    status: v.optional(taskStatus),
    assigneeId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const task = await ctx.db.get(args.id);
    if (!task || task.deletedAt || task.organizationId !== user.organizationId) {
      throw new ConvexError("Task not found");
    }

    if (args.assigneeId) {
      const assignee = await ctx.db.get(args.assigneeId);
      if (!assignee || assignee.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid assignee");
      }
    }

    const { id, ...updateData } = args;

    await ctx.db.patch(id, {
      ...updateData,
      updatedAt: Date.now(),
    });

    return id;
  },
});

export const complete = mutation({
  args: {
    id: v.id("tasks"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const task = await ctx.db.get(args.id);
    if (!task || task.deletedAt || task.organizationId !== user.organizationId) {
      throw new ConvexError("Task not found");
    }

    const now = Date.now();

    await ctx.db.patch(args.id, {
      status: "COMPLETED",
      completedAt: now,
      updatedAt: now,
    });

    return { success: true };
  },
});

export const snooze = mutation({
  args: {
    id: v.id("tasks"),
    until: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const task = await ctx.db.get(args.id);
    if (!task || task.deletedAt || task.organizationId !== user.organizationId) {
      throw new ConvexError("Task not found");
    }

    await ctx.db.patch(args.id, {
      snoozedUntil: args.until,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const remove = mutation({
  args: {
    id: v.id("tasks"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const task = await ctx.db.get(args.id);
    if (!task || task.deletedAt || task.organizationId !== user.organizationId) {
      throw new ConvexError("Task not found");
    }

    await ctx.db.patch(args.id, {
      deletedAt: Date.now(),
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});
