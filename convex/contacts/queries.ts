import { v } from "convex/values";
import { query, QueryCtx } from "../_generated/server";
import { paginationOptsValidator } from "convex/server";
import { ConvexError } from "convex/values";
import { contactStatus } from "../schema";
import { Doc } from "../_generated/dataModel";

const MAX_FETCH_LIMIT = 1000;

export const list = query({
  args: {
    sessionId: v.id("sessions"),
    paginationOpts: paginationOptsValidator,
    search: v.optional(v.string()),
    status: v.optional(contactStatus),
    accountId: v.optional(v.id("accounts")),
    ownerId: v.optional(v.id("users")),
    tagId: v.optional(v.id("tags")),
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

    const hasFilters = args.search || args.status || args.accountId || args.ownerId || args.tagId;
    const needsRbacFiltering = user.role === "REP" || (user.role === "MANAGER" && user.teamId);

    if (!hasFilters && !needsRbacFiltering) {
      const result = await ctx.db
        .query("contacts")
        .withIndex("by_organization_deleted", (q) =>
          q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
        )
        .order("desc")
        .paginate(args.paginationOpts);

      const enrichedPage = await enrichContacts(ctx, result.page);

      return {
        ...result,
        page: enrichedPage,
      };
    }

    let teamMemberIds: Set<string> | null = null;
    if (user.role === "MANAGER" && user.teamId) {
      const teamMembers = await ctx.db
        .query("users")
        .withIndex("by_organization_team", (q) =>
          q.eq("organizationId", user.organizationId).eq("teamId", user.teamId)
        )
        .collect();
      teamMemberIds = new Set(teamMembers.map((m) => m._id));
    }

    let tagContactIds: Set<string> | null = null;
    if (args.tagId) {
      const contactTags = await ctx.db
        .query("contactTags")
        .withIndex("by_tag", (q) => q.eq("tagId", args.tagId!))
        .collect();
      tagContactIds = new Set(contactTags.map((ct) => ct.contactId));
    }

    const searchLower = args.search?.toLowerCase();

    let baseQuery = ctx.db
      .query("contacts")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .order("desc");

    if (args.ownerId) {
      baseQuery = ctx.db
        .query("contacts")
        .withIndex("by_organization_owner", (q) =>
          q.eq("organizationId", user.organizationId).eq("ownerId", args.ownerId!)
        )
        .order("desc");
    } else if (args.accountId) {
      baseQuery = ctx.db
        .query("contacts")
        .withIndex("by_organization_account", (q) =>
          q.eq("organizationId", user.organizationId).eq("accountId", args.accountId!)
        )
        .order("desc");
    }

    const allContacts = await baseQuery.take(MAX_FETCH_LIMIT);

    let filteredContacts = allContacts.filter((c) => !c.deletedAt);

    if (user.role === "REP") {
      filteredContacts = filteredContacts.filter((c) => c.ownerId === user._id);
    } else if (teamMemberIds) {
      filteredContacts = filteredContacts.filter((c) => teamMemberIds!.has(c.ownerId));
    }

    if (searchLower) {
      filteredContacts = filteredContacts.filter(
        (c) =>
          c.name.toLowerCase().includes(searchLower) ||
          c.email?.toLowerCase().includes(searchLower) ||
          c.phone?.toLowerCase().includes(searchLower)
      );
    }

    if (args.status) {
      filteredContacts = filteredContacts.filter((c) => c.status === args.status);
    }

    if (tagContactIds) {
      filteredContacts = filteredContacts.filter((c) => tagContactIds!.has(c._id));
    }

    const numItems = args.paginationOpts.numItems;
    const cursorIndex = args.paginationOpts.cursor 
      ? parseInt(args.paginationOpts.cursor, 10) 
      : 0;
    
    const pageContacts = filteredContacts.slice(cursorIndex, cursorIndex + numItems);
    const isDone = cursorIndex + numItems >= filteredContacts.length;
    const nextCursor = isDone ? null : String(cursorIndex + numItems);

    const enrichedPage = await enrichContacts(ctx, pageContacts);

    return {
      page: enrichedPage,
      isDone,
      continueCursor: nextCursor,
    };
  },
});

export const listLegacy = query({
  args: {
    sessionId: v.id("sessions"),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    status: v.optional(contactStatus),
    accountId: v.optional(v.id("accounts")),
    ownerId: v.optional(v.id("users")),
    tagId: v.optional(v.id("tags")),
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
    const limit = Math.min(args.limit || 20, 100);

    let teamMemberIds: Set<string> | null = null;
    if (user.role === "MANAGER" && user.teamId) {
      const teamMembers = await ctx.db
        .query("users")
        .withIndex("by_organization_team", (q) =>
          q.eq("organizationId", user.organizationId).eq("teamId", user.teamId)
        )
        .collect();
      teamMemberIds = new Set(teamMembers.map((m) => m._id));
    }

    let tagContactIds: Set<string> | null = null;
    if (args.tagId) {
      const contactTags = await ctx.db
        .query("contactTags")
        .withIndex("by_tag", (q) => q.eq("tagId", args.tagId!))
        .collect();
      tagContactIds = new Set(contactTags.map((ct) => ct.contactId));
    }

    const searchLower = args.search?.toLowerCase();

    let baseQuery = ctx.db
      .query("contacts")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      );

    if (args.ownerId) {
      baseQuery = ctx.db
        .query("contacts")
        .withIndex("by_organization_owner", (q) =>
          q.eq("organizationId", user.organizationId).eq("ownerId", args.ownerId!)
        );
    } else if (args.accountId) {
      baseQuery = ctx.db
        .query("contacts")
        .withIndex("by_organization_account", (q) =>
          q.eq("organizationId", user.organizationId).eq("accountId", args.accountId!)
        );
    }

    const allContacts = await baseQuery.take(MAX_FETCH_LIMIT);

    let filteredContacts = allContacts.filter((c) => !c.deletedAt);

    if (user.role === "REP") {
      filteredContacts = filteredContacts.filter((c) => c.ownerId === user._id);
    } else if (teamMemberIds) {
      filteredContacts = filteredContacts.filter((c) => teamMemberIds!.has(c.ownerId));
    }

    if (searchLower) {
      filteredContacts = filteredContacts.filter(
        (c) =>
          c.name.toLowerCase().includes(searchLower) ||
          c.email?.toLowerCase().includes(searchLower) ||
          c.phone?.toLowerCase().includes(searchLower)
      );
    }

    if (args.status) {
      filteredContacts = filteredContacts.filter((c) => c.status === args.status);
    }

    if (tagContactIds) {
      filteredContacts = filteredContacts.filter((c) => tagContactIds!.has(c._id));
    }

    filteredContacts.sort((a, b) => b.createdAt - a.createdAt);

    const total = filteredContacts.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const paginatedContacts = filteredContacts.slice(start, start + limit);

    const enrichedContacts = await enrichContacts(ctx, paginatedContacts);

    return {
      data: enrichedContacts,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  },
});

async function enrichContacts(
  ctx: QueryCtx,
  contacts: Doc<"contacts">[]
) {
  return Promise.all(
    contacts.map(async (contact) => {
      const owner = await ctx.db.get(contact.ownerId);
      const account = contact.accountId ? await ctx.db.get(contact.accountId) : null;

      const contactTags = await ctx.db
        .query("contactTags")
        .withIndex("by_contact", (q) => q.eq("contactId", contact._id))
        .collect();

      const tags = await Promise.all(
        contactTags.map(async (ct) => {
          const tag = await ctx.db.get(ct.tagId);
          return tag ? { _id: tag._id, name: tag.name, color: tag.color } : null;
        })
      );

      return {
        ...contact,
        id: contact._id,
        owner: owner ? { _id: owner._id, name: owner.name, avatarUrl: owner.avatarUrl } : null,
        account: account ? { _id: account._id, name: account.name } : null,
        tags: tags.filter(Boolean),
      };
    })
  );
}

export const getById = query({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("contacts"),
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

    const contact = await ctx.db.get(args.id);
    if (!contact || contact.deletedAt) {
      throw new ConvexError("Contact not found");
    }

    if (contact.organizationId !== user.organizationId) {
      throw new ConvexError("Contact not found");
    }

    if (user.role === "REP" && contact.ownerId !== user._id) {
      throw new ConvexError("You don't have permission to view this contact");
    }

    const owner = await ctx.db.get(contact.ownerId);
    const account = contact.accountId ? await ctx.db.get(contact.accountId) : null;
    const leadSource = contact.leadSourceId ? await ctx.db.get(contact.leadSourceId) : null;

    const contactTags = await ctx.db
      .query("contactTags")
      .withIndex("by_contact", (q) => q.eq("contactId", contact._id))
      .collect();

    const tags = await Promise.all(
      contactTags.map(async (ct) => {
        const tag = await ctx.db.get(ct.tagId);
        return tag ? { _id: tag._id, name: tag.name, color: tag.color } : null;
      })
    );

    const deals = await ctx.db
      .query("deals")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .filter((q) => q.eq(q.field("contactId"), contact._id))
      .take(10);

    const enrichedDeals = await Promise.all(
      deals.map(async (deal) => {
        const stage = await ctx.db.get(deal.stageId);
        return {
          _id: deal._id,
          name: deal.name,
          value: deal.value,
          status: deal.status,
          stage: stage ? { _id: stage._id, name: stage.name } : null,
        };
      })
    );

    const activities = await ctx.db
      .query("activities")
      .withIndex("by_organization_contact", (q) =>
        q.eq("organizationId", user.organizationId).eq("contactId", contact._id)
      )
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .order("desc")
      .take(10);

    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .filter((q) =>
        q.and(
          q.eq(q.field("contactId"), contact._id),
          q.neq(q.field("status"), "COMPLETED")
        )
      )
      .take(5);

    return {
      ...contact,
      id: contact._id,
      owner: owner ? { _id: owner._id, name: owner.name, email: owner.email, avatarUrl: owner.avatarUrl } : null,
      account: account ? { _id: account._id, name: account.name } : null,
      leadSource: leadSource ? { _id: leadSource._id, name: leadSource.name } : null,
      tags: tags.filter(Boolean),
      deals: enrichedDeals,
      activities,
      tasks,
    };
  },
});
