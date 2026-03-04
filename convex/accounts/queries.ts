import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";

export const list = query({
  args: {
    sessionId: v.id("sessions"),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    ownerId: v.optional(v.id("users")),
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

    let accounts = await ctx.db
      .query("accounts")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    if (user.role === "REP") {
      accounts = accounts.filter((a) => a.ownerId === user._id);
    } else if (user.role === "MANAGER" && user.teamId) {
      const teamMembers = await ctx.db
        .query("users")
        .withIndex("by_organization_team", (q) =>
          q.eq("organizationId", user.organizationId).eq("teamId", user.teamId)
        )
        .collect();
      const teamMemberIds = teamMembers.map((m) => m._id);
      accounts = accounts.filter((a) => teamMemberIds.includes(a.ownerId));
    }

    if (args.search) {
      const searchLower = args.search.toLowerCase();
      accounts = accounts.filter((a) => a.name.toLowerCase().includes(searchLower));
    }

    if (args.ownerId) {
      accounts = accounts.filter((a) => a.ownerId === args.ownerId);
    }

    accounts.sort((a, b) => b.createdAt - a.createdAt);

    const total = accounts.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const paginatedAccounts = accounts.slice(start, start + limit);

    const enrichedAccounts = await Promise.all(
      paginatedAccounts.map(async (account) => {
        const owner = await ctx.db.get(account.ownerId);
        const contactCount = (await ctx.db
          .query("contacts")
          .withIndex("by_organization_account", (q) =>
            q.eq("organizationId", user.organizationId).eq("accountId", account._id)
          )
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect()).length;

        const dealCount = (await ctx.db
          .query("deals")
          .withIndex("by_organization_deleted", (q) =>
            q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
          )
          .filter((q) => q.eq(q.field("accountId"), account._id))
          .collect()).length;

        return {
          ...account,
          owner: owner ? { _id: owner._id, name: owner.name, avatarUrl: owner.avatarUrl } : null,
          _count: { contacts: contactCount, deals: dealCount },
        };
      })
    );

    return {
      data: enrichedAccounts,
      meta: { total, page, limit, totalPages },
    };
  },
});

export const getById = query({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("accounts"),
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

    const account = await ctx.db.get(args.id);
    if (!account || account.deletedAt || account.organizationId !== user.organizationId) {
      throw new ConvexError("Account not found");
    }

    if (user.role === "REP" && account.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    const owner = await ctx.db.get(account.ownerId);

    const contacts = await ctx.db
      .query("contacts")
      .withIndex("by_organization_account", (q) =>
        q.eq("organizationId", user.organizationId).eq("accountId", account._id)
      )
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .collect();

    const deals = await ctx.db
      .query("deals")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .filter((q) => q.eq(q.field("accountId"), account._id))
      .collect();

    const enrichedDeals = await Promise.all(
      deals.map(async (deal) => {
        const stage = await ctx.db.get(deal.stageId);
        return { ...deal, stage: stage ? { _id: stage._id, name: stage.name } : null };
      })
    );

    return {
      ...account,
      owner: owner ? { _id: owner._id, name: owner.name, email: owner.email, avatarUrl: owner.avatarUrl } : null,
      contacts,
      deals: enrichedDeals,
    };
  },
});
