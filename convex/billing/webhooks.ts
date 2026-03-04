import { internalMutation, internalQuery } from "../_generated/server";
import { v } from "convex/values";
import { Id } from "../_generated/dataModel";

export const getEventById = internalQuery({
  args: { creemEventId: v.string() },
  handler: async (ctx, { creemEventId }) => {
    return await ctx.db
      .query("billingEvents")
      .withIndex("by_creem_event", (q) => q.eq("creemEventId", creemEventId))
      .first();
  },
});

export const logBillingEvent = internalMutation({
  args: {
    creemEventId: v.string(),
    eventType: v.string(),
    payload: v.any(),
    error: v.optional(v.string()),
    organizationId: v.optional(v.id("organizations")),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    await ctx.db.insert("billingEvents", {
      creemEventId: args.creemEventId,
      eventType: args.eventType,
      payload: args.payload,
      error: args.error,
      organizationId: args.organizationId,
      processedAt: now,
      createdAt: now,
    });
  },
});

export const handleCheckoutCompleted = internalMutation({
  args: {
    creemEventId: v.string(),
    eventType: v.string(),
    payload: v.any(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const { payload } = args;

    const metadata = payload.metadata || {};
    const organizationIdStr = metadata.organizationId as string | undefined;
    const customerId = payload.customer?.id;
    const subscriptionData = payload.subscription;
    const productId = payload.product?.id;

    if (!organizationIdStr) {
      console.error("checkout.completed: No organizationId in metadata");
      await ctx.db.insert("billingEvents", {
        creemEventId: args.creemEventId,
        eventType: args.eventType,
        payload: args.payload,
        error: "No organizationId in metadata",
        processedAt: now,
        createdAt: now,
      });
      return;
    }

    const organizationId = organizationIdStr as Id<"organizations">;

    const existingSubscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
      .first();

    if (existingSubscription) {
      await ctx.db.patch(existingSubscription._id, {
        creemCustomerId: customerId,
        creemSubscriptionId: subscriptionData?.id,
        creemProductId: productId,
        status: subscriptionData?.status === "trialing" ? "TRIALING" : "ACTIVE",
        isTrialing: subscriptionData?.status === "trialing",
        seatsIncluded: subscriptionData?.items?.[0]?.units || existingSubscription.seatsIncluded,
        currentPeriodStart: subscriptionData?.current_period_start_date 
          ? new Date(subscriptionData.current_period_start_date).getTime() 
          : undefined,
        currentPeriodEnd: subscriptionData?.current_period_end_date 
          ? new Date(subscriptionData.current_period_end_date).getTime() 
          : undefined,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("subscriptions", {
        organizationId,
        creemCustomerId: customerId,
        creemSubscriptionId: subscriptionData?.id,
        creemProductId: productId,
        status: subscriptionData?.status === "trialing" ? "TRIALING" : "ACTIVE",
        plan: "PRO",
        seatsIncluded: subscriptionData?.items?.[0]?.units || 1,
        seatsUsed: 1,
        isTrialing: subscriptionData?.status === "trialing",
        currentPeriodStart: subscriptionData?.current_period_start_date 
          ? new Date(subscriptionData.current_period_start_date).getTime() 
          : undefined,
        currentPeriodEnd: subscriptionData?.current_period_end_date 
          ? new Date(subscriptionData.current_period_end_date).getTime() 
          : undefined,
        cancelAtPeriodEnd: false,
        createdAt: now,
        updatedAt: now,
      });
    }

    const org = await ctx.db.get(organizationId);
    if (org && "isLocked" in org && org.isLocked) {
      await ctx.db.patch(organizationId, {
        isLocked: false,
        lockedAt: undefined,
        lockReason: undefined,
        updatedAt: now,
      });
    }

    await ctx.db.insert("billingEvents", {
      creemEventId: args.creemEventId,
      eventType: args.eventType,
      payload: args.payload,
      organizationId,
      processedAt: now,
      createdAt: now,
    });
  },
});

export const handleSubscriptionPaid = internalMutation({
  args: {
    creemEventId: v.string(),
    eventType: v.string(),
    payload: v.any(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const { payload } = args;

    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_creem_subscription", (q) => q.eq("creemSubscriptionId", payload.id))
      .first();

    if (subscription) {
      await ctx.db.patch(subscription._id, {
        status: "ACTIVE",
        isTrialing: false,
        trialEndsAt: undefined,
        currentPeriodStart: payload.current_period_start_date 
          ? new Date(payload.current_period_start_date).getTime() 
          : undefined,
        currentPeriodEnd: payload.current_period_end_date 
          ? new Date(payload.current_period_end_date).getTime() 
          : undefined,
        seatsIncluded: payload.items?.[0]?.units || subscription.seatsIncluded,
        updatedAt: now,
      });

      const org = await ctx.db.get(subscription.organizationId);
      if (org && org.isLocked) {
        await ctx.db.patch(subscription.organizationId, {
          isLocked: false,
          lockedAt: undefined,
          lockReason: undefined,
          updatedAt: now,
        });
      }

      await ctx.db.insert("billingEvents", {
        creemEventId: args.creemEventId,
        eventType: args.eventType,
        payload: args.payload,
        organizationId: subscription.organizationId,
        processedAt: now,
        createdAt: now,
      });
    } else {
      await ctx.db.insert("billingEvents", {
        creemEventId: args.creemEventId,
        eventType: args.eventType,
        payload: args.payload,
        error: "Subscription not found",
        processedAt: now,
        createdAt: now,
      });
    }
  },
});

export const handleSubscriptionCanceled = internalMutation({
  args: {
    creemEventId: v.string(),
    eventType: v.string(),
    payload: v.any(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const { payload } = args;

    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_creem_subscription", (q) => q.eq("creemSubscriptionId", payload.id))
      .first();

    if (subscription) {
      await ctx.db.patch(subscription._id, {
        status: "CANCELED",
        cancelAtPeriodEnd: true,
        canceledAt: payload.canceled_at ? new Date(payload.canceled_at).getTime() : now,
        currentPeriodEnd: payload.current_period_end_date 
          ? new Date(payload.current_period_end_date).getTime() 
          : subscription.currentPeriodEnd,
        updatedAt: now,
      });

      await ctx.db.insert("billingEvents", {
        creemEventId: args.creemEventId,
        eventType: args.eventType,
        payload: args.payload,
        organizationId: subscription.organizationId,
        processedAt: now,
        createdAt: now,
      });
    } else {
      await ctx.db.insert("billingEvents", {
        creemEventId: args.creemEventId,
        eventType: args.eventType,
        payload: args.payload,
        error: "Subscription not found",
        processedAt: now,
        createdAt: now,
      });
    }
  },
});

export const handleSubscriptionExpired = internalMutation({
  args: {
    creemEventId: v.string(),
    eventType: v.string(),
    payload: v.any(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const { payload } = args;

    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_creem_subscription", (q) => q.eq("creemSubscriptionId", payload.id))
      .first();

    if (subscription) {
      await ctx.db.patch(subscription._id, {
        status: "EXPIRED",
        plan: "STARTER",
        seatsIncluded: 1,
        updatedAt: now,
      });

      await ctx.db.patch(subscription.organizationId, {
        isLocked: true,
        lockedAt: now,
        lockReason: "Subscription expired",
        updatedAt: now,
      });

      await ctx.db.insert("billingEvents", {
        creemEventId: args.creemEventId,
        eventType: args.eventType,
        payload: args.payload,
        organizationId: subscription.organizationId,
        processedAt: now,
        createdAt: now,
      });
    } else {
      await ctx.db.insert("billingEvents", {
        creemEventId: args.creemEventId,
        eventType: args.eventType,
        payload: args.payload,
        error: "Subscription not found",
        processedAt: now,
        createdAt: now,
      });
    }
  },
});

export const handleTrialStarted = internalMutation({
  args: {
    creemEventId: v.string(),
    eventType: v.string(),
    payload: v.any(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const { payload } = args;

    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_creem_subscription", (q) => q.eq("creemSubscriptionId", payload.id))
      .first();

    if (subscription) {
      await ctx.db.patch(subscription._id, {
        status: "TRIALING",
        isTrialing: true,
        trialEndsAt: payload.current_period_end_date 
          ? new Date(payload.current_period_end_date).getTime() 
          : undefined,
        updatedAt: now,
      });

      await ctx.db.insert("billingEvents", {
        creemEventId: args.creemEventId,
        eventType: args.eventType,
        payload: args.payload,
        organizationId: subscription.organizationId,
        processedAt: now,
        createdAt: now,
      });
    } else {
      await ctx.db.insert("billingEvents", {
        creemEventId: args.creemEventId,
        eventType: args.eventType,
        payload: args.payload,
        error: "Subscription not found",
        processedAt: now,
        createdAt: now,
      });
    }
  },
});

export const handleSubscriptionUpdated = internalMutation({
  args: {
    creemEventId: v.string(),
    eventType: v.string(),
    payload: v.any(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const { payload } = args;

    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_creem_subscription", (q) => q.eq("creemSubscriptionId", payload.id))
      .first();

    if (subscription) {
      const newSeats = payload.items?.[0]?.units;
      
      await ctx.db.patch(subscription._id, {
        seatsIncluded: newSeats ?? subscription.seatsIncluded,
        currentPeriodStart: payload.current_period_start_date 
          ? new Date(payload.current_period_start_date).getTime() 
          : subscription.currentPeriodStart,
        currentPeriodEnd: payload.current_period_end_date 
          ? new Date(payload.current_period_end_date).getTime() 
          : subscription.currentPeriodEnd,
        updatedAt: now,
      });

      await ctx.db.insert("billingEvents", {
        creemEventId: args.creemEventId,
        eventType: args.eventType,
        payload: args.payload,
        organizationId: subscription.organizationId,
        processedAt: now,
        createdAt: now,
      });
    } else {
      await ctx.db.insert("billingEvents", {
        creemEventId: args.creemEventId,
        eventType: args.eventType,
        payload: args.payload,
        error: "Subscription not found",
        processedAt: now,
        createdAt: now,
      });
    }
  },
});

export const handleSubscriptionPaused = internalMutation({
  args: {
    creemEventId: v.string(),
    eventType: v.string(),
    payload: v.any(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const { payload } = args;

    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_creem_subscription", (q) => q.eq("creemSubscriptionId", payload.id))
      .first();

    if (subscription) {
      await ctx.db.patch(subscription._id, {
        status: "CANCELED",
        updatedAt: now,
      });

      await ctx.db.patch(subscription.organizationId, {
        isLocked: true,
        lockedAt: now,
        lockReason: "Subscription paused",
        updatedAt: now,
      });

      await ctx.db.insert("billingEvents", {
        creemEventId: args.creemEventId,
        eventType: args.eventType,
        payload: args.payload,
        organizationId: subscription.organizationId,
        processedAt: now,
        createdAt: now,
      });
    } else {
      await ctx.db.insert("billingEvents", {
        creemEventId: args.creemEventId,
        eventType: args.eventType,
        payload: args.payload,
        error: "Subscription not found",
        processedAt: now,
        createdAt: now,
      });
    }
  },
});
