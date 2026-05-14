import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";
import { dealStatus } from "../schema";
import {
  requireAuth,
  requirePermission,
  canAccessResource,
  getTeamMemberIds,
} from "../lib/auth";
import type { Doc, Id } from "../_generated/dataModel";

/**
 * Filter a fetched list of org-scoped resources by the caller's effective
 * permission scope. "all" returns everything; "team" restricts to ids of
 * users on the caller's team; "own" restricts to the caller's own rows.
 */
async function filterByScope<T extends { ownerId: Id<"users"> }>(
  ctx: Parameters<typeof getTeamMemberIds>[0],
  user: Doc<"users">,
  scope: "own" | "team" | "all",
  items: T[]
): Promise<T[]> {
  if (scope === "all" || user.isOwner) return items;
  if (scope === "own") return items.filter((x) => x.ownerId === user._id);
  if (scope === "team") {
    if (!user.teamId) return items.filter((x) => x.ownerId === user._id);
    const teamMemberIds = await getTeamMemberIds(ctx, user.organizationId, user.teamId);
    const teamSet = new Set(teamMemberIds as unknown as string[]);
    return items.filter((x) => teamSet.has(x.ownerId as unknown as string));
  }
  return [];
}

export const list = query({
  args: {
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    status: v.optional(dealStatus),
    stageId: v.optional(v.id("dealStages")),
    ownerId: v.optional(v.id("users")),
    search: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const page = args.page || 1;
    const limit = args.limit || 20;

    const readScope = await requirePermission(ctx, user, "deals.read");

    let deals = await ctx.db
      .query("deals")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    deals = await filterByScope(ctx, user, readScope, deals);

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
    id: v.id("deals"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const deal = await ctx.db.get(args.id);
    if (!deal || deal.deletedAt || deal.organizationId !== user.organizationId) {
      throw new ConvexError("Deal not found");
    }

    const readScope = await requirePermission(ctx, user, "deals.read");
    if (!(await canAccessResource(ctx, user, deal.ownerId, readScope))) {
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
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    const readScope = await requirePermission(ctx, user, "deals.read");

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

    openDeals = await filterByScope(ctx, user, readScope, openDeals);

    // Owner/contact name+avatar are denormalized onto deals (see schema.ts)
    // so this query stays O(stages + deals) instead of fanning out to N+2
    // db.get calls per deal. Falls back to a lookup if a deal predates the
    // denormalization (backfill via convex/migrations/backfillDealDenormalized).
    const ownerCache = new Map<string, { name: string; avatarUrl?: string } | null>();
    const contactCache = new Map<string, { name: string } | null>();

    async function getOwner(ownerId: typeof openDeals[number]["ownerId"]) {
      const key = ownerId as unknown as string;
      if (ownerCache.has(key)) return ownerCache.get(key) ?? null;
      const owner = await ctx.db.get(ownerId);
      const value = owner ? { name: owner.name, avatarUrl: owner.avatarUrl } : null;
      ownerCache.set(key, value);
      return value;
    }

    async function getContact(contactId: NonNullable<typeof openDeals[number]["contactId"]>) {
      const key = contactId as unknown as string;
      if (contactCache.has(key)) return contactCache.get(key) ?? null;
      const contact = await ctx.db.get(contactId);
      const value = contact ? { name: contact.name } : null;
      contactCache.set(key, value);
      return value;
    }

    const pipelineData = await Promise.all(
      stages.map(async (stage) => {
        const stageDeals = openDeals.filter((d) => d.stageId === stage._id);
        const totalValue = stageDeals.reduce((sum, d) => sum + d.value, 0);
        const weightedValue = stageDeals.reduce((sum, d) => sum + d.weightedValue, 0);

        const enrichedDeals = await Promise.all(
          stageDeals.map(async (deal) => {
            let ownerName = deal.ownerName;
            let ownerAvatarUrl = deal.ownerAvatarUrl;
            if (ownerName === undefined) {
              const owner = await getOwner(deal.ownerId);
              ownerName = owner?.name;
              ownerAvatarUrl = owner?.avatarUrl;
            }

            let contactName = deal.contactName;
            if (contactName === undefined && deal.contactId) {
              const contact = await getContact(deal.contactId);
              contactName = contact?.name;
            }

            return {
              _id: deal._id,
              name: deal.name,
              value: deal.value,
              expectedCloseDate: deal.expectedCloseDate,
              temperature: deal.temperature,
              owner: ownerName
                ? { _id: deal.ownerId, name: ownerName, avatarUrl: ownerAvatarUrl }
                : null,
              contact: deal.contactId && contactName
                ? { _id: deal.contactId, name: contactName }
                : null,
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
