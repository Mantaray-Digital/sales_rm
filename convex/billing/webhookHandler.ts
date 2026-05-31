import { httpAction } from "../_generated/server";
import { makeFunctionReference } from "convex/server";
import type { Doc } from "../_generated/dataModel";

// Use makeFunctionReference to avoid TS2589 "excessively deep" error caused by
// FilterApi recursively traversing 59 tables when resolving `internal.*` types.
const getEventByIdRef = makeFunctionReference<
  "query",
  { creemEventId: string },
  Doc<"billingEvents"> | null
>("billing/webhooks:getEventById");

const handleCheckoutCompletedRef = makeFunctionReference<
  "mutation",
  { creemEventId: string; eventType: string; payload: unknown }
>("billing/webhooks:handleCheckoutCompleted");

const handleSubscriptionPaidRef = makeFunctionReference<
  "mutation",
  { creemEventId: string; eventType: string; payload: unknown }
>("billing/webhooks:handleSubscriptionPaid");

const handleSubscriptionCanceledRef = makeFunctionReference<
  "mutation",
  { creemEventId: string; eventType: string; payload: unknown }
>("billing/webhooks:handleSubscriptionCanceled");

const handleSubscriptionExpiredRef = makeFunctionReference<
  "mutation",
  { creemEventId: string; eventType: string; payload: unknown }
>("billing/webhooks:handleSubscriptionExpired");

const handleTrialStartedRef = makeFunctionReference<
  "mutation",
  { creemEventId: string; eventType: string; payload: unknown }
>("billing/webhooks:handleTrialStarted");

const handleSubscriptionUpdatedRef = makeFunctionReference<
  "mutation",
  { creemEventId: string; eventType: string; payload: unknown }
>("billing/webhooks:handleSubscriptionUpdated");

const handleSubscriptionPausedRef = makeFunctionReference<
  "mutation",
  { creemEventId: string; eventType: string; payload: unknown }
>("billing/webhooks:handleSubscriptionPaused");

const logBillingEventRef = makeFunctionReference<
  "mutation",
  { creemEventId: string; eventType: string; payload: unknown; error?: string; organizationId?: string }
>("billing/webhooks:logBillingEvent");

// Constant-time string comparison to avoid leaking signature bytes via timing.
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

async function verifyCreemSignature(payload: string, signature: string, secret: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const messageData = encoder.encode(payload);

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signatureBuffer = await crypto.subtle.sign("HMAC", cryptoKey, messageData);
  const signatureArray = Array.from(new Uint8Array(signatureBuffer));
  const expectedSignature = signatureArray.map(b => b.toString(16).padStart(2, "0")).join("");

  return timingSafeEqual(signature, expectedSignature);
}

export const creemWebhook = httpAction(async (ctx, request) => {
  const signature = request.headers.get("creem-signature");
  if (!signature) {
    console.error("Creem webhook: Missing signature");
    return new Response("Missing signature", { status: 401 });
  }

  const body = await request.text();
  
  const webhookSecret = process.env.CREEM_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("Creem webhook: CREEM_WEBHOOK_SECRET not configured");
    return new Response("Webhook secret not configured", { status: 500 });
  }

  if (!(await verifyCreemSignature(body, signature, webhookSecret))) {
    console.error("Creem webhook: Invalid signature");
    return new Response("Invalid signature", { status: 401 });
  }

  let event;
  try {
    event = JSON.parse(body);
  } catch (e) {
    console.error("Creem webhook: Invalid JSON payload", e);
    return new Response("Invalid JSON", { status: 400 });
  }

  const existingEvent = await ctx.runQuery(getEventByIdRef, {
    creemEventId: event.id,
  });

  if (existingEvent) {
    console.log(`Creem webhook: Event ${event.id} already processed`);
    return new Response("Already processed", { status: 200 });
  }

  try {
    console.log(`Creem webhook: Processing ${event.eventType}`, { eventId: event.id });

    switch (event.eventType) {
      case "checkout.completed":
        await ctx.runMutation(handleCheckoutCompletedRef, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      case "subscription.active":
      case "subscription.paid":
        await ctx.runMutation(handleSubscriptionPaidRef, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      case "subscription.canceled":
        await ctx.runMutation(handleSubscriptionCanceledRef, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      case "subscription.expired":
        await ctx.runMutation(handleSubscriptionExpiredRef, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      case "subscription.trialing":
        await ctx.runMutation(handleTrialStartedRef, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      case "subscription.update":
        await ctx.runMutation(handleSubscriptionUpdatedRef, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      case "subscription.paused":
        await ctx.runMutation(handleSubscriptionPausedRef, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      case "refund.created":
      case "dispute.created":
        await ctx.runMutation(logBillingEventRef, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      default:
        console.log(`Creem webhook: Unknown event type ${event.eventType}`);
        await ctx.runMutation(logBillingEventRef, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
    }

    return new Response("OK", { status: 200 });
  } catch (error) {
    console.error("Creem webhook: Processing error", error);
    
    await ctx.runMutation(logBillingEventRef, {
      creemEventId: event.id,
      eventType: event.eventType,
      payload: event.object,
      error: error instanceof Error ? error.message : "Unknown error",
    });

    return new Response("Processing error", { status: 500 });
  }
});
