import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";
import { dealStatus } from "../schema";

export const list = query({
  args: {
    sessionId: v.id("sessions"),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    status: v.optional(dealStatus),
    stageId: v.optional(v.id("dealStages")),
    ownerId: v.optional(v.id("users")),
    search: v.optional(v.string()),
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

    let deals = await ctx.db
      .query("deals")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    if (user.role === "REP") {
      deals = deals.filter((d) => d.ownerId === user._id);
    } else if (user.role === "MANAGER" && user.teamId) {
      const teamMembers = await ctx.db
        .query("users")
        .withIndex("by_organization_team", (q) =>
          q.eq("organizationId", user.organizationId).eq("teamId", user.teamId)
        )
        .collect();
      const teamMemberIds = teamMembers.map((m) => m._id);
      deals = deals.filter((d) => teamMemberIds.includes(d.ownerId));
    }

    if (args.status) {
      deals = deals.filter((d) => d.status === args.status);
    }

    if (args.stageId) {
      deals = deals.filter((d) => d.stageId === args.stageId);
    }

    if (args.ownerId) {
      deals = deals.filter((d) => d.ownerId === args.ownerId);
    }

    if (args.search) {
      const searchLower = args.search.toLowerCase();
      deals = deals.filter((d) => d.name.toLowerCase().includes(searchLower));
    }

    deals.sort((a, b) => b.createdAt - a.createdAt);

    const total = deals.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const paginatedDeals = deals.slice(start, start + limit);

    const enrichedDeals = await Promise.all(
      paginatedDeals.map(async (deal) => {
        const owner = await ctx.db.get(deal.ownerId);
        const stage = await ctx.db.get(deal.stageId);
        const contact = deal.contactId ? await ctx.db.get(deal.contactId) : null;
        const account = deal.accountId ? await ctx.db.get(deal.accountId) : null;

        return {
          ...deal,
          owner: owner ? { _id: owner._id, name: owner.name, avatarUrl: owner.avatarUrl } : null,
          stage: stage ? { _id: stage._id, name: stage.name, color: stage.color } : null,
          contact: contact ? { _id: contact._id, name: contact.name } : null,
          account: account ? { _id: account._id, name: account.name } : null,
        };
      })
    );

    return {
      data: enrichedDeals,
      meta: { total, page, limit, totalPages },
    };
  },
});

export const getById = query({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("deals"),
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

    const deal = await ctx.db.get(args.id);
    if (!deal || deal.deletedAt || deal.organizationId !== user.organizationId) {
      throw new ConvexError("Deal not found");
    }

    if (user.role === "REP" && deal.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    const owner = await ctx.db.get(deal.ownerId);
    const stage = await ctx.db.get(deal.stageId);
    const contact = deal.contactId ? await ctx.db.get(deal.contactId) : null;
    const account = deal.accountId ? await ctx.db.get(deal.accountId) : null;
    const reason = deal.reasonId ? await ctx.db.get(deal.reasonId) : null;

    const activities = await ctx.db
      .query("activities")
      .withIndex("by_organization_deal", (q) =>
        q.eq("organizationId", user.organizationId).eq("dealId", deal._id)
      )
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .order("desc")
      .take(20);

    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .filter((q) =>
        q.and(
          q.eq(q.field("dealId"), deal._id),
          q.neq(q.field("status"), "COMPLETED")
        )
      )
      .take(10);

    return {
      ...deal,
      owner: owner ? { _id: owner._id, name: owner.name, email: owner.email, avatarUrl: owner.avatarUrl } : null,
      stage: stage ? { _id: stage._id, name: stage.name, color: stage.color, probability: stage.probability } : null,
      contact: contact ? { _id: contact._id, name: contact.name, email: contact.email } : null,
      account: account ? { _id: account._id, name: account.name } : null,
      reason: reason ? { _id: reason._id, name: reason.name, type: reason.type } : null,
      activities,
      tasks,
    };
  },
});

export const pipeline = query({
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

    const stages = await ctx.db
      .query("dealStages")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    stages.sort((a, b) => a.order - b.order);

    let openDeals = await ctx.db
      .query("deals")
      .withIndex("by_organization_status", (q) =>
        q.eq("organizationId", user.organizationId).eq("status", "OPEN")
      )
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .collect();

    if (user.role === "REP") {
      openDeals = openDeals.filter((d) => d.ownerId === user._id);
    } else if (user.role === "MANAGER" && user.teamId) {
      const teamMembers = await ctx.db
        .query("users")
        .withIndex("by_organization_team", (q) =>
          q.eq("organizationId", user.organizationId).eq("teamId", user.teamId)
        )
        .collect();
      const teamMemberIds = teamMembers.map((m) => m._id);
      openDeals = openDeals.filter((d) => teamMemberIds.includes(d.ownerId));
    }

    const pipelineData = await Promise.all(
      stages.map(async (stage) => {
        const stageDeals = openDeals.filter((d) => d.stageId === stage._id);
        const totalValue = stageDeals.reduce((sum, d) => sum + d.value, 0);
        const weightedValue = stageDeals.reduce((sum, d) => sum + d.weightedValue, 0);

        const enrichedDeals = await Promise.all(
          stageDeals.map(async (deal) => {
            const owner = await ctx.db.get(deal.ownerId);
            const contact = deal.contactId ? await ctx.db.get(deal.contactId) : null;
            return {
              _id: deal._id,
              name: deal.name,
              value: deal.value,
              expectedCloseDate: deal.expectedCloseDate,
              temperature: deal.temperature,
              owner: owner ? { _id: owner._id, name: owner.name, avatarUrl: owner.avatarUrl } : null,
              contact: contact ? { _id: contact._id, name: contact.name } : null,
            };
          })
        );

        return {
          _id: stage._id,
          name: stage.name,
          color: stage.color,
          probability: stage.probability,
          order: stage.order,
          deals: enrichedDeals,
          totalValue,
          weightedValue,
          count: stageDeals.length,
        };
      })
    );

    const totals = {
      deals: openDeals.length,
      value: openDeals.reduce((sum, d) => sum + d.value, 0),
      weightedValue: openDeals.reduce((sum, d) => sum + d.weightedValue, 0),
    };

    return { stages: pipelineData, totals };
  },
});
