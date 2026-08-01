import { makeFunctionReference, paginationOptsValidator } from "convex/server";
import { ConvexError, v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import {
  internalMutation,
  internalQuery,
  type MutationCtx,
} from "../_generated/server";
import {
  OPERATING_LAYER_MAX_DELIVERY_ATTEMPTS,
  OPERATING_LAYER_MAX_PAYLOAD_BYTES,
  OPERATING_LAYER_SOURCE_REVISION,
  buildOperatingLayerEnvelope,
  retryDelayMs,
  serializeAccount,
  serializeDeal,
  serializeDealStage,
  serializeLead,
  type OperatingLayerSourceObject,
} from "./operatingLayerShared";

const exportObjectValidator = v.union(
  v.literal("deals"),
  v.literal("dealStages"),
  v.literal("leads"),
  v.literal("accounts"),
);

const deliverRef = makeFunctionReference<
  "action",
  { outboxId: Id<"operatingLayerOutbox"> }
>("integrations/operatingLayerDelivery:deliver");

function configuredOrganizationId(): string | undefined {
  const value = process.env.OPERATING_LAYER_ORGANIZATION_ID?.trim();
  return value || undefined;
}

function isConfiguredOrganization(organizationId: string): boolean {
  return configuredOrganizationId() === organizationId;
}

function assertConfiguredOrganization(organizationId: string): void {
  const configured = configuredOrganizationId();
  if (!configured || configured !== organizationId) {
    throw new ConvexError({ code: "OPERATING_LAYER_TENANT_NOT_CONFIGURED" });
  }
}

async function enqueueSource(
  ctx: MutationCtx,
  source: OperatingLayerSourceObject,
): Promise<Id<"operatingLayerOutbox"> | null> {
  if (!isConfiguredOrganization(source.organizationId)) return null;

  const envelope = buildOperatingLayerEnvelope(source);
  const payload = JSON.stringify(envelope);
  if (new TextEncoder().encode(payload).byteLength > OPERATING_LAYER_MAX_PAYLOAD_BYTES) {
    throw new ConvexError({ code: "OPERATING_LAYER_PAYLOAD_TOO_LARGE" });
  }

  const existing = await ctx.db
    .query("operatingLayerOutbox")
    .withIndex("by_eventId", (q) => q.eq("eventId", envelope.eventId))
    .unique();
  if (existing) return existing._id;

  const now = Date.now();
  const outboxId = await ctx.db.insert("operatingLayerOutbox", {
    eventId: envelope.eventId,
    organizationId: source.organizationId as Id<"organizations">,
    eventType: source.eventType,
    objectType: source.objectType,
    objectId: source.objectId,
    objectUpdatedAt: source.updatedAt,
    sourceRevision: OPERATING_LAYER_SOURCE_REVISION,
    payload,
    status: "pending",
    attempts: 0,
    nextAttemptAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await ctx.scheduler.runAfter(0, deliverRef, { outboxId });
  return outboxId;
}

export async function queueOperatingLayerDeal(
  ctx: MutationCtx,
  dealId: Id<"deals">,
): Promise<Id<"operatingLayerOutbox"> | null> {
  if (!configuredOrganizationId()) return null;
  const row = await ctx.db.get(dealId);
  return row ? await enqueueSource(ctx, serializeDeal(row)) : null;
}

export async function queueOperatingLayerDealStage(
  ctx: MutationCtx,
  stageId: Id<"dealStages">,
): Promise<Id<"operatingLayerOutbox"> | null> {
  if (!configuredOrganizationId()) return null;
  const row = await ctx.db.get(stageId);
  return row ? await enqueueSource(ctx, serializeDealStage(row)) : null;
}

export async function queueOperatingLayerLead(
  ctx: MutationCtx,
  leadId: Id<"leads">,
): Promise<Id<"operatingLayerOutbox"> | null> {
  if (!configuredOrganizationId()) return null;
  const row = await ctx.db.get(leadId);
  return row ? await enqueueSource(ctx, serializeLead(row)) : null;
}

export async function queueOperatingLayerAccount(
  ctx: MutationCtx,
  accountId: Id<"accounts">,
): Promise<Id<"operatingLayerOutbox"> | null> {
  if (!configuredOrganizationId()) return null;
  const row = await ctx.db.get(accountId);
  return row ? await enqueueSource(ctx, serializeAccount(row)) : null;
}

export const exportPage = internalQuery({
  args: {
    objectType: exportObjectValidator,
    organizationId: v.id("organizations"),
    paginationOpts: paginationOptsValidator,
  },
  handler: async (ctx, args) => {
    assertConfiguredOrganization(String(args.organizationId));

    if (args.objectType === "deals") {
      const page = await ctx.db
        .query("deals")
        .withIndex("by_organization_updated", (q) =>
          q.eq("organizationId", args.organizationId),
        )
        .paginate(args.paginationOpts);
      return {
        items: page.page.map(serializeDeal),
        nextCursor: page.isDone ? null : page.continueCursor,
        hasMore: !page.isDone,
        sourceRevision: OPERATING_LAYER_SOURCE_REVISION,
      };
    }

    if (args.objectType === "dealStages") {
      const page = await ctx.db
        .query("dealStages")
        .withIndex("by_organization_updated", (q) =>
          q.eq("organizationId", args.organizationId),
        )
        .paginate(args.paginationOpts);
      return {
        items: page.page.map(serializeDealStage),
        nextCursor: page.isDone ? null : page.continueCursor,
        hasMore: !page.isDone,
        sourceRevision: OPERATING_LAYER_SOURCE_REVISION,
      };
    }

    if (args.objectType === "leads") {
      const page = await ctx.db
        .query("leads")
        .withIndex("by_organization_updated", (q) =>
          q.eq("organizationId", args.organizationId),
        )
        .paginate(args.paginationOpts);
      return {
        items: page.page.map(serializeLead),
        nextCursor: page.isDone ? null : page.continueCursor,
        hasMore: !page.isDone,
        sourceRevision: OPERATING_LAYER_SOURCE_REVISION,
      };
    }

    const page = await ctx.db
      .query("accounts")
      .withIndex("by_organization_updated", (q) =>
        q.eq("organizationId", args.organizationId),
      )
      .paginate(args.paginationOpts);
    return {
      items: page.page.map(serializeAccount),
      nextCursor: page.isDone ? null : page.continueCursor,
      hasMore: !page.isDone,
      sourceRevision: OPERATING_LAYER_SOURCE_REVISION,
    };
  },
});

export const healthSnapshot = internalQuery({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    assertConfiguredOrganization(String(args.organizationId));

    const deal = await ctx.db
      .query("deals")
      .withIndex("by_organization_updated", (q) =>
        q.eq("organizationId", args.organizationId),
      )
      .order("desc")
      .first();
    const dealStage = await ctx.db
      .query("dealStages")
      .withIndex("by_organization_updated", (q) =>
        q.eq("organizationId", args.organizationId),
      )
      .order("desc")
      .first();
    const lead = await ctx.db
      .query("leads")
      .withIndex("by_organization_updated", (q) =>
        q.eq("organizationId", args.organizationId),
      )
      .order("desc")
      .first();
    const account = await ctx.db
      .query("accounts")
      .withIndex("by_organization_updated", (q) =>
        q.eq("organizationId", args.organizationId),
      )
      .order("desc")
      .first();
    const recentOutbox = await ctx.db
      .query("operatingLayerOutbox")
      .withIndex("by_organization_created", (q) =>
        q.eq("organizationId", args.organizationId),
      )
      .order("desc")
      .take(100);

    return {
      enabled: true,
      sourceRevision: OPERATING_LAYER_SOURCE_REVISION,
      organizationId: String(args.organizationId),
      newestAvailable: {
        deals: deal ? { updatedAt: deal.updatedAt } : null,
        dealStages: dealStage ? { updatedAt: dealStage.updatedAt } : null,
        leads: lead ? { updatedAt: lead.updatedAt } : null,
        accounts: account ? { updatedAt: account.updatedAt } : null,
      },
      delivery: {
        lastDeliveredAt:
          recentOutbox.find((item) => item.status === "delivered")?.deliveredAt ?? null,
        pending: recentOutbox.filter((item) => item.status === "pending").length,
        delivering: recentOutbox.filter((item) => item.status === "delivering").length,
        failed: recentOutbox.filter((item) => item.status === "failed").length,
        dead: recentOutbox.filter((item) => item.status === "dead").length,
        sampleWindow: recentOutbox.length,
      },
    };
  },
});

export const markDelivering = internalMutation({
  args: { outboxId: v.id("operatingLayerOutbox"), now: v.number() },
  handler: async (ctx, args) => {
    const row = await ctx.db.get(args.outboxId);
    if (!row || row.status === "delivered" || row.status === "dead") return null;
    if (row.status === "delivering" || row.nextAttemptAt > args.now) return null;
    const attempts = row.attempts + 1;
    await ctx.db.patch(row._id, {
      status: "delivering",
      attempts,
      nextAttemptAt: args.now + 5 * 60 * 1000,
      updatedAt: args.now,
    });
    return { ...row, status: "delivering" as const, attempts };
  },
});

export const recordDelivery = internalMutation({
  args: {
    outboxId: v.id("operatingLayerOutbox"),
    delivered: v.boolean(),
    retryable: v.boolean(),
    responseStatus: v.optional(v.number()),
    error: v.optional(v.string()),
    now: v.number(),
  },
  handler: async (ctx, args) => {
    const row = await ctx.db.get(args.outboxId);
    if (!row || row.status === "delivered") return null;
    if (args.delivered) {
      await ctx.db.patch(row._id, {
        status: "delivered",
        deliveredAt: args.now,
        responseStatus: args.responseStatus,
        lastError: undefined,
        updatedAt: args.now,
      });
      return "delivered" as const;
    }

    const exhausted = row.attempts >= OPERATING_LAYER_MAX_DELIVERY_ATTEMPTS;
    const status = args.retryable && !exhausted ? "failed" : "dead";
    await ctx.db.patch(row._id, {
      status,
      nextAttemptAt:
        status === "failed" ? args.now + retryDelayMs(row.attempts) : args.now,
      responseStatus: args.responseStatus,
      lastError: args.error?.slice(0, 500) ?? "Delivery failed",
      updatedAt: args.now,
    });
    return status;
  },
});

export const sweepDueDeliveries = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const pending = await ctx.db
      .query("operatingLayerOutbox")
      .withIndex("by_status_nextAttempt", (q) =>
        q.eq("status", "pending").lte("nextAttemptAt", now),
      )
      .take(25);
    const failed = await ctx.db
      .query("operatingLayerOutbox")
      .withIndex("by_status_nextAttempt", (q) =>
        q.eq("status", "failed").lte("nextAttemptAt", now),
      )
      .take(25);
    const expiredLeases = await ctx.db
      .query("operatingLayerOutbox")
      .withIndex("by_status_nextAttempt", (q) =>
        q.eq("status", "delivering").lte("nextAttemptAt", now),
      )
      .take(25);

    for (const row of expiredLeases) {
      await ctx.db.patch(row._id, {
        status: "failed",
        lastError: "Delivery lease expired before completion",
        nextAttemptAt: now,
        updatedAt: now,
      });
    }

    const due = [...pending, ...failed, ...expiredLeases];
    for (const row of due) {
      await ctx.scheduler.runAfter(0, deliverRef, { outboxId: row._id });
    }
    return { scheduled: due.length };
  },
});
