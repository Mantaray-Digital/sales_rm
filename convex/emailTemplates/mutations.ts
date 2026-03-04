import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";

export const create = mutation({
  args: {
    sessionId: v.id("sessions"),
    name: v.string(),
    subject: v.string(),
    body: v.string(),
    category: v.optional(v.string()),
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
      throw new ConvexError("Permission denied");
    }

    const { sessionId, ...templateData } = args;
    const now = Date.now();

    const templateId = await ctx.db.insert("emailTemplates", {
      ...templateData,
      isSystem: false,
      organizationId: user.organizationId,
      createdAt: now,
      updatedAt: now,
    });

    return templateId;
  },
});

export const update = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("emailTemplates"),
    name: v.optional(v.string()),
    subject: v.optional(v.string()),
    body: v.optional(v.string()),
    category: v.optional(v.string()),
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
      throw new ConvexError("Permission denied");
    }

    const template = await ctx.db.get(args.id);
    if (!template || template.organizationId !== user.organizationId) {
      throw new ConvexError("Template not found");
    }

    if (template.isSystem) {
      throw new ConvexError("Cannot modify system templates");
    }

    const { sessionId, id, ...updateData } = args;

    await ctx.db.patch(id, {
      ...updateData,
      updatedAt: Date.now(),
    });

    return id;
  },
});

export const remove = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("emailTemplates"),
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
      throw new ConvexError("Permission denied");
    }

    const template = await ctx.db.get(args.id);
    if (!template || template.organizationId !== user.organizationId) {
      throw new ConvexError("Template not found");
    }

    if (template.isSystem) {
      throw new ConvexError("Cannot delete system templates");
    }

    const stepsUsingTemplate = await ctx.db
      .query("sequenceSteps")
      .filter((q) => q.eq(q.field("templateId"), args.id))
      .first();

    if (stepsUsingTemplate) {
      throw new ConvexError("Template is in use by email sequences");
    }

    await ctx.db.delete(args.id);

    return { success: true };
  },
});

export const duplicate = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("emailTemplates"),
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
      throw new ConvexError("Permission denied");
    }

    const original = await ctx.db.get(args.id);
    if (!original || original.organizationId !== user.organizationId) {
      throw new ConvexError("Template not found");
    }

    const now = Date.now();

    const newTemplateId = await ctx.db.insert("emailTemplates", {
      name: `${original.name} (Copy)`,
      subject: original.subject,
      body: original.body,
      category: original.category,
      isSystem: false,
      organizationId: user.organizationId,
      createdAt: now,
      updatedAt: now,
    });

    return newTemplateId;
  },
});
