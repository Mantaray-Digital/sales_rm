import { internalMutation } from "../_generated/server";
import { internal } from "../_generated/api";

const REMINDER_THRESHOLD_HOURS = 24;
const ESCALATION_THRESHOLDS = [
  { hours: 24, level: 1 },
  { hours: 48, level: 2 },
  { hours: 72, level: 3 },
];

export const processReminders = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const reminderThreshold = now + REMINDER_THRESHOLD_HOURS * 60 * 60 * 1000;

    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_organization_status")
      .filter((q) =>
        q.and(
          q.eq(q.field("status"), "TODO"),
          q.eq(q.field("deletedAt"), undefined),
          q.eq(q.field("reminderSent"), false),
          q.neq(q.field("dueDate"), undefined),
          q.lte(q.field("dueDate"), reminderThreshold),
          q.gt(q.field("dueDate"), now)
        )
      )
      .take(100);

    let processed = 0;

    for (const task of tasks) {
      const assignee = await ctx.db.get(task.assigneeId);
      if (!assignee || !assignee.email) continue;

      await ctx.db.patch(task._id, {
        reminderSent: true,
        updatedAt: now,
      });

      await ctx.db.insert("notifications", {
        userId: task.assigneeId,
        type: "TASK_DUE_SOON",
        title: "Task Due Soon",
        message: `Your task "${task.title}" is due ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "soon"}`,
        link: `/tasks/${task._id}`,
        isRead: false,
        createdAt: now,
      });

      processed++;
    }

    return { processed };
  },
});

export const processEscalations = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    const overdueTasks = await ctx.db
      .query("tasks")
      .filter((q) =>
        q.and(
          q.neq(q.field("status"), "COMPLETED"),
          q.eq(q.field("deletedAt"), undefined),
          q.neq(q.field("dueDate"), undefined),
          q.lt(q.field("dueDate"), now)
        )
      )
      .take(100);

    let escalated = 0;

    for (const task of overdueTasks) {
      const hoursOverdue = (now - (task.dueDate || now)) / (60 * 60 * 1000);

      let newLevel = 0;
      for (const threshold of ESCALATION_THRESHOLDS) {
        if (hoursOverdue >= threshold.hours) {
          newLevel = threshold.level;
        }
      }

      if (newLevel > task.escalationLevel) {
        await ctx.db.patch(task._id, {
          escalationLevel: newLevel,
          lastEscalatedAt: now,
          updatedAt: now,
        });

        const assignee = await ctx.db.get(task.assigneeId);
        if (assignee) {
          const user = await ctx.db
            .query("users")
            .withIndex("by_organization_deleted", (q) =>
              q.eq("organizationId", assignee.organizationId).eq("deletedAt", undefined)
            )
            .filter((q) =>
              q.or(
                q.eq(q.field("role"), "ADMIN"),
                q.eq(q.field("role"), "MANAGER")
              )
            )
            .first();

          if (user) {
            await ctx.db.insert("notifications", {
              userId: user._id,
              type: "TASK_ESCALATED",
              title: `Task Escalated (Level ${newLevel})`,
              message: `Task "${task.title}" assigned to ${assignee.name} is overdue and has been escalated`,
              link: `/tasks/${task._id}`,
              isRead: false,
              createdAt: now,
            });
          }
        }

        escalated++;
      }
    }

    return { escalated };
  },
});

export const processOverdue = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const oneDayAgo = now - 24 * 60 * 60 * 1000;

    const overdueTasks = await ctx.db
      .query("tasks")
      .filter((q) =>
        q.and(
          q.neq(q.field("status"), "COMPLETED"),
          q.eq(q.field("deletedAt"), undefined),
          q.neq(q.field("dueDate"), undefined),
          q.lt(q.field("dueDate"), now),
          q.or(
            q.eq(q.field("lastEscalatedAt"), undefined),
            q.lt(q.field("lastEscalatedAt"), oneDayAgo)
          )
        )
      )
      .take(50);

    let notified = 0;

    for (const task of overdueTasks) {
      await ctx.db.insert("notifications", {
        userId: task.assigneeId,
        type: "TASK_OVERDUE",
        title: "Task Overdue",
        message: `Your task "${task.title}" is overdue`,
        link: `/tasks/${task._id}`,
        isRead: false,
        createdAt: now,
      });

      await ctx.db.patch(task._id, {
        lastEscalatedAt: now,
        updatedAt: now,
      });

      notified++;
    }

    return { notified };
  },
});
