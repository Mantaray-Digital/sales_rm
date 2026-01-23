import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";
import { formFieldType } from "../schema";

function generateSlug(name: string): string {
  const baseSlug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  return `${baseSlug}-${randomSuffix}`;
}

export const create = mutation({
  args: {
    sessionId: v.id("sessions"),
    name: v.string(),
    description: v.optional(v.string()),
    stageId: v.optional(v.id("leadStages")),
    listId: v.optional(v.id("leadLists")),
    isActive: v.optional(v.boolean()),
    isPublic: v.optional(v.boolean()),
    submitButtonText: v.optional(v.string()),
    successMessage: v.optional(v.string()),
    successRedirectUrl: v.optional(v.string()),
    defaultOwnerId: v.optional(v.id("users")),
    defaultTeamId: v.optional(v.id("teams")),
    primaryColor: v.optional(v.string()),
    backgroundColor: v.optional(v.string()),
    logoUrl: v.optional(v.string()),
    landingPageEnabled: v.optional(v.boolean()),
    landingPageTitle: v.optional(v.string()),
    landingPageSubtitle: v.optional(v.string()),
    landingPageContent: v.optional(v.string()),
    embedEnabled: v.optional(v.boolean()),
    embedAllowedDomains: v.optional(v.array(v.string())),
    trackingEnabled: v.optional(v.boolean()),
    facebookPixelId: v.optional(v.string()),
    googleAnalyticsId: v.optional(v.string()),
    googleTagManagerId: v.optional(v.string()),
    customTrackingCode: v.optional(v.string()),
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

    if (args.stageId) {
      const stage = await ctx.db.get(args.stageId);
      if (!stage || stage.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid lead stage");
      }
    }

    if (args.listId) {
      const list = await ctx.db.get(args.listId);
      if (!list || list.deletedAt || list.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid lead list");
      }
    }

    const { sessionId, ...formData } = args;
    const now = Date.now();
    const slug = generateSlug(formData.name);

    const formId = await ctx.db.insert("forms", {
      ...formData,
      slug,
      isActive: formData.isActive ?? true,
      isPublic: formData.isPublic ?? true,
      submitButtonText: formData.submitButtonText ?? "Submit",
      primaryColor: formData.primaryColor ?? "#f97316",
      backgroundColor: formData.backgroundColor ?? "#ffffff",
      landingPageEnabled: formData.landingPageEnabled ?? false,
      embedEnabled: formData.embedEnabled ?? true,
      embedAllowedDomains: formData.embedAllowedDomains ?? [],
      trackingEnabled: formData.trackingEnabled ?? false,
      viewCount: 0,
      submissionCount: 0,
      organizationId: user.organizationId,
      createdAt: now,
      updatedAt: now,
    });

    return formId;
  },
});

export const update = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("forms"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    stageId: v.optional(v.id("leadStages")),
    listId: v.optional(v.id("leadLists")),
    isActive: v.optional(v.boolean()),
    isPublic: v.optional(v.boolean()),
    submitButtonText: v.optional(v.string()),
    successMessage: v.optional(v.string()),
    successRedirectUrl: v.optional(v.string()),
    defaultOwnerId: v.optional(v.id("users")),
    defaultTeamId: v.optional(v.id("teams")),
    primaryColor: v.optional(v.string()),
    backgroundColor: v.optional(v.string()),
    logoUrl: v.optional(v.string()),
    landingPageEnabled: v.optional(v.boolean()),
    landingPageTitle: v.optional(v.string()),
    landingPageSubtitle: v.optional(v.string()),
    landingPageContent: v.optional(v.string()),
    embedEnabled: v.optional(v.boolean()),
    embedAllowedDomains: v.optional(v.array(v.string())),
    trackingEnabled: v.optional(v.boolean()),
    facebookPixelId: v.optional(v.string()),
    googleAnalyticsId: v.optional(v.string()),
    googleTagManagerId: v.optional(v.string()),
    customTrackingCode: v.optional(v.string()),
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

    const form = await ctx.db.get(args.id);
    if (!form || form.organizationId !== user.organizationId) {
      throw new ConvexError("Form not found");
    }

    const { sessionId, id, stageId, listId, ...updateData } = args;

    if (stageId) {
      const stage = await ctx.db.get(stageId);
      if (!stage || stage.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid lead stage");
      }
    }

    if (listId) {
      const list = await ctx.db.get(listId);
      if (!list || list.deletedAt || list.organizationId !== user.organizationId) {
        throw new ConvexError("Invalid lead list");
      }
    }

    await ctx.db.patch(id, {
      ...updateData,
      ...(stageId !== undefined && { stageId }),
      ...(listId !== undefined && { listId }),
      updatedAt: Date.now(),
    });

    return id;
  },
});

export const remove = mutation({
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

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Permission denied");
    }

    const form = await ctx.db.get(args.id);
    if (!form || form.organizationId !== user.organizationId) {
      throw new ConvexError("Form not found");
    }

    const fields = await ctx.db
      .query("formFields")
      .withIndex("by_form", (q) => q.eq("formId", args.id))
      .collect();

    for (const field of fields) {
      await ctx.db.delete(field._id);
    }

    await ctx.db.delete(args.id);

    return { success: true };
  },
});

export const duplicate = mutation({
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

    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Permission denied");
    }

    const original = await ctx.db.get(args.id);
    if (!original || original.organizationId !== user.organizationId) {
      throw new ConvexError("Form not found");
    }

    const now = Date.now();
    const newSlug = generateSlug(`${original.name} Copy`);

    const newFormId = await ctx.db.insert("forms", {
      name: `${original.name} (Copy)`,
      description: original.description,
      slug: newSlug,
      stageId: original.stageId,
      isActive: false,
      isPublic: original.isPublic,
      submitButtonText: original.submitButtonText,
      successMessage: original.successMessage,
      successRedirectUrl: original.successRedirectUrl,
      defaultOwnerId: original.defaultOwnerId,
      defaultTeamId: original.defaultTeamId,
      primaryColor: original.primaryColor,
      backgroundColor: original.backgroundColor,
      logoUrl: original.logoUrl,
      landingPageEnabled: original.landingPageEnabled,
      landingPageTitle: original.landingPageTitle,
      landingPageSubtitle: original.landingPageSubtitle,
      landingPageContent: original.landingPageContent,
      embedEnabled: original.embedEnabled,
      embedAllowedDomains: original.embedAllowedDomains,
      trackingEnabled: original.trackingEnabled,
      facebookPixelId: original.facebookPixelId,
      googleAnalyticsId: original.googleAnalyticsId,
      googleTagManagerId: original.googleTagManagerId,
      customTrackingCode: original.customTrackingCode,
      viewCount: 0,
      submissionCount: 0,
      organizationId: user.organizationId,
      createdAt: now,
      updatedAt: now,
    });

    const fields = await ctx.db
      .query("formFields")
      .withIndex("by_form", (q) => q.eq("formId", args.id))
      .collect();

    for (const field of fields) {
      await ctx.db.insert("formFields", {
        formId: newFormId,
        key: field.key,
        label: field.label,
        type: field.type,
        placeholder: field.placeholder,
        helpText: field.helpText,
        defaultValue: field.defaultValue,
        options: field.options,
        isRequired: field.isRequired,
        minLength: field.minLength,
        maxLength: field.maxLength,
        minValue: field.minValue,
        maxValue: field.maxValue,
        pattern: field.pattern,
        order: field.order,
        width: field.width,
        isHidden: field.isHidden,
        conditions: field.conditions,
        createdAt: now,
        updatedAt: now,
      });
    }

    return newFormId;
  },
});

export const createField = mutation({
  args: {
    sessionId: v.id("sessions"),
    formId: v.id("forms"),
    key: v.string(),
    label: v.string(),
    type: formFieldType,
    placeholder: v.optional(v.string()),
    helpText: v.optional(v.string()),
    defaultValue: v.optional(v.string()),
    options: v.optional(v.any()),
    isRequired: v.optional(v.boolean()),
    minLength: v.optional(v.number()),
    maxLength: v.optional(v.number()),
    minValue: v.optional(v.number()),
    maxValue: v.optional(v.number()),
    pattern: v.optional(v.string()),
    order: v.optional(v.number()),
    width: v.optional(v.number()),
    isHidden: v.optional(v.boolean()),
    conditions: v.optional(v.any()),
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

    const form = await ctx.db.get(args.formId);
    if (!form || form.organizationId !== user.organizationId) {
      throw new ConvexError("Form not found");
    }

    const { sessionId, ...fieldData } = args;
    const now = Date.now();

    let nextOrder = fieldData.order;
    if (nextOrder === undefined) {
      const existingFields = await ctx.db
        .query("formFields")
        .withIndex("by_form", (q) => q.eq("formId", args.formId))
        .collect();

      const maxOrder = existingFields.reduce((max, f) => Math.max(max, f.order), -1);
      nextOrder = maxOrder + 1;
    }

    const fieldId = await ctx.db.insert("formFields", {
      ...fieldData,
      order: nextOrder,
      isRequired: fieldData.isRequired ?? false,
      width: fieldData.width ?? 100,
      isHidden: fieldData.isHidden ?? false,
      createdAt: now,
      updatedAt: now,
    });

    return fieldId;
  },
});

export const updateField = mutation({
  args: {
    sessionId: v.id("sessions"),
    formId: v.id("forms"),
    fieldId: v.id("formFields"),
    key: v.optional(v.string()),
    label: v.optional(v.string()),
    type: v.optional(formFieldType),
    placeholder: v.optional(v.string()),
    helpText: v.optional(v.string()),
    defaultValue: v.optional(v.string()),
    options: v.optional(v.any()),
    isRequired: v.optional(v.boolean()),
    minLength: v.optional(v.number()),
    maxLength: v.optional(v.number()),
    minValue: v.optional(v.number()),
    maxValue: v.optional(v.number()),
    pattern: v.optional(v.string()),
    order: v.optional(v.number()),
    width: v.optional(v.number()),
    isHidden: v.optional(v.boolean()),
    conditions: v.optional(v.any()),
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

    const form = await ctx.db.get(args.formId);
    if (!form || form.organizationId !== user.organizationId) {
      throw new ConvexError("Form not found");
    }

    const field = await ctx.db.get(args.fieldId);
    if (!field || field.formId !== args.formId) {
      throw new ConvexError("Field not found");
    }

    const { sessionId, formId, fieldId, ...updateData } = args;

    await ctx.db.patch(fieldId, {
      ...updateData,
      updatedAt: Date.now(),
    });

    return fieldId;
  },
});

export const removeField = mutation({
  args: {
    sessionId: v.id("sessions"),
    formId: v.id("forms"),
    fieldId: v.id("formFields"),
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

    const form = await ctx.db.get(args.formId);
    if (!form || form.organizationId !== user.organizationId) {
      throw new ConvexError("Form not found");
    }

    const field = await ctx.db.get(args.fieldId);
    if (!field || field.formId !== args.formId) {
      throw new ConvexError("Field not found");
    }

    await ctx.db.delete(args.fieldId);

    return { success: true };
  },
});

export const reorderFields = mutation({
  args: {
    sessionId: v.id("sessions"),
    formId: v.id("forms"),
    fields: v.array(
      v.object({
        id: v.id("formFields"),
        order: v.number(),
      })
    ),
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

    const form = await ctx.db.get(args.formId);
    if (!form || form.organizationId !== user.organizationId) {
      throw new ConvexError("Form not found");
    }

    const now = Date.now();

    for (const { id, order } of args.fields) {
      const field = await ctx.db.get(id);
      if (field && field.formId === args.formId) {
        await ctx.db.patch(id, { order, updatedAt: now });
      }
    }

    return { success: true };
  },
});

export const submitPublic = mutation({
  args: {
    slug: v.string(),
    data: v.any(),
    utmSource: v.optional(v.string()),
    utmMedium: v.optional(v.string()),
    utmCampaign: v.optional(v.string()),
    utmContent: v.optional(v.string()),
    utmTerm: v.optional(v.string()),
    ipAddress: v.optional(v.string()),
    userAgent: v.optional(v.string()),
    referrer: v.optional(v.string()),
    deviceType: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const form = await ctx.db
      .query("forms")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .first();

    if (!form || !form.isActive || !form.isPublic) {
      throw new ConvexError("Form not found");
    }

    const fields = await ctx.db
      .query("formFields")
      .withIndex("by_form", (q) => q.eq("formId", form._id))
      .collect();

    const requiredFields = fields.filter((f) => f.isRequired && !f.isHidden);
    for (const field of requiredFields) {
      if (!args.data[field.key]) {
        throw new ConvexError(`${field.label} is required`);
      }
    }

    const now = Date.now();

    const submissionId = await ctx.db.insert("formSubmissions", {
      formId: form._id,
      data: args.data,
      utmSource: args.utmSource,
      utmMedium: args.utmMedium,
      utmCampaign: args.utmCampaign,
      utmContent: args.utmContent,
      utmTerm: args.utmTerm,
      ipAddress: args.ipAddress,
      userAgent: args.userAgent,
      referrer: args.referrer,
      deviceType: args.deviceType,
      submittedAt: now,
    });

    const leadData: Record<string, unknown> = {
      organizationId: form.organizationId,
      stageId: form.stageId,
      formId: form._id,
      ownerId: form.defaultOwnerId,
      customFields: args.data,
      utmSource: args.utmSource,
      utmMedium: args.utmMedium,
      utmCampaign: args.utmCampaign,
      utmContent: args.utmContent,
      utmTerm: args.utmTerm,
      ipAddress: args.ipAddress,
      userAgent: args.userAgent,
      referrer: args.referrer,
      status: "ACTIVE" as const,
      score: 0,
      temperature: "WARM" as const,
      priority: "MEDIUM" as const,
      createdAt: now,
      updatedAt: now,
    };

    for (const field of fields) {
      const value = args.data[field.key];
      if (!value) continue;

      const keyLower = field.key.toLowerCase();
      if (keyLower === "firstname" || keyLower === "first_name") {
        leadData.firstName = value;
      } else if (keyLower === "lastname" || keyLower === "last_name") {
        leadData.lastName = value;
      } else if (keyLower === "email") {
        leadData.email = value;
      } else if (keyLower === "phone") {
        leadData.phone = value;
      } else if (keyLower === "company") {
        leadData.company = value;
      } else if (keyLower === "jobtitle" || keyLower === "job_title" || keyLower === "title") {
        leadData.jobTitle = value;
      } else if (keyLower === "website") {
        leadData.website = value;
      }
    }

    const leadId = await ctx.db.insert("leads", leadData as any);

    await ctx.db.patch(submissionId, { leadId });

    await ctx.db.patch(form._id, {
      submissionCount: form.submissionCount + 1,
      updatedAt: now,
    });

    return {
      success: true,
      message: form.successMessage ?? "Thank you for your submission!",
      redirectUrl: form.successRedirectUrl,
      leadId,
    };
  },
});

export const incrementViewCount = mutation({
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

    await ctx.db.patch(form._id, {
      viewCount: form.viewCount + 1,
      updatedAt: Date.now(),
    });

    return { success: true };
  },
});
