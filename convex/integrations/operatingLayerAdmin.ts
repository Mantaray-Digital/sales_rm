import { makeFunctionReference } from "convex/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";
import { requireAuth } from "../lib/auth";

const deliverRef = makeFunctionReference<
  "action",
  { outboxId: Id<"operatingLayerOutbox"> }
>("integrations/operatingLayerDelivery:deliver");

export const listDeadLetters = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Only admins can inspect connector dead letters");
    }
    const limit = Math.max(1, Math.min(100, Math.floor(args.limit ?? 50)));
    const rows = await ctx.db
      .query("operatingLayerOutbox")
      .withIndex("by_status_nextAttempt", (q) => q.eq("status", "dead"))
      .order("desc")
      .take(limit);
    return rows.filter((row) => row.organizationId === user.organizationId);
  },
});

export const retryDeadLetter = mutation({
  args: { outboxId: v.id("operatingLayerOutbox") },
  handler: async (ctx, args) => {
    const user = await requireAuth(ctx);
    if (user.role !== "ADMIN" && !user.isOwner) {
      throw new ConvexError("Only admins can retry connector dead letters");
    }
    const row = await ctx.db.get(args.outboxId);
    if (
      !row ||
      row.status !== "dead" ||
      row.organizationId !== user.organizationId
    ) {
      throw new ConvexError("Connector dead letter not found");
    }

    const now = Date.now();
    await ctx.db.patch(row._id, {
      status: "pending",
      attempts: 0,
      nextAttemptAt: now,
      lastError: undefined,
      responseStatus: undefined,
      updatedAt: now,
    });
    await ctx.scheduler.runAfter(0, deliverRef, { outboxId: row._id });
    return row._id;
  },
});
