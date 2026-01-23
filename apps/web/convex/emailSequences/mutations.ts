import { v } from "convex/values";
import { mutation } from "../_generated/server";
import { ConvexError } from "convex/values";
import { sequenceTrigger, sequenceStatus } from "../schema";

export const create = mutation({
  args: {
    sessionId: v.id("sessions"),
    name: v.string(),
    description: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
    trigger: sequenceTrigger,
    triggerConfig: v.optional(v.any()),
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

    const { sessionId, ...sequenceData } = args;
    const now = Date.now();

    const sequenceId = await ctx.db.insert("emailSequences", {
      ...sequenceData,
      isActive: sequenceData.isActive ?? false,
      organizationId: user.organizationId,
      createdAt: now,
      updatedAt: now,
    });

    return sequenceId;
  },
});

export const update = mutation({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("emailSequences"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    isActive: v.optional(v.boolean()),
    trigger: v.optional(sequenceTrigger),
    triggerConfig: v.optional(v.any()),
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

    const sequence = await ctx.db.get(args.id);
    if (!sequence || sequence.organizationId !== user.organizationId) {
      throw new ConvexError("Sequence not found");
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
    id: v.id("emailSequences"),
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

    const sequence = await ctx.db.get(args.id);
    if (!sequence || sequence.organizationId !== user.organizationId) {
      throw new ConvexError("Sequence not found");
    }

    const activeEnrollments = await ctx.db
      .query("sequenceEnrollments")
      .withIndex("by_sequence", (q) => q.eq("sequenceId", args.id))
      .filter((q) => q.eq(q.field("status"), "ACTIVE"))
      .first();

    if (activeEnrollments) {
      throw new ConvexError("Cannot delete sequence with active enrollments");
    }

    const steps = await ctx.db
      .query("sequenceSteps")
      .withIndex("by_sequence", (q) => q.eq("sequenceId", args.id))
      .collect();

    for (const step of steps) {
      const executions = await ctx.db
        .query("stepExecutions")
        .filter((q) => q.eq(q.field("stepId"), step._id))
        .collect();

      for (const execution of executions) {
        await ctx.db.delete(execution._id);
      }
      await ctx.db.delete(step._id);
    }

    const enrollments = await ctx.db
      .query("sequenceEnrollments")
      .withIndex("by_sequence", (q) => q.eq("sequenceId", args.id))
      .collect();

    for (const enrollment of enrollments) {
      await ctx.db.delete(enrollment._id);
    }

    await ctx.db.delete(args.id);

    return { success: true };
  },
});

export const addStep = mutation({
  args: {
    sessionId: v.id("sessions"),
    sequenceId: v.id("emailSequences"),
    templateId: v.id("emailTemplates"),
    delayMinutes: v.number(),
    order: v.optional(v.number()),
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

    const sequence = await ctx.db.get(args.sequenceId);
    if (!sequence || sequence.organizationId !== user.organizationId) {
      throw new ConvexError("Sequence not found");
    }

    const template = await ctx.db.get(args.templateId);
    if (!template || template.organizationId !== user.organizationId) {
      throw new ConvexError("Template not found");
    }

    let nextOrder = args.order;
    if (nextOrder === undefined) {
      const existingSteps = await ctx.db
        .query("sequenceSteps")
        .withIndex("by_sequence", (q) => q.eq("sequenceId", args.sequenceId))
        .collect();

      const maxOrder = existingSteps.reduce((max, s) => Math.max(max, s.order), -1);
      nextOrder = maxOrder + 1;
    }

    const stepId = await ctx.db.insert("sequenceSteps", {
      sequenceId: args.sequenceId,
      templateId: args.templateId,
      order: nextOrder,
      delayMinutes: args.delayMinutes,
      createdAt: Date.now(),
    });

    return stepId;
  },
});

export const updateStep = mutation({
  args: {
    sessionId: v.id("sessions"),
    stepId: v.id("sequenceSteps"),
    templateId: v.optional(v.id("emailTemplates")),
    delayMinutes: v.optional(v.number()),
    order: v.optional(v.number()),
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

    const step = await ctx.db.get(args.stepId);
    if (!step) {
      throw new ConvexError("Step not found");
    }

    const sequence = await ctx.db.get(step.sequenceId);
    if (!sequence || sequence.organizationId !== user.organizationId) {
      throw new ConvexError("Sequence not found");
    }

    if (args.templateId) {
      const template = await ctx.db.get(args.templateId);
      if (!template || template.organizationId !== user.organizationId) {
        throw new ConvexError("Template not found");
      }
    }

    const { sessionId, stepId, ...updateData } = args;

    await ctx.db.patch(stepId, updateData);

    return stepId;
  },
});

export const removeStep = mutation({
  args: {
    sessionId: v.id("sessions"),
    stepId: v.id("sequenceSteps"),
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

    const step = await ctx.db.get(args.stepId);
    if (!step) {
      throw new ConvexError("Step not found");
    }

    const sequence = await ctx.db.get(step.sequenceId);
    if (!sequence || sequence.organizationId !== user.organizationId) {
      throw new ConvexError("Sequence not found");
    }

    const executions = await ctx.db
      .query("stepExecutions")
      .filter((q) => q.eq(q.field("stepId"), args.stepId))
      .collect();

    for (const execution of executions) {
      await ctx.db.delete(execution._id);
    }

    await ctx.db.delete(args.stepId);

    return { success: true };
  },
});

export const reorderSteps = mutation({
  args: {
    sessionId: v.id("sessions"),
    sequenceId: v.id("emailSequences"),
    steps: v.array(
      v.object({
        id: v.id("sequenceSteps"),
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

    const sequence = await ctx.db.get(args.sequenceId);
    if (!sequence || sequence.organizationId !== user.organizationId) {
      throw new ConvexError("Sequence not found");
    }

    for (const { id, order } of args.steps) {
      const step = await ctx.db.get(id);
      if (step && step.sequenceId === args.sequenceId) {
        await ctx.db.patch(id, { order });
      }
    }

    return { success: true };
  },
});

export const enrollLead = mutation({
  args: {
    sessionId: v.id("sessions"),
    sequenceId: v.id("emailSequences"),
    leadId: v.id("leads"),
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

    const sequence = await ctx.db.get(args.sequenceId);
    if (!sequence || sequence.organizationId !== user.organizationId) {
      throw new ConvexError("Sequence not found");
    }

    if (!sequence.isActive) {
      throw new ConvexError("Sequence is not active");
    }

    const lead = await ctx.db.get(args.leadId);
    if (!lead || lead.deletedAt || lead.organizationId !== user.organizationId) {
      throw new ConvexError("Lead not found");
    }

    const existingEnrollment = await ctx.db
      .query("sequenceEnrollments")
      .withIndex("by_lead", (q) => q.eq("leadId", args.leadId))
      .filter((q) =>
        q.and(
          q.eq(q.field("sequenceId"), args.sequenceId),
          q.eq(q.field("status"), "ACTIVE")
        )
      )
      .first();

    if (existingEnrollment) {
      throw new ConvexError("Lead is already enrolled in this sequence");
    }

    const now = Date.now();

    const enrollmentId = await ctx.db.insert("sequenceEnrollments", {
      sequenceId: args.sequenceId,
      leadId: args.leadId,
      status: "ACTIVE",
      currentStep: 0,
      startedAt: now,
    });

    const steps = await ctx.db
      .query("sequenceSteps")
      .withIndex("by_sequence_order", (q) => q.eq("sequenceId", args.sequenceId))
      .collect();

    steps.sort((a, b) => a.order - b.order);

    let scheduledTime = now;
    for (const step of steps) {
      scheduledTime += step.delayMinutes * 60 * 1000;

      await ctx.db.insert("stepExecutions", {
        enrollmentId,
        stepId: step._id,
        status: "PENDING",
        scheduledAt: scheduledTime,
      });
    }

    return enrollmentId;
  },
});

export const pauseEnrollment = mutation({
  args: {
    sessionId: v.id("sessions"),
    enrollmentId: v.id("sequenceEnrollments"),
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

    const enrollment = await ctx.db.get(args.enrollmentId);
    if (!enrollment) {
      throw new ConvexError("Enrollment not found");
    }

    const sequence = await ctx.db.get(enrollment.sequenceId);
    if (!sequence || sequence.organizationId !== user.organizationId) {
      throw new ConvexError("Sequence not found");
    }

    if (enrollment.status !== "ACTIVE") {
      throw new ConvexError("Enrollment is not active");
    }

    await ctx.db.patch(args.enrollmentId, {
      status: "PAUSED",
      pausedAt: Date.now(),
    });

    return { success: true };
  },
});

export const resumeEnrollment = mutation({
  args: {
    sessionId: v.id("sessions"),
    enrollmentId: v.id("sequenceEnrollments"),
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

    const enrollment = await ctx.db.get(args.enrollmentId);
    if (!enrollment) {
      throw new ConvexError("Enrollment not found");
    }

    const sequence = await ctx.db.get(enrollment.sequenceId);
    if (!sequence || sequence.organizationId !== user.organizationId) {
      throw new ConvexError("Sequence not found");
    }

    if (enrollment.status !== "PAUSED") {
      throw new ConvexError("Enrollment is not paused");
    }

    await ctx.db.patch(args.enrollmentId, {
      status: "ACTIVE",
      pausedAt: undefined,
    });

    return { success: true };
  },
});

export const cancelEnrollment = mutation({
  args: {
    sessionId: v.id("sessions"),
    enrollmentId: v.id("sequenceEnrollments"),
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

    const enrollment = await ctx.db.get(args.enrollmentId);
    if (!enrollment) {
      throw new ConvexError("Enrollment not found");
    }

    const sequence = await ctx.db.get(enrollment.sequenceId);
    if (!sequence || sequence.organizationId !== user.organizationId) {
      throw new ConvexError("Sequence not found");
    }

    if (enrollment.status === "CANCELLED" || enrollment.status === "COMPLETED") {
      throw new ConvexError("Enrollment is already finished");
    }

    await ctx.db.patch(args.enrollmentId, {
      status: "CANCELLED",
    });

    return { success: true };
  },
});
