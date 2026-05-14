import { internalMutation } from "../_generated/server";
import { v } from "convex/values";

/**
 * Backfill the new pipelines table.
 *
 * For each org that has dealStages but no pipelines row, creates a single
 * "Default" pipeline and points all existing stages and deals at it.
 *
 * Idempotent — orgs that already have a default pipeline are skipped.
 * Re-runnable to fill any deals/stages still missing pipelineId.
 *
 * Run via convex CLI (admins only — internalMutation):
 *   npx convex run migrations:backfillPipelines:run --batchSize 500
 */
export const run = internalMutation({
  args: {
    batchSize: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const batchSize = args.batchSize ?? 500;
    const now = Date.now();

    const orgs = await ctx.db.query("organizations").collect();

    let orgsProcessed = 0;
    let pipelinesCreated = 0;
    let stagesPatched = 0;
    let dealsPatched = 0;

    for (const org of orgs) {
      const existingDefault = await ctx.db
        .query("pipelines")
        .withIndex("by_organization", (q) => q.eq("organizationId", org._id))
        .filter((q) => q.eq(q.field("isDefault"), true))
        .first();

      let defaultPipelineId = existingDefault?._id;

      if (!defaultPipelineId) {
        const stagesExist = await ctx.db
          .query("dealStages")
          .withIndex("by_organization", (q) => q.eq("organizationId", org._id))
          .first();
        if (!stagesExist) continue;

        defaultPipelineId = await ctx.db.insert("pipelines", {
          organizationId: org._id,
          name: "Default",
          isDefault: true,
          order: 0,
          createdAt: now,
          updatedAt: now,
        });
        pipelinesCreated++;
      }

      const stagesToPatch = await ctx.db
        .query("dealStages")
        .withIndex("by_organization", (q) => q.eq("organizationId", org._id))
        .filter((q) => q.eq(q.field("pipelineId"), undefined))
        .take(batchSize);

      for (const stage of stagesToPatch) {
        await ctx.db.patch(stage._id, { pipelineId: defaultPipelineId });
        stagesPatched++;
      }

      const dealsToPatch = await ctx.db
        .query("deals")
        .withIndex("by_organization", (q) => q.eq("organizationId", org._id))
        .filter((q) => q.eq(q.field("pipelineId"), undefined))
        .take(batchSize);

      for (const deal of dealsToPatch) {
        await ctx.db.patch(deal._id, { pipelineId: defaultPipelineId });
        dealsPatched++;
      }

      orgsProcessed++;
    }

    return { orgsProcessed, pipelinesCreated, stagesPatched, dealsPatched };
  },
});
