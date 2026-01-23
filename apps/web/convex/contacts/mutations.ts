import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { Id } from "../_generated/dataModel";
import { ConvexError } from "convex/values";
import { contactStatus } from "../schema";
import { checkResourceLimit, checkOrgNotLocked } from "../billing/helpers";

export const create = mutation({
  args: {
    sessionId: v.id("sessions"),
    name: v.string(),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    title: v.optional(v.string()),
    status: v.optional(contactStatus),
    accountId: v.optional(v.id("accounts")),
    leadSourceId: v.optional(v.id("leadSources")),
    notes: v.optional(v.string()),
    linkedinUrl: v.optional(v.string()),
    twitterUrl: v.optional(v.string()),
    isPrimary: v.optional(v.boolean()),
    tagIds: v.optional(v.array(v.id("tags"))),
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

    await checkOrgNotLocked(ctx, user.organizationId);
    await checkResourceLimit(ctx, user.organizationId, "contacts");

    const { sessionId, tagIds, ...contactData } = args;
    const now = Date.now();

    const contactId = await ctx.db.insert("contacts", {
      ...contactData,
      status: contactData.status || "LEAD",
      isPrimary: contactData.isPrimary ?? false,
      organizationId: user.organizationId,
      ownerId: user._id,
      createdBy: user._id,
      updatedBy: user._id,
      createdAt: now,
      updatedAt: now,
    });

    if (tagIds && tagIds.length > 0) {
      for (const tagId of tagIds) {
        await ctx.db.insert("contactTags", {
          contactId,
          tagId,
        });
      }
    }

    return contactId;
  },
});

export const update = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("contacts"),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    title: v.optional(v.string()),
    status: v.optional(contactStatus),
    accountId: v.optional(v.id("accounts")),
    leadSourceId: v.optional(v.id("leadSources")),
    notes: v.optional(v.string()),
    linkedinUrl: v.optional(v.string()),
    twitterUrl: v.optional(v.string()),
    isPrimary: v.optional(v.boolean()),
    tagIds: v.optional(v.array(v.id("tags"))),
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
      throw new ConvexError("You don't have permission to update this contact");
    }

    const { sessionId, id, tagIds, ...updateData } = args;
    const now = Date.now();

    await ctx.db.patch(id, {
      ...updateData,
      updatedBy: user._id,
      updatedAt: now,
    });

    if (tagIds !== undefined) {
      const existingTags = await ctx.db
        .query("contactTags")
        .withIndex("by_contact", (q) => q.eq("contactId", id))
        .collect();

      for (const tag of existingTags) {
        await ctx.db.delete(tag._id);
      }

      for (const tagId of tagIds) {
        await ctx.db.insert("contactTags", {
          contactId: id,
          tagId,
        });
      }
    }

    return id;
  },
});

export const remove = mutation({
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
      throw new ConvexError("You don't have permission to delete this contact");
    }

    await ctx.db.patch(args.id, {
      deletedAt: Date.now(),
      updatedBy: user._id,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});

export const bulkDelete = mutation({
  args: {
    sessionId: v.id("sessions"),
    ids: v.array(v.id("contacts")),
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

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Only admins can perform bulk delete");
    }

    const now = Date.now();
    let deleted = 0;

    for (const id of args.ids) {
      const contact = await ctx.db.get(id);
      if (contact && !contact.deletedAt && contact.organizationId === user.organizationId) {
        await ctx.db.patch(id, {
          deletedAt: now,
          updatedBy: user._id,
          updatedAt: now,
        });
        deleted++;
      }
    }

    return { deleted };
  },
});

export const bulkUpdateTags = mutation({
  args: {
    sessionId: v.id("sessions"),
    ids: v.array(v.id("contacts")),
    tagIds: v.array(v.id("tags")),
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

    let updated = 0;

    for (const contactId of args.ids) {
      const contact = await ctx.db.get(contactId);
      if (!contact || contact.deletedAt || contact.organizationId !== user.organizationId) {
        continue;
      }

      const existingTags = await ctx.db
        .query("contactTags")
        .withIndex("by_contact", (q) => q.eq("contactId", contactId))
        .collect();

      for (const tag of existingTags) {
        await ctx.db.delete(tag._id);
      }

      for (const tagId of args.tagIds) {
        await ctx.db.insert("contactTags", {
          contactId,
          tagId,
        });
      }

      updated++;
    }

    return { updated };
  },
});

export const bulkUpdateOwner = mutation({
  args: {
    sessionId: v.id("sessions"),
    ids: v.array(v.id("contacts")),
    ownerId: v.id("users"),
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

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Only admins can reassign contacts");
    }

    const newOwner = await ctx.db.get(args.ownerId);
    if (!newOwner || newOwner.deletedAt || newOwner.organizationId !== user.organizationId) {
      throw new ConvexError("Invalid owner");
    }

    const now = Date.now();
    let updated = 0;

    for (const contactId of args.ids) {
      const contact = await ctx.db.get(contactId);
      if (!contact || contact.deletedAt || contact.organizationId !== user.organizationId) {
        continue;
      }

      await ctx.db.patch(contactId, {
        ownerId: args.ownerId,
        updatedBy: user._id,
        updatedAt: now,
      });

      updated++;
    }

    return { updated };
  },
});
