import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";
import { notificationType } from "../schema";
import { requireAuth } from "../lib/auth";

export const create = mutation({
  args: {
    userId: v.id("users"),
    type: notificationType,
    title: v.string(),
    message: v.string(),
    link: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    if (user.role !== "ADMIN") {
      throw new ConvexError("Only admins can create notifications for other users");
    }

    const targetUser = await ctx.db.get(args.userId);
    if (!targetUser || targetUser.organizationId !== user.organizationId) {
      throw new ConvexError("Target user not found");
    }

    const notificationId = await ctx.db.insert("notifications", {
      userId: args.userId,
      type: args.type,
      title: args.title,
      message: args.message,
      link: args.link,
      isRead: false,
      createdAt: Date.now(),
    });

    return notificationId;
  },
});

export const markRead = mutation({
  args: {
    id: v.id("notifications"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const notification = await ctx.db.get(args.id);
    if (!notification || notification.userId !== user._id) {
      throw new ConvexError("Notification not found");
    }

    await ctx.db.patch(args.id, {
      isRead: true,
      readAt: Date.now(),
    });

    return { success: true };
  },
});

export const markAllRead = mutation({
  args: {},
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const unreadNotifications = await ctx.db
      .query("notifications")
      .withIndex("by_user_read", (q) => q.eq("userId", user._id).eq("isRead", false))
      .collect();

    const now = Date.now();

    for (const notification of unreadNotifications) {
      await ctx.db.patch(notification._id, {
        isRead: true,
        readAt: now,
      });
    }

    return { success: true, count: unreadNotifications.length };
  },
});

export const remove = mutation({
  args: {
    id: v.id("notifications"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const notification = await ctx.db.get(args.id);
    if (!notification || notification.userId !== user._id) {
      throw new ConvexError("Notification not found");
    }

    await ctx.db.delete(args.id);

    return { success: true };
  },
});
