import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";

export const list = query({
  args: {
    sessionId: v.id("sessions"),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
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

    let forms = await ctx.db
      .query("forms")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    if (args.search) {
      const searchLower = args.search.toLowerCase();
      forms = forms.filter((f) => f.name.toLowerCase().includes(searchLower));
    }

    if (args.isActive !== undefined) {
      forms = forms.filter((f) => f.isActive === args.isActive);
    }

    forms.sort((a, b) => b.createdAt - a.createdAt);

    const total = forms.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const paginatedForms = forms.slice(start, start + limit);

    const enrichedForms = await Promise.all(
      paginatedForms.map(async (form) => {
        const stage = form.stageId ? await ctx.db.get(form.stageId) : null;
        const list = form.listId ? await ctx.db.get(form.listId) : null;
        const defaultOwner = form.defaultOwnerId ? await ctx.db.get(form.defaultOwnerId) : null;

        const fields = await ctx.db
          .query("formFields")
          .withIndex("by_form", (q) => q.eq("formId", form._id))
          .collect();

        const submissions = await ctx.db
          .query("formSubmissions")
          .withIndex("by_form", (q) => q.eq("formId", form._id))
          .collect();

        const leads = await ctx.db
          .query("leads")
          .withIndex("by_organization_deleted", (q) =>
            q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
          )
          .filter((q) => q.eq(q.field("formId"), form._id))
          .collect();

        return {
          ...form,
          stage: stage ? { _id: stage._id, name: stage.name, color: stage.color } : null,
          list: list ? { _id: list._id, name: list.name, color: list.color } : null,
          defaultOwner: defaultOwner ? { _id: defaultOwner._id, name: defaultOwner.name } : null,
          _count: {
            fields: fields.length,
            submissions: submissions.length,
            leads: leads.length,
          },
        };
      })
    );

    return {
      data: enrichedForms,
      meta: { total, page, limit, totalPages },
    };
  },
});

export const getById = query({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("forms"),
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

    const form = await ctx.db.get(args.id);
    if (!form || form.organizationId !== user.organizationId) {
      throw new ConvexError("Form not found");
    }

    const stage = form.stageId ? await ctx.db.get(form.stageId) : null;
    const list = form.listId ? await ctx.db.get(form.listId) : null;
    const defaultOwner = form.defaultOwnerId ? await ctx.db.get(form.defaultOwnerId) : null;
    const defaultTeam = form.defaultTeamId ? await ctx.db.get(form.defaultTeamId) : null;

    const fields = await ctx.db
      .query("formFields")
      .withIndex("by_form_order", (q) => q.eq("formId", form._id))
      .collect();

    fields.sort((a, b) => a.order - b.order);

    const submissions = await ctx.db
      .query("formSubmissions")
      .withIndex("by_form", (q) => q.eq("formId", form._id))
      .collect();

    const leads = await ctx.db
      .query("leads")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .filter((q) => q.eq(q.field("formId"), form._id))
      .collect();

    return {
      ...form,
      stage,
      list: list ? { _id: list._id, name: list.name, color: list.color } : null,
      defaultOwner: defaultOwner ? { _id: defaultOwner._id, name: defaultOwner.name } : null,
      defaultTeam: defaultTeam ? { _id: defaultTeam._id, name: defaultTeam.name } : null,
      fields,
      _count: {
        submissions: submissions.length,
        leads: leads.length,
      },
    };
  },
});

export const getBySlug = query({
  args: {
    slug: v.string(),
  },
  handler: async (ctx, args) => {
    const form = await ctx.db
      .query("forms")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();

    if (!form || !form.isActive || !form.isPublic) {
      throw new ConvexError("Form not found");
    }

    const organization = await ctx.db.get(form.organizationId);

    const fields = await ctx.db
      .query("formFields")
      .withIndex("by_form", (q) => q.eq("formId", form._id))
      .filter((q) => q.eq(q.field("isHidden"), false))
      .collect();

    fields.sort((a, b) => a.order - b.order);

    return {
      _id: form._id,
      name: form.name,
      description: form.description,
      submitButtonText: form.submitButtonText,
      successMessage: form.successMessage,
      successRedirectUrl: form.successRedirectUrl,
      primaryColor: form.primaryColor,
      backgroundColor: form.backgroundColor,
      logoUrl: form.logoUrl,
      landingPageEnabled: form.landingPageEnabled,
      landingPageTitle: form.landingPageTitle,
      landingPageSubtitle: form.landingPageSubtitle,
      landingPageContent: form.landingPageContent,
      trackingEnabled: form.trackingEnabled,
      facebookPixelId: form.facebookPixelId,
      googleAnalyticsId: form.googleAnalyticsId,
      googleTagManagerId: form.googleTagManagerId,
      customTrackingCode: form.customTrackingCode,
      fields,
      organization: organization ? { name: organization.name, logoUrl: organization.logoUrl } : null,
    };
  },
});

export const submissions = query({
  args: {
    sessionId: v.id("sessions"),
    formId: v.id("forms"),
    page: v.optional(v.number()),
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

    const form = await ctx.db.get(args.formId);
    if (!form || form.organizationId !== user.organizationId) {
      throw new ConvexError("Form not found");
    }

    const page = args.page || 1;
    const limit = args.limit || 20;

    let allSubmissions = await ctx.db
      .query("formSubmissions")
      .withIndex("by_form_submitted", (q) => q.eq("formId", args.formId))
      .collect();

    allSubmissions.sort((a, b) => b.submittedAt - a.submittedAt);

    const total = allSubmissions.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const paginatedSubmissions = allSubmissions.slice(start, start + limit);

    return {
      data: paginatedSubmissions,
      meta: { total, page, limit, totalPages },
    };
  },
});

export const analytics = query({
  args: {
    sessionId: v.id("sessions"),
    formId: v.id("forms"),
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

    const form = await ctx.db.get(args.formId);
    if (!form || form.organizationId !== user.organizationId) {
      throw new ConvexError("Form not found");
    }

    const submissions = await ctx.db
      .query("formSubmissions")
      .withIndex("by_form", (q) => q.eq("formId", args.formId))
      .collect();

    const leads = await ctx.db
      .query("leads")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .filter((q) => q.eq(q.field("formId"), args.formId))
      .collect();

    const bySource = submissions.reduce((acc, sub) => {
      const source = sub.utmSource || "direct";
      acc[source] = (acc[source] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      views: form.viewCount,
      submissions: submissions.length,
      leads: leads.length,
      conversionRate: form.viewCount > 0 ? (submissions.length / form.viewCount) * 100 : 0,
      bySource: Object.entries(bySource).map(([source, count]) => ({ source, count })),
    };
  },
});

export const fields = query({
  args: {
    sessionId: v.id("sessions"),
    formId: v.id("forms"),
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

    const form = await ctx.db.get(args.formId);
    if (!form || form.organizationId !== user.organizationId) {
      throw new ConvexError("Form not found");
    }

    const formFields = await ctx.db
      .query("formFields")
      .withIndex("by_form_order", (q) => q.eq("formId", args.formId))
      .collect();

    formFields.sort((a, b) => a.order - b.order);

    return { data: formFields };
  },
});
