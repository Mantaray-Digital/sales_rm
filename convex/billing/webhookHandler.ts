import { httpAction } from "../_generated/server";
import { internal } from "../_generated/api";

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
  
  return signature === expectedSignature;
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

  const existingEvent = await ctx.runQuery(internal.billing.webhooks.getEventById, {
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
        await ctx.runMutation(internal.billing.webhooks.handleCheckoutCompleted, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      case "subscription.active":
      case "subscription.paid":
        await ctx.runMutation(internal.billing.webhooks.handleSubscriptionPaid, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      case "subscription.canceled":
        await ctx.runMutation(internal.billing.webhooks.handleSubscriptionCanceled, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      case "subscription.expired":
        await ctx.runMutation(internal.billing.webhooks.handleSubscriptionExpired, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      case "subscription.trialing":
        await ctx.runMutation(internal.billing.webhooks.handleTrialStarted, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      case "subscription.update":
        await ctx.runMutation(internal.billing.webhooks.handleSubscriptionUpdated, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      case "subscription.paused":
        await ctx.runMutation(internal.billing.webhooks.handleSubscriptionPaused, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      case "refund.created":
      case "dispute.created":
        await ctx.runMutation(internal.billing.webhooks.logBillingEvent, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
        break;

      default:
        console.log(`Creem webhook: Unknown event type ${event.eventType}`);
        await ctx.runMutation(internal.billing.webhooks.logBillingEvent, {
          creemEventId: event.id,
          eventType: event.eventType,
          payload: event.object,
        });
    }

    return new Response("OK", { status: 200 });
  } catch (error) {
    console.error("Creem webhook: Processing error", error);
    
    await ctx.runMutation(internal.billing.webhooks.logBillingEvent, {
      creemEventId: event.id,
      eventType: event.eventType,
      payload: event.object,
      error: error instanceof Error ? error.message : "Unknown error",
    });

    return new Response("Processing error", { status: 500 });
  }
});
