import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";
import { activityType } from "../schema";

export const list = query({
  args: {
    sessionId: v.id("sessions"),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    type: v.optional(activityType),
    contactId: v.optional(v.id("contacts")),
    accountId: v.optional(v.id("accounts")),
    dealId: v.optional(v.id("deals")),
    leadId: v.optional(v.id("leads")),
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

    const page = args.page || 1;
    const limit = args.limit || 20;

    let activitiesQuery = ctx.db
      .query("activities")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      );

    let allActivities = await activitiesQuery.collect();

    if (args.type) {
      allActivities = allActivities.filter((a) => a.type === args.type);
    }
    if (args.contactId) {
      allActivities = allActivities.filter((a) => a.contactId === args.contactId);
    }
    if (args.accountId) {
      allActivities = allActivities.filter((a) => a.accountId === args.accountId);
    }
    if (args.dealId) {
      allActivities = allActivities.filter((a) => a.dealId === args.dealId);
    }
    if (args.leadId) {
      allActivities = allActivities.filter((a) => a.leadId === args.leadId);
    }

    allActivities.sort((a, b) => b.createdAt - a.createdAt);

    const total = allActivities.length;
    const totalPages = Math.ceil(total / limit);
    const paginatedActivities = allActivities.slice((page - 1) * limit, page * limit);

    const data = await Promise.all(
      paginatedActivities.map(async (activity) => {
        const [activityUser, contact, account, deal, lead] = await Promise.all([
          ctx.db.get(activity.userId),
          activity.contactId ? ctx.db.get(activity.contactId) : null,
          activity.accountId ? ctx.db.get(activity.accountId) : null,
          activity.dealId ? ctx.db.get(activity.dealId) : null,
          activity.leadId ? ctx.db.get(activity.leadId) : null,
        ]);

        return {
          ...activity,
          user: activityUser
            ? { id: activityUser._id, name: activityUser.name, avatarUrl: activityUser.avatarUrl }
            : null,
          contact: contact ? { id: contact._id, name: contact.name } : null,
          account: account ? { id: account._id, name: account.name } : null,
          deal: deal ? { id: deal._id, name: deal.name } : null,
          lead: lead ? { id: lead._id, name: [lead.firstName, lead.lastName].filter(Boolean).join(' ') || lead.company || 'Unnamed Lead', company: lead.company } : null,
        };
      })
    );

    return {
      data,
      meta: { total, page, limit, totalPages },
    };
  },
});

export const teamFeed = query({
  args: {
    sessionId: v.id("sessions"),
    limit: v.optional(v.number()),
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

    const limit = args.limit || 20;

    const activities = await ctx.db
      .query("activities")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .order("desc")
      .take(limit);

    const data = await Promise.all(
      activities.map(async (activity) => {
        const [activityUser, contact, account, deal] = await Promise.all([
          ctx.db.get(activity.userId),
          activity.contactId ? ctx.db.get(activity.contactId) : null,
          activity.accountId ? ctx.db.get(activity.accountId) : null,
          activity.dealId ? ctx.db.get(activity.dealId) : null,
        ]);

        return {
          ...activity,
          user: activityUser
            ? { id: activityUser._id, name: activityUser.name, avatarUrl: activityUser.avatarUrl }
            : null,
          contact: contact ? { id: contact._id, name: contact.name } : null,
          account: account ? { id: account._id, name: account.name } : null,
          deal: deal ? { id: deal._id, name: deal.name } : null,
        };
      })
    );

    return data;
  },
});

export const byDeal = query({
  args: {
    sessionId: v.id("sessions"),
    dealId: v.id("deals"),
    limit: v.optional(v.number()),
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

    const deal = await ctx.db.get(args.dealId);
    if (!deal || deal.organizationId !== user.organizationId) {
      throw new ConvexError("Deal not found");
    }

    const limit = args.limit || 50;

    const activities = await ctx.db
      .query("activities")
      .withIndex("by_organization_deal", (q) =>
        q.eq("organizationId", user.organizationId).eq("dealId", args.dealId)
      )
      .order("desc")
      .take(limit);

    const data = await Promise.all(
      activities
        .filter((a) => !a.deletedAt)
        .map(async (activity) => {
          const [activityUser, contact] = await Promise.all([
            ctx.db.get(activity.userId),
            activity.contactId ? ctx.db.get(activity.contactId) : null,
          ]);

          return {
            ...activity,
            user: activityUser
              ? { id: activityUser._id, name: activityUser.name, avatarUrl: activityUser.avatarUrl }
              : null,
            contact: contact ? { id: contact._id, name: contact.name } : null,
          };
        })
    );

    return { data };
  },
});

export const getById = query({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("activities"),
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

    const activity = await ctx.db.get(args.id);
    if (!activity || activity.deletedAt || activity.organizationId !== user.organizationId) {
      throw new ConvexError("Activity not found");
    }

    const [activityUser, contact, account, deal] = await Promise.all([
      ctx.db.get(activity.userId),
      activity.contactId ? ctx.db.get(activity.contactId) : null,
      activity.accountId ? ctx.db.get(activity.accountId) : null,
      activity.dealId ? ctx.db.get(activity.dealId) : null,
    ]);

    return {
      ...activity,
      user: activityUser
        ? { id: activityUser._id, name: activityUser.name, email: activityUser.email, avatarUrl: activityUser.avatarUrl }
        : null,
      contact: contact
        ? { id: contact._id, name: contact.name, email: contact.email, phone: contact.phone }
        : null,
      account: account ? { id: account._id, name: account.name } : null,
      deal: deal ? { id: deal._id, name: deal.name, value: deal.value } : null,
    };
  },
});
