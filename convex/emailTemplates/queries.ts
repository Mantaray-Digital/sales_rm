import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";

export const list = query({
  args: {
    sessionId: v.id("sessions"),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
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

    const page = args.page || 1;
    const limit = args.limit || 20;

    let templates = await ctx.db
      .query("emailTemplates")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    if (args.search) {
      const searchLower = args.search.toLowerCase();
      templates = templates.filter(
        (t) =>
          t.name.toLowerCase().includes(searchLower) ||
          t.subject.toLowerCase().includes(searchLower)
      );
    }

    if (args.category) {
      templates = templates.filter((t) => t.category === args.category);
    }

    templates.sort((a, b) => b.createdAt - a.createdAt);

    const total = templates.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const paginatedTemplates = templates.slice(start, start + limit);

    return {
      data: paginatedTemplates,
      meta: { total, page, limit, totalPages },
    };
  },
});

export const getById = query({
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

    const template = await ctx.db.get(args.id);
    if (!template || template.organizationId !== user.organizationId) {
      throw new ConvexError("Template not found");
    }

    return template;
  },
});

export const preview = query({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("emailTemplates"),
    variables: v.optional(v.any()),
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

    const template = await ctx.db.get(args.id);
    if (!template || template.organizationId !== user.organizationId) {
      throw new ConvexError("Template not found");
    }

    const variables = args.variables || {};
    
    let subject = template.subject;
    let body = template.body;

    for (const [key, value] of Object.entries(variables)) {
      const placeholder = `{{${key}}}`;
      const stringValue = String(value);
      subject = subject.replace(new RegExp(placeholder, "g"), stringValue);
      body = body.replace(new RegExp(placeholder, "g"), stringValue);
    }

    return {
      subject,
      body,
      originalSubject: template.subject,
      originalBody: template.body,
    };
  },
});

export const categories = query({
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

    const templates = await ctx.db
      .query("emailTemplates")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    const categorySet = new Set<string>();
    for (const template of templates) {
      if (template.category) {
        categorySet.add(template.category);
      }
    }

    return Array.from(categorySet).sort();
  },
});
