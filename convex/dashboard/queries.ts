import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";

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

    const [contacts, accounts, deals, tasks] = await Promise.all([
      ctx.db
        .query("contacts")
        .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
        .filter((q) => q.eq(q.field("deletedAt"), undefined))
        .collect(),
      ctx.db
        .query("accounts")
        .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
        .filter((q) => q.eq(q.field("deletedAt"), undefined))
        .collect(),
      ctx.db
        .query("deals")
        .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
        .filter((q) => q.eq(q.field("deletedAt"), undefined))
        .collect(),
      ctx.db
        .query("tasks")
        .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
        .filter((q) => q.eq(q.field("deletedAt"), undefined))
        .collect(),
    ]);

    const openDeals = deals.filter((d) => d.status === "OPEN");
    const wonDeals = deals.filter((d) => d.status === "WON");
    const lostDeals = deals.filter((d) => d.status === "LOST");

    const totalPipelineValue = openDeals.reduce((sum, d) => sum + d.value, 0);
    const weightedPipelineValue = openDeals.reduce((sum, d) => sum + d.weightedValue, 0);
    const totalWonValue = wonDeals.reduce((sum, d) => sum + d.value, 0);

    const pendingTasks = tasks.filter((t) => t.status !== "COMPLETED");
    const overdueTasks = pendingTasks.filter((t) => t.dueDate && t.dueDate < Date.now());

    return {
      contacts: contacts.length,
      accounts: accounts.length,
      deals: {
        total: deals.length,
        open: openDeals.length,
        won: wonDeals.length,
        lost: lostDeals.length,
      },
      pipeline: {
        totalValue: totalPipelineValue,
        weightedValue: weightedPipelineValue,
        wonValue: totalWonValue,
      },
      tasks: {
        total: tasks.length,
        pending: pendingTasks.length,
        overdue: overdueTasks.length,
      },
    };
  },
});

export const pipelineByStage = query({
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

    const [stages, deals] = await Promise.all([
      ctx.db
        .query("dealStages")
        .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
        .collect(),
      ctx.db
        .query("deals")
        .withIndex("by_organization_status", (q) =>
          q.eq("organizationId", user.organizationId).eq("status", "OPEN")
        )
        .collect(),
    ]);

    const activeDeals = deals.filter((d) => !d.deletedAt);

    stages.sort((a, b) => a.order - b.order);

    const pipelineData = stages.map((stage) => {
      const stageDeals = activeDeals.filter((d) => d.stageId === stage._id);
      return {
        stageId: stage._id,
        stageName: stage.name,
        stageColor: stage.color,
        count: stageDeals.length,
        totalValue: stageDeals.reduce((sum, d) => sum + d.value, 0),
        weightedValue: stageDeals.reduce((sum, d) => sum + d.weightedValue, 0),
      };
    });

    return pipelineData;
  },
});

export const recentActivity = query({
  args: {
    sessionId: v.id("sessions"),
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

    const limit = args.limit || 10;

    const activities = await ctx.db
      .query("activities")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .filter((q) => q.eq(q.field("deletedAt"), undefined))
      .order("desc")
      .take(limit);

    const data = await Promise.all(
      activities.map(async (activity) => {
        const [activityUser, contact, deal] = await Promise.all([
          ctx.db.get(activity.userId),
          activity.contactId ? ctx.db.get(activity.contactId) : null,
          activity.dealId ? ctx.db.get(activity.dealId) : null,
        ]);

        return {
          ...activity,
          user: activityUser
            ? { id: activityUser._id, name: activityUser.name, avatarUrl: activityUser.avatarUrl }
            : null,
          contact: contact ? { id: contact._id, name: contact.name } : null,
          deal: deal ? { id: deal._id, name: deal.name } : null,
        };
      })
    );

    return data;
  },
});

export const upcomingTasks = query({
  args: {
    sessionId: v.id("sessions"),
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

    const limit = args.limit || 5;

    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_organization_assignee", (q) =>
        q.eq("organizationId", user.organizationId).eq("assigneeId", user._id)
      )
      .collect();

    const upcomingTasks = tasks
      .filter((t) => !t.deletedAt && t.status !== "COMPLETED" && t.dueDate)
      .sort((a, b) => (a.dueDate || 0) - (b.dueDate || 0))
      .slice(0, limit);

    const data = await Promise.all(
      upcomingTasks.map(async (task) => {
        const [contact, deal] = await Promise.all([
          task.contactId ? ctx.db.get(task.contactId) : null,
          task.dealId ? ctx.db.get(task.dealId) : null,
        ]);

        return {
          ...task,
          contact: contact ? { id: contact._id, name: contact.name } : null,
          deal: deal ? { id: deal._id, name: deal.name } : null,
        };
      })
    );

    return data;
  },
});

export const dealsClosingSoon = query({
  args: {
    sessionId: v.id("sessions"),
    daysAhead: v.optional(v.number()),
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

    const daysAhead = args.daysAhead || 30;
    const limit = args.limit || 5;
    const now = Date.now();
    const futureDate = now + daysAhead * 24 * 60 * 60 * 1000;

    const deals = await ctx.db
      .query("deals")
      .withIndex("by_organization_status", (q) =>
        q.eq("organizationId", user.organizationId).eq("status", "OPEN")
      )
      .collect();

    const closingSoon = deals
      .filter((d) => !d.deletedAt && d.expectedCloseDate && d.expectedCloseDate <= futureDate)
      .sort((a, b) => (a.expectedCloseDate || 0) - (b.expectedCloseDate || 0))
      .slice(0, limit);

    const data = await Promise.all(
      closingSoon.map(async (deal) => {
        const [owner, contact, stage] = await Promise.all([
          ctx.db.get(deal.ownerId),
          deal.contactId ? ctx.db.get(deal.contactId) : null,
          ctx.db.get(deal.stageId),
        ]);

        return {
          ...deal,
          owner: owner ? { id: owner._id, name: owner.name, avatarUrl: owner.avatarUrl } : null,
          contact: contact ? { id: contact._id, name: contact.name } : null,
          stage: stage ? { id: stage._id, name: stage.name, color: stage.color } : null,
        };
      })
    );

    return data;
  },
});

export const performanceMetrics = query({
  args: {
    sessionId: v.id("sessions"),
    period: v.optional(v.union(v.literal("month"), v.literal("quarter"), v.literal("year"))),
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

    const now = Date.now();
    const period = args.period || "month";
    
    let periodStart: number;
    const currentDate = new Date(now);
    
    if (period === "month") {
      periodStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getTime();
    } else if (period === "quarter") {
      const quarterMonth = Math.floor(currentDate.getMonth() / 3) * 3;
      periodStart = new Date(currentDate.getFullYear(), quarterMonth, 1).getTime();
    } else {
      periodStart = new Date(currentDate.getFullYear(), 0, 1).getTime();
    }

    const deals = await ctx.db
      .query("deals")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    const closedDeals = deals.filter((d) => 
      (d.status === "WON" || d.status === "LOST") && 
      d.closedAt && 
      d.closedAt >= periodStart
    );

    const wonDealsThisPeriod = closedDeals.filter((d) => d.status === "WON");
    const lostDealsThisPeriod = closedDeals.filter((d) => d.status === "LOST");

    const totalClosedValue = wonDealsThisPeriod.reduce((sum, d) => sum + d.value, 0);
    const totalClosedCount = closedDeals.length;
    
    const winRate = totalClosedCount > 0 
      ? Math.round((wonDealsThisPeriod.length / totalClosedCount) * 100) 
      : 0;

    const avgDealSize = wonDealsThisPeriod.length > 0 
      ? Math.round(totalClosedValue / wonDealsThisPeriod.length) 
      : 0;

    const avgSalesCycle = wonDealsThisPeriod.length > 0
      ? Math.round(
          wonDealsThisPeriod.reduce((sum, d) => {
            const createdAt = d.createdAt || d._creationTime;
            const closedAt = d.closedAt || now;
            return sum + (closedAt - createdAt) / (1000 * 60 * 60 * 24);
          }, 0) / wonDealsThisPeriod.length
        )
      : 0;

    const organization = await ctx.db.get(user.organizationId);
    const revenueTarget = 100000;

    return {
      winRate,
      closeRate: totalClosedCount > 0 
        ? Math.round(((wonDealsThisPeriod.length + lostDealsThisPeriod.length) / deals.length) * 100) 
        : 0,
      revenueTarget,
      revenueAchieved: totalClosedValue,
      revenueProgress: Math.min(100, Math.round((totalClosedValue / revenueTarget) * 100)),
      dealsWon: wonDealsThisPeriod.length,
      dealsLost: lostDealsThisPeriod.length,
      avgDealSize,
      avgSalesCycle,
      period,
      periodStart,
    };
  },
});

export const activityByType = query({
  args: {
    sessionId: v.id("sessions"),
    days: v.optional(v.number()),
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

    const days = args.days || 30;
    const startDate = Date.now() - days * 24 * 60 * 60 * 1000;

    const activities = await ctx.db
      .query("activities")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    const recentActivities = activities.filter((a) => a.createdAt >= startDate);

    const byType: Record<string, number> = {};
    for (const activity of recentActivities) {
      const type = activity.type;
      byType[type] = (byType[type] || 0) + 1;
    }

    return {
      total: recentActivities.length,
      byType,
      days,
    };
  },
});

export const stalledDeals = query({
  args: {
    sessionId: v.id("sessions"),
    stalledDays: v.optional(v.number()),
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

    const stalledDays = args.stalledDays || 7;
    const limit = args.limit || 10;
    const stalledThreshold = Date.now() - stalledDays * 24 * 60 * 60 * 1000;

    const deals = await ctx.db
      .query("deals")
      .withIndex("by_organization_status", (q) =>
        q.eq("organizationId", user.organizationId).eq("status", "OPEN")
      )
      .collect();

    const stalledDeals = deals
      .filter((d) => {
        if (d.deletedAt) return false;
        const lastActivity = d.lastActivityAt || d.createdAt || d._creationTime;
        return lastActivity < stalledThreshold;
      })
      .sort((a, b) => {
        const aLast = a.lastActivityAt || a.createdAt || a._creationTime;
        const bLast = b.lastActivityAt || b.createdAt || b._creationTime;
        return aLast - bLast;
      })
      .slice(0, limit);

    const data = await Promise.all(
      stalledDeals.map(async (deal) => {
        const [owner, contact, stage] = await Promise.all([
          ctx.db.get(deal.ownerId),
          deal.contactId ? ctx.db.get(deal.contactId) : null,
          ctx.db.get(deal.stageId),
        ]);

        const lastActivity = deal.lastActivityAt || deal.createdAt || deal._creationTime;
        const daysSinceActivity = Math.floor((Date.now() - lastActivity) / (1000 * 60 * 60 * 24));

        return {
          ...deal,
          daysSinceActivity,
          owner: owner ? { id: owner._id, name: owner.name, avatarUrl: owner.avatarUrl } : null,
          contact: contact ? { id: contact._id, name: contact.name } : null,
          stage: stage ? { id: stage._id, name: stage.name, color: stage.color } : null,
        };
      })
    );

    return data;
  },
});

export const orgWideTasks = query({
  args: {
    sessionId: v.id("sessions"),
    status: v.optional(v.union(v.literal("TODO"), v.literal("IN_PROGRESS"), v.literal("COMPLETED"))),
    overdueOnly: v.optional(v.boolean()),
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

    const limit = args.limit || 20;
    const now = Date.now();

    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    let filteredTasks = tasks;

    if (args.status) {
      filteredTasks = filteredTasks.filter((t) => t.status === args.status);
    } else {
      filteredTasks = filteredTasks.filter((t) => t.status !== "COMPLETED");
    }

    if (args.overdueOnly) {
      filteredTasks = filteredTasks.filter((t) => t.dueDate && t.dueDate < now);
    }

    filteredTasks = filteredTasks
      .sort((a, b) => (a.dueDate || Infinity) - (b.dueDate || Infinity))
      .slice(0, limit);

    const data = await Promise.all(
      filteredTasks.map(async (task) => {
        const [assignee, contact, deal] = await Promise.all([
          ctx.db.get(task.assigneeId),
          task.contactId ? ctx.db.get(task.contactId) : null,
          task.dealId ? ctx.db.get(task.dealId) : null,
        ]);

        const isOverdue = task.dueDate && task.dueDate < now && task.status !== "COMPLETED";

        return {
          ...task,
          isOverdue,
          assignee: assignee
            ? { id: assignee._id, name: assignee.name, avatarUrl: assignee.avatarUrl }
            : null,
          contact: contact ? { id: contact._id, name: contact.name } : null,
          deal: deal ? { id: deal._id, name: deal.name } : null,
        };
      })
    );

    return data;
  },
});
