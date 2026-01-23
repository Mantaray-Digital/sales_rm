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

const csvContactRow = v.object({
  name: v.string(),
  email: v.optional(v.string()),
  phone: v.optional(v.string()),
  title: v.optional(v.string()),
  status: v.optional(v.string()),
  notes: v.optional(v.string()),
  linkedinUrl: v.optional(v.string()),
  twitterUrl: v.optional(v.string()),
});

export const importFromCSV = mutation({
  args: {
    sessionId: v.id("sessions"),
    rows: v.array(csvContactRow),
    skipDuplicateEmails: v.optional(v.boolean()),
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

    if (user.role === "REP") {
      throw new ConvexError("You don't have permission to import contacts");
    }

    await checkOrgNotLocked(ctx, user.organizationId);

    const now = Date.now();
    const result = {
      total: args.rows.length,
      success: 0,
      failed: 0,
      errors: [] as Array<{ row: number; error: string; data: Record<string, unknown> }>,
    };

    const existingContacts = await ctx.db
      .query("contacts")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    const existingEmails = new Set(
      existingContacts
        .filter((c) => c.email)
        .map((c) => c.email!.toLowerCase())
    );

    for (let i = 0; i < args.rows.length; i++) {
      const row = args.rows[i];

      try {
        if (!row.name || row.name.trim() === "") {
          throw new Error("Name is required");
        }

        if (row.email && row.email.trim() !== "") {
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(row.email)) {
            throw new Error("Invalid email format");
          }

          const normalizedEmail = row.email.trim().toLowerCase();
          if (existingEmails.has(normalizedEmail)) {
            if (args.skipDuplicateEmails) {
              result.failed++;
              result.errors.push({
                row: i + 2,
                error: "Duplicate email - skipped",
                data: row as unknown as Record<string, unknown>,
              });
              continue;
            } else {
              throw new Error("Email already exists");
            }
          }

          existingEmails.add(normalizedEmail);
        }

        let status: "LEAD" | "PROSPECT" | "CLIENT" | "INACTIVE" = "LEAD";
        if (row.status) {
          const normalized = row.status.trim().toUpperCase();
          if (normalized === "PROSPECT") status = "PROSPECT";
          else if (normalized === "CLIENT") status = "CLIENT";
          else if (normalized === "INACTIVE") status = "INACTIVE";
        }

        await checkResourceLimit(ctx, user.organizationId, "contacts");

        await ctx.db.insert("contacts", {
          name: row.name.trim(),
          email: row.email?.trim().toLowerCase() || undefined,
          phone: row.phone?.trim() || undefined,
          title: row.title?.trim() || undefined,
          status,
          notes: row.notes?.trim() || undefined,
          linkedinUrl: row.linkedinUrl?.trim() || undefined,
          twitterUrl: row.twitterUrl?.trim() || undefined,
          isPrimary: false,
          organizationId: user.organizationId,
          ownerId: user._id,
          createdBy: user._id,
          updatedBy: user._id,
          createdAt: now,
          updatedAt: now,
        });

        result.success++;
      } catch (error: unknown) {
        result.failed++;
        result.errors.push({
          row: i + 2,
          error: error instanceof Error ? error.message : "Unknown error",
          data: row as unknown as Record<string, unknown>,
        });
      }
    }

    await ctx.db.insert("imports", {
      organizationId: user.organizationId,
      userId: user._id,
      entityType: "contacts",
      filename: "csv-import",
      fileUrl: "",
      status: result.failed === result.total ? "FAILED" : "COMPLETED",
      totalRows: result.total,
      successRows: result.success,
      errorRows: result.failed,
      errorLog: result.errors.length > 0 ? result.errors : undefined,
      completedAt: Date.now(),
      createdAt: now,
    });

    return result;
  },
});
