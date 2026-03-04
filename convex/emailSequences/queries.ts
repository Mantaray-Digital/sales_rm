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

    let sequences = await ctx.db
      .query("emailSequences")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    if (args.search) {
      const searchLower = args.search.toLowerCase();
      sequences = sequences.filter((s) => s.name.toLowerCase().includes(searchLower));
    }

    if (args.isActive !== undefined) {
      sequences = sequences.filter((s) => s.isActive === args.isActive);
    }

    sequences.sort((a, b) => b.createdAt - a.createdAt);

    const total = sequences.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const paginatedSequences = sequences.slice(start, start + limit);

    const enrichedSequences = await Promise.all(
      paginatedSequences.map(async (sequence) => {
        const steps = await ctx.db
          .query("sequenceSteps")
          .withIndex("by_sequence", (q) => q.eq("sequenceId", sequence._id))
          .collect();

        const enrollments = await ctx.db
          .query("sequenceEnrollments")
          .withIndex("by_sequence", (q) => q.eq("sequenceId", sequence._id))
          .collect();

        const activeEnrollments = enrollments.filter((e) => e.status === "ACTIVE").length;

        return {
          ...sequence,
          _count: {
            steps: steps.length,
            enrollments: enrollments.length,
            activeEnrollments,
          },
        };
      })
    );

    return {
      data: enrichedSequences,
      meta: { total, page, limit, totalPages },
    };
  },
});

export const getById = query({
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

    const sequence = await ctx.db.get(args.id);
    if (!sequence || sequence.organizationId !== user.organizationId) {
      throw new ConvexError("Sequence not found");
    }

    const steps = await ctx.db
      .query("sequenceSteps")
      .withIndex("by_sequence_order", (q) => q.eq("sequenceId", args.id))
      .collect();

    steps.sort((a, b) => a.order - b.order);

    const enrichedSteps = await Promise.all(
      steps.map(async (step) => {
        const template = await ctx.db.get(step.templateId);
        return {
          ...step,
          template: template ? { _id: template._id, name: template.name, subject: template.subject } : null,
        };
      })
    );

    const enrollments = await ctx.db
      .query("sequenceEnrollments")
      .withIndex("by_sequence", (q) => q.eq("sequenceId", args.id))
      .collect();

    return {
      ...sequence,
      steps: enrichedSteps,
      _count: {
        steps: steps.length,
        enrollments: enrollments.length,
        activeEnrollments: enrollments.filter((e) => e.status === "ACTIVE").length,
      },
    };
  },
});

export const enrollments = query({
  args: {
    sessionId: v.id("sessions"),
    sequenceId: v.id("emailSequences"),
    page: v.optional(v.number()),
    limit: v.optional(v.number()),
    status: v.optional(v.string()),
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

    const page = args.page || 1;
    const limit = args.limit || 20;

    let allEnrollments = await ctx.db
      .query("sequenceEnrollments")
      .withIndex("by_sequence", (q) => q.eq("sequenceId", args.sequenceId))
      .collect();

    if (args.status) {
      allEnrollments = allEnrollments.filter((e) => e.status === args.status);
    }

    allEnrollments.sort((a, b) => b.startedAt - a.startedAt);

    const total = allEnrollments.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const paginatedEnrollments = allEnrollments.slice(start, start + limit);

    const enrichedEnrollments = await Promise.all(
      paginatedEnrollments.map(async (enrollment) => {
        const lead = await ctx.db.get(enrollment.leadId);
        return {
          ...enrollment,
          lead: lead
            ? {
                _id: lead._id,
                firstName: lead.firstName,
                lastName: lead.lastName,
                email: lead.email,
                company: lead.company,
              }
            : null,
        };
      })
    );

    return {
      data: enrichedEnrollments,
      meta: { total, page, limit, totalPages },
    };
  },
});

export const enrollmentById = query({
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

    const lead = await ctx.db.get(enrollment.leadId);

    const executions = await ctx.db
      .query("stepExecutions")
      .withIndex("by_enrollment", (q) => q.eq("enrollmentId", args.enrollmentId))
      .collect();

    const enrichedExecutions = await Promise.all(
      executions.map(async (execution) => {
        const step = await ctx.db.get(execution.stepId);
        let template = null;
        if (step) {
          template = await ctx.db.get(step.templateId);
        }
        return {
          ...execution,
          step: step ? { _id: step._id, order: step.order, delayMinutes: step.delayMinutes } : null,
          template: template ? { _id: template._id, name: template.name, subject: template.subject } : null,
        };
      })
    );

    enrichedExecutions.sort((a, b) => a.scheduledAt - b.scheduledAt);

    return {
      ...enrollment,
      sequence: { _id: sequence._id, name: sequence.name },
      lead: lead
        ? {
            _id: lead._id,
            firstName: lead.firstName,
            lastName: lead.lastName,
            email: lead.email,
            company: lead.company,
          }
        : null,
      executions: enrichedExecutions,
    };
  },
});

export const leadEnrollments = query({
  args: {
    sessionId: v.id("sessions"),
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

    const lead = await ctx.db.get(args.leadId);
    if (!lead || lead.deletedAt || lead.organizationId !== user.organizationId) {
      throw new ConvexError("Lead not found");
    }

    const enrollments = await ctx.db
      .query("sequenceEnrollments")
      .withIndex("by_lead", (q) => q.eq("leadId", args.leadId))
      .collect();

    const enrichedEnrollments = await Promise.all(
      enrollments.map(async (enrollment) => {
        const sequence = await ctx.db.get(enrollment.sequenceId);
        return {
          ...enrollment,
          sequence: sequence ? { _id: sequence._id, name: sequence.name } : null,
        };
      })
    );

    return { data: enrichedEnrollments };
  },
});
