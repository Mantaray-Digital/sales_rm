import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";
import { priority, taskStatus } from "../schema";

export const list = query({
  args: {
    sessionId: v.id("sessions"),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    status: v.optional(taskStatus),
    priority: v.optional(priority),
    assigneeId: v.optional(v.id("users")),
    contactId: v.optional(v.id("contacts")),
    dealId: v.optional(v.id("deals")),
    leadId: v.optional(v.id("leads")),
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

    let allTasks = await ctx.db
      .query("tasks")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    if (args.status) {
      allTasks = allTasks.filter((t) => t.status === args.status);
    }
    if (args.priority) {
      allTasks = allTasks.filter((t) => t.priority === args.priority);
    }
    if (args.assigneeId) {
      allTasks = allTasks.filter((t) => t.assigneeId === args.assigneeId);
    }
    if (args.contactId) {
      allTasks = allTasks.filter((t) => t.contactId === args.contactId);
    }
    if (args.dealId) {
      allTasks = allTasks.filter((t) => t.dealId === args.dealId);
    }
    if (args.leadId) {
      allTasks = allTasks.filter((t) => t.leadId === args.leadId);
    }

    allTasks.sort((a, b) => {
      if (a.dueDate && b.dueDate) return a.dueDate - b.dueDate;
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return 0;
    });

    const total = allTasks.length;
    const totalPages = Math.ceil(total / limit);
    const paginatedTasks = allTasks.slice((page - 1) * limit, page * limit);

    const data = await Promise.all(
      paginatedTasks.map(async (task) => {
        const [assignee, contact, account, deal] = await Promise.all([
          ctx.db.get(task.assigneeId),
          task.contactId ? ctx.db.get(task.contactId) : null,
          task.accountId ? ctx.db.get(task.accountId) : null,
          task.dealId ? ctx.db.get(task.dealId) : null,
        ]);

        return {
          ...task,
          assignee: assignee
            ? { id: assignee._id, name: assignee.name, avatarUrl: assignee.avatarUrl }
            : null,
          contact: contact ? { id: contact._id, name: contact.name } : null,
          account: account ? { id: account._id, name: account.name } : null,
          deal: deal ? { id: deal._id, name: deal.name } : null,
        };
      })
    );

    return {
      data,
      meta: { total, page, limit, totalPages },
    };
  },
});

export const myTasks = query({
  args: {
    sessionId: v.id("sessions"),
    status: v.optional(taskStatus),
    priority: v.optional(priority),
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

    let tasks = await ctx.db
      .query("tasks")
      .withIndex("by_organization_assignee", (q) =>
        q.eq("organizationId", user.organizationId).eq("assigneeId", user._id)
      )
      .collect();

    tasks = tasks.filter((t) => {
      if (t.deletedAt) return false;
      if (t.snoozedUntil && t.snoozedUntil > now) return false;
      return true;
    });

    if (args.status) {
      tasks = tasks.filter((t) => t.status === args.status);
    }
    if (args.priority) {
      tasks = tasks.filter((t) => t.priority === args.priority);
    }

    const priorityOrder = { HIGH: 0, MEDIUM: 1, LOW: 2 };
    tasks.sort((a, b) => {
      if (a.dueDate && b.dueDate) {
        const dateDiff = a.dueDate - b.dueDate;
        if (dateDiff !== 0) return dateDiff;
      } else if (a.dueDate) {
        return -1;
      } else if (b.dueDate) {
        return 1;
      }
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

    const data = await Promise.all(
      tasks.map(async (task) => {
        const [contact, account, deal] = await Promise.all([
          task.contactId ? ctx.db.get(task.contactId) : null,
          task.accountId ? ctx.db.get(task.accountId) : null,
          task.dealId ? ctx.db.get(task.dealId) : null,
        ]);

        return {
          ...task,
          contact: contact ? { id: contact._id, name: contact.name } : null,
          account: account ? { id: account._id, name: account.name } : null,
          deal: deal ? { id: deal._id, name: deal.name } : null,
        };
      })
    );

    return data;
  },
});

export const getById = query({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("tasks"),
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

    const task = await ctx.db.get(args.id);
    if (!task || task.deletedAt || task.organizationId !== user.organizationId) {
      throw new ConvexError("Task not found");
    }

    const [assignee, contact, account, deal, template] = await Promise.all([
      ctx.db.get(task.assigneeId),
      task.contactId ? ctx.db.get(task.contactId) : null,
      task.accountId ? ctx.db.get(task.accountId) : null,
      task.dealId ? ctx.db.get(task.dealId) : null,
      task.templateId ? ctx.db.get(task.templateId) : null,
    ]);

    return {
      ...task,
      assignee: assignee
        ? { id: assignee._id, name: assignee.name, email: assignee.email, avatarUrl: assignee.avatarUrl }
        : null,
      contact: contact
        ? { id: contact._id, name: contact.name, email: contact.email }
        : null,
      account: account ? { id: account._id, name: account.name } : null,
      deal: deal ? { id: deal._id, name: deal.name, value: deal.value } : null,
      template: template ? { id: template._id, title: template.title } : null,
    };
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

    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    // Get all active tasks for the user
    const allTasks = await ctx.db
      .query("tasks")
      .withIndex("by_organization_assignee", (q) =>
        q.eq("organizationId", user.organizationId).eq("assigneeId", user._id)
      )
      .collect();

    const activeTasks = allTasks.filter((t) => !t.deletedAt && t.status !== "COMPLETED");
    
    const overdueTasks = activeTasks.filter(
      (t) => t.dueDate && t.dueDate < now && (!t.snoozedUntil || t.snoozedUntil <= now)
    );
    
    const todayTasks = activeTasks.filter(
      (t) => t.dueDate && t.dueDate >= startOfToday.getTime() && t.dueDate <= endOfToday.getTime()
    );

    const upcomingTasks = activeTasks.filter(
      (t) => t.dueDate && t.dueDate > endOfToday.getTime()
    );

    const highPriorityTasks = activeTasks.filter((t) => t.priority === "HIGH");

    const completedTasks = allTasks.filter((t) => !t.deletedAt && t.status === "COMPLETED");

    return {
      total: activeTasks.length,
      overdue: overdueTasks.length,
      dueToday: todayTasks.length,
      upcoming: upcomingTasks.length,
      highPriority: highPriorityTasks.length,
      completed: completedTasks.length,
      // For badge: overdue + today
      badgeCount: overdueTasks.length + todayTasks.length,
    };
  },
});
