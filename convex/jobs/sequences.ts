import { internalMutation, internalAction } from "../_generated/server";
import { internal } from "../_generated/api";

export const processScheduledEmails = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    const pendingExecutions = await ctx.db
      .query("stepExecutions")
      .withIndex("by_scheduled", (q) => q.eq("scheduledAt", now).eq("status", "PENDING"))
      .filter((q) =>
        q.and(
          q.eq(q.field("status"), "PENDING"),
          q.lte(q.field("scheduledAt"), now)
        )
      )
      .take(50);

    const executionIds: string[] = [];

    for (const execution of pendingExecutions) {
      const enrollment = await ctx.db.get(execution.enrollmentId);
      if (!enrollment || enrollment.status !== "ACTIVE") {
        await ctx.db.patch(execution._id, { status: "SKIPPED" });
        continue;
      }

      const sequence = await ctx.db.get(enrollment.sequenceId);
      if (!sequence || !sequence.isActive) {
        await ctx.db.patch(execution._id, { status: "SKIPPED" });
        continue;
      }

      const lead = await ctx.db.get(enrollment.leadId);
      if (!lead || lead.deletedAt || !lead.email) {
        await ctx.db.patch(execution._id, { status: "SKIPPED" });
        continue;
      }

      executionIds.push(execution._id as string);
    }

    return { queued: executionIds.length, executionIds };
  },
});

export const sendSequenceEmail = internalAction({
  args: {},
  handler: async (ctx) => {
    return { sent: 0, failed: 0 };
  },
});
