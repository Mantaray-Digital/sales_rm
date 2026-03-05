import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";
import { leadStatus, temperature, priority } from "../schema";

export const list = query({
  args: {
    sessionId: v.id("sessions"),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    search: v.optional(v.string()),
    stageId: v.optional(v.id("leadStages")),
    ownerId: v.optional(v.id("users")),
    status: v.optional(leadStatus),
    temperature: v.optional(temperature),
    priority: v.optional(priority),
    minScore: v.optional(v.number()),
    maxScore: v.optional(v.number()),
    tagId: v.optional(v.id("tags")),
    leadSourceId: v.optional(v.id("leadSources")),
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

    let leads = await ctx.db
      .query("leads")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    // RBAC filtering
    if (user.role === "REP") {
      leads = leads.filter((l) => l.ownerId === user._id);
    } else if (user.role === "MANAGER" && user.teamId) {
      const teamMembers = await ctx.db
        .query("users")
        .withIndex("by_organization_team", (q) =>
          q.eq("organizationId", user.organizationId).eq("teamId", user.teamId)
        )
        .collect();
      const teamMemberIds = teamMembers.map((m) => m._id);
      leads = leads.filter((l) => l.ownerId && teamMemberIds.includes(l.ownerId));
    }

    // Apply filters
    if (args.search) {
      const searchLower = args.search.toLowerCase();
      leads = leads.filter(
        (l) =>
          l.firstName?.toLowerCase().includes(searchLower) ||
          l.lastName?.toLowerCase().includes(searchLower) ||
          l.email?.toLowerCase().includes(searchLower) ||
          l.company?.toLowerCase().includes(searchLower)
      );
    }

    if (args.stageId) {
      leads = leads.filter((l) => l.stageId === args.stageId);
    }

    if (args.ownerId) {
      leads = leads.filter((l) => l.ownerId === args.ownerId);
    }

    if (args.status) {
      leads = leads.filter((l) => l.status === args.status);
    }

    if (args.temperature) {
      leads = leads.filter((l) => l.temperature === args.temperature);
    }

    if (args.priority) {
      leads = leads.filter((l) => l.priority === args.priority);
    }

    if (args.minScore !== undefined) {
      leads = leads.filter((l) => l.score >= args.minScore!);
    }

    if (args.maxScore !== undefined) {
      leads = leads.filter((l) => l.score <= args.maxScore!);
    }

    if (args.leadSourceId) {
      leads = leads.filter((l) => l.leadSourceId === args.leadSourceId);
    }

    // Filter by tag
    if (args.tagId) {
      const leadTags = await ctx.db
        .query("leadTags")
        .withIndex("by_tag", (q) => q.eq("tagId", args.tagId!))
        .collect();
      const leadIdsWithTag = new Set(leadTags.map((lt) => lt.leadId));
      leads = leads.filter((l) => leadIdsWithTag.has(l._id));
    }

    // Sort by newest first
    leads.sort((a, b) => b.createdAt - a.createdAt);

    const total = leads.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const paginatedLeads = leads.slice(start, start + limit);

    // Enrich leads with related data
    const enrichedLeads = await Promise.all(
      paginatedLeads.map(async (lead) => {
        const owner = lead.ownerId ? await ctx.db.get(lead.ownerId) : null;
        const stage = await ctx.db.get(lead.stageId);
        const leadSource = lead.leadSourceId ? await ctx.db.get(lead.leadSourceId) : null;

        // Get tags
        const leadTags = await ctx.db
          .query("leadTags")
          .withIndex("by_lead", (q) => q.eq("leadId", lead._id))
          .collect();

        const tags = await Promise.all(
          leadTags.map(async (lt) => {
            const tag = await ctx.db.get(lt.tagId);
            return tag ? { _id: tag._id, name: tag.name, color: tag.color } : null;
          })
        );

        // Count activities and tasks
        const activities = await ctx.db
          .query("activities")
          .withIndex("by_organization_lead", (q) =>
            q.eq("organizationId", user.organizationId).eq("leadId", lead._id)
          )
          .collect();

        const tasks = await ctx.db
          .query("tasks")
          .withIndex("by_organization_lead", (q) =>
            q.eq("organizationId", user.organizationId).eq("leadId", lead._id)
          )
          .filter((q) => q.eq(q.field("deletedAt"), undefined))
          .collect();

        return {
          ...lead,
          owner: owner ? { _id: owner._id, name: owner.name, avatarUrl: owner.avatarUrl } : null,
          stage: stage ? { _id: stage._id, name: stage.name, color: stage.color, order: stage.order, isConvertible: stage.isConvertible } : null,
          leadSource: leadSource ? { _id: leadSource._id, name: leadSource.name } : null,
          tags: tags.filter(Boolean),
          _count: { activities: activities.length, tasks: tasks.length },
        };
      })
    );

    return {
      data: enrichedLeads,
      meta: { total, page, limit, totalPages },
    };
  },
});

export const getById = query({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("leads"),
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

    const lead = await ctx.db.get(args.id);
    if (!lead || lead.deletedAt || lead.organizationId !== user.organizationId) {
      throw new ConvexError("Lead not found");
    }

    if (user.role === "REP" && lead.ownerId !== user._id) {
      throw new ConvexError("Permission denied");
    }

    const owner = lead.ownerId ? await ctx.db.get(lead.ownerId) : null;
    const stage = await ctx.db.get(lead.stageId);
    const leadSource = lead.leadSourceId ? await ctx.db.get(lead.leadSourceId) : null;
    const form = lead.formId ? await ctx.db.get(lead.formId) : null;

    // Get tags
    const leadTags = await ctx.db
      .query("leadTags")
      .withIndex("by_lead", (q) => q.eq("leadId", lead._id))
      .collect();

    const tags = await Promise.all(
      leadTags.map(async (lt) => {
        const tag = await ctx.db.get(lt.tagId);
        return tag;
      })
    );

    // Get activities
    const activities = await ctx.db
      .query("activities")
      .withIndex("by_organization_lead", (q) =>
        q.eq("organizationId", user.organizationId).eq("leadId", lead._id)
      )
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .order("desc")
      .take(20);

    const enrichedActivities = await Promise.all(
      activities.map(async (activity) => {
        const activityUser = await ctx.db.get(activity.userId);
        return {
          ...activity,
          user: activityUser ? { _id: activityUser._id, name: activityUser.name, avatarUrl: activityUser.avatarUrl } : null,
        };
      })
    );

    // Get tasks
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_organization_lead", (q) =>
        q.eq("organizationId", user.organizationId).eq("leadId", lead._id)
      )
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .take(20);

    const enrichedTasks = await Promise.all(
      tasks.map(async (task) => {
        const assignee = await ctx.db.get(task.assigneeId);
        return {
          ...task,
          assignee: assignee ? { _id: assignee._id, name: assignee.name, avatarUrl: assignee.avatarUrl } : null,
        };
      })
    );

    // Sort tasks by due date
    enrichedTasks.sort((a, b) => (a.dueDate || 0) - (b.dueDate || 0));

    return {
      ...lead,
      owner: owner ? { _id: owner._id, name: owner.name, email: owner.email, avatarUrl: owner.avatarUrl } : null,
      stage,
      leadSource: leadSource ? { _id: leadSource._id, name: leadSource.name } : null,
      form: form ? { _id: form._id, name: form.name } : null,
      tags: tags.filter(Boolean),
      activities: enrichedActivities,
      tasks: enrichedTasks,
    };
  },
});

export const pipeline = query({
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

    // Get all stages
    const stages = await ctx.db
      .query("leadStages")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    stages.sort((a, b) => a.order - b.order);

    // Get all leads (excluding converted)
    let leads = await ctx.db
      .query("leads")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .filter((q) => q.neq(q.field("status"), "CONVERTED"))
      .collect();

    // RBAC filtering
    if (user.role === "REP") {
      leads = leads.filter((l) => l.ownerId === user._id);
    } else if (user.role === "MANAGER" && user.teamId) {
      const teamMembers = await ctx.db
        .query("users")
        .withIndex("by_organization_team", (q) =>
          q.eq("organizationId", user.organizationId).eq("teamId", user.teamId)
        )
        .collect();
      const teamMemberIds = teamMembers.map((m) => m._id);
      leads = leads.filter((l) => l.ownerId && teamMemberIds.includes(l.ownerId));
    }

    // Build pipeline data
    const pipelineData = await Promise.all(
      stages.map(async (stage) => {
        const stageLeads = leads.filter((l) => l.stageId === stage._id);

        const enrichedLeads = await Promise.all(
          stageLeads.map(async (lead) => {
            const owner = lead.ownerId ? await ctx.db.get(lead.ownerId) : null;

            // Get tags
            const leadTags = await ctx.db
              .query("leadTags")
              .withIndex("by_lead", (q) => q.eq("leadId", lead._id))
              .collect();

            const tags = await Promise.all(
              leadTags.map(async (lt) => {
                const tag = await ctx.db.get(lt.tagId);
                return tag ? { _id: tag._id, name: tag.name, color: tag.color } : null;
              })
            );

            return {
              _id: lead._id,
              firstName: lead.firstName,
              lastName: lead.lastName,
              email: lead.email,
              company: lead.company,
              score: lead.score,
              temperature: lead.temperature,
              priority: lead.priority,
              createdAt: lead.createdAt,
              owner: owner ? { _id: owner._id, name: owner.name, avatarUrl: owner.avatarUrl } : null,
              tags: tags.filter(Boolean),
            };
          })
        );

        // Sort by newest first
        enrichedLeads.sort((a, b) => b.createdAt - a.createdAt);

        return {
          _id: stage._id,
          name: stage.name,
          color: stage.color,
          order: stage.order,
          isConvertible: stage.isConvertible,
          leads: enrichedLeads,
          count: stageLeads.length,
        };
      })
    );

    return { data: pipelineData };
  },
});

export const stats = query({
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

    let leads = await ctx.db
      .query("leads")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    // RBAC filtering
    if (user.role === "REP") {
      leads = leads.filter((l) => l.ownerId === user._id);
    } else if (user.role === "MANAGER" && user.teamId) {
      const teamMembers = await ctx.db
        .query("users")
        .withIndex("by_organization_team", (q) =>
          q.eq("organizationId", user.organizationId).eq("teamId", user.teamId)
        )
        .collect();
      const teamMemberIds = teamMembers.map((m) => m._id);
      leads = leads.filter((l) => l.ownerId && teamMemberIds.includes(l.ownerId));
    }

    const totalLeads = leads.length;

    // Group by status
    const byStatus = leads.reduce((acc, lead) => {
      acc[lead.status] = (acc[lead.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Group by stage
    const byStageMap = leads.reduce((acc, lead) => {
      const stageId = lead.stageId.toString();
      acc[stageId] = (acc[stageId] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const byStage = Object.entries(byStageMap).map(([stageId, count]) => ({
      stageId,
      count,
    }));

    // Group by temperature
    const byTemperature = leads.reduce((acc, lead) => {
      acc[lead.temperature] = (acc[lead.temperature] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Calculate average score
    const avgScore = totalLeads > 0 
      ? leads.reduce((sum, lead) => sum + lead.score, 0) / totalLeads 
      : 0;

    return {
      totalLeads,
      byStatus,
      byStage,
      byTemperature,
      avgScore: Math.round(avgScore * 100) / 100,
    };
  },
});
