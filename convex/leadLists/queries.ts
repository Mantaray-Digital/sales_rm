import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";
import { requireAuth } from "../lib/auth";

export const list = query({
  args: {},
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const lists = await ctx.db
      .query("leadLists")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    const listsWithCounts = await Promise.all(
      lists.map(async (list) => {
        const leads = await ctx.db
          .query("leads")
          .withIndex("by_list", (q) => q.eq("listId", list._id))
          .collect();
        
        const activeLeads = leads.filter((l) => !l.deletedAt);
        
        const forms = await ctx.db
          .query("forms")
          .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
          .collect();
        
        const linkedForms = forms.filter((f) => f.listId === list._id);

        return {
          ...list,
          _count: {
            leads: activeLeads.length,
            forms: linkedForms.length,
          },
        };
      })
    );

    listsWithCounts.sort((a, b) => a.order - b.order);

    return listsWithCounts;
  },
});

export const getById = query({
  args: {
    id: v.id("leadLists"),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const list = await ctx.db.get(args.id);
    if (!list || list.deletedAt || list.organizationId !== user.organizationId) {
      throw new ConvexError("List not found");
    }

    const stages = list.useCustomStages
      ? await ctx.db
          .query("leadStages")
          .withIndex("by_list_order", (q) => q.eq("listId", list._id))
          .collect()
      : await ctx.db
          .query("leadStages")
          .withIndex("by_organization_order", (q) => q.eq("organizationId", user.organizationId))
          .filter((q) => q.eq(q.field("listId"), undefined))
          .collect();

    const forms = await ctx.db
      .query("forms")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();
    
    const linkedForms = forms.filter((f) => f.listId === list._id);

    const defaultOwner = list.defaultOwnerId ? await ctx.db.get(list.defaultOwnerId) : null;
    const defaultTeam = list.defaultTeamId ? await ctx.db.get(list.defaultTeamId) : null;

    return {
      ...list,
      stages: stages.sort((a, b) => a.order - b.order),
      linkedForms: linkedForms.map((f) => ({ _id: f._id, name: f.name, slug: f.slug })),
      defaultOwner: defaultOwner ? { _id: defaultOwner._id, name: defaultOwner.name } : null,
      defaultTeam: defaultTeam ? { _id: defaultTeam._id, name: defaultTeam.name } : null,
    };
  },
});

export const getStagesForList = query({
  args: {
    listId: v.optional(v.id("leadLists")),
  },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    if (args.listId) {
      const list = await ctx.db.get(args.listId);
      if (!list || list.deletedAt || list.organizationId !== user.organizationId) {
        throw new ConvexError("List not found");
      }

      if (list.useCustomStages) {
        const stages = await ctx.db
          .query("leadStages")
          .withIndex("by_list_order", (q) => q.eq("listId", list._id))
          .collect();
        return stages.sort((a, b) => a.order - b.order);
      }
    }

    const stages = await ctx.db
      .query("leadStages")
      .withIndex("by_organization_order", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    const orgStages = stages.filter((s) => !s.listId);
    return orgStages.sort((a, b) => a.order - b.order);
  },
});

export const getAllLeadsCount = query({
  args: {},
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);

    const leads = await ctx.db
      .query("leads")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    return leads.length;
  },
});
