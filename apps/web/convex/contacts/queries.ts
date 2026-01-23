import { v } from "convex/values";
import { query } from "../_generated/server";
import { Id } from "../_generated/dataModel";
import { ConvexError } from "convex/values";
import { contactStatus } from "../schema";

export const list = query({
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
    const limit = args.limit || 20;

    let contacts = await ctx.db
      .query("contacts")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    if (user.role === "REP") {
      contacts = contacts.filter((c) => c.ownerId === user._id);
    } else if (user.role === "MANAGER" && user.teamId) {
      const teamMembers = await ctx.db
        .query("users")
        .withIndex("by_organization_team", (q) =>
          q.eq("organizationId", user.organizationId).eq("teamId", user.teamId)
        )
        .collect();
      const teamMemberIds = teamMembers.map((m) => m._id);
      contacts = contacts.filter((c) => teamMemberIds.includes(c.ownerId));
    }

    if (args.search) {
      const searchLower = args.search.toLowerCase();
      contacts = contacts.filter(
        (c) =>
          c.name.toLowerCase().includes(searchLower) ||
          c.email?.toLowerCase().includes(searchLower) ||
          c.phone?.toLowerCase().includes(searchLower)
      );
    }

    if (args.status) {
      contacts = contacts.filter((c) => c.status === args.status);
    }

    if (args.accountId) {
      contacts = contacts.filter((c) => c.accountId === args.accountId);
    }

    if (args.ownerId) {
      contacts = contacts.filter((c) => c.ownerId === args.ownerId);
    }

    if (args.tagId) {
      const contactTags = await ctx.db
        .query("contactTags")
        .withIndex("by_tag", (q) => q.eq("tagId", args.tagId!))
        .collect();
      const contactIdsWithTag = new Set(contactTags.map((ct) => ct.contactId));
      contacts = contacts.filter((c) => contactIdsWithTag.has(c._id));
    }

    contacts.sort((a, b) => b.createdAt - a.createdAt);

    const total = contacts.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const paginatedContacts = contacts.slice(start, start + limit);

    const enrichedContacts = await Promise.all(
      paginatedContacts.map(async (contact) => {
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
          owner: owner ? { _id: owner._id, name: owner.name, avatarUrl: owner.avatarUrl } : null,
          account: account ? { _id: account._id, name: account.name } : null,
          tags: tags.filter(Boolean),
        };
      })
    );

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
      .collect();

    const enrichedDeals = await Promise.all(
      deals.slice(0, 10).map(async (deal) => {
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
