import { makeFunctionReference } from "convex/server";
import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { internalAction } from "../_generated/server";
import {
  classifyDeliveryFailure,
  signOperatingLayerPayload,
} from "./operatingLayerShared";

interface DeliveryLease {
  payload: string;
}

interface RecordDeliveryArgs extends Record<string, unknown> {
  outboxId: Id<"operatingLayerOutbox">;
  delivered: boolean;
  retryable: boolean;
  responseStatus?: number;
  error?: string;
  now: number;
}

const markDeliveringRef = makeFunctionReference<
  "mutation",
  { outboxId: Id<"operatingLayerOutbox">; now: number },
  DeliveryLease | null
>("integrations/operatingLayer:markDelivering");

const recordDeliveryRef = makeFunctionReference<
  "mutation",
  RecordDeliveryArgs,
  "delivered" | "failed" | "dead" | null
>("integrations/operatingLayer:recordDelivery");

export const deliver = internalAction({
  args: { outboxId: v.id("operatingLayerOutbox") },
  handler: async (ctx, args) => {
    const now = Date.now();
    const row = await ctx.runMutation(markDeliveringRef, {
      outboxId: args.outboxId,
      now,
    });
    if (!row) return { delivered: false, skipped: true };

    const url = process.env.OPERATING_LAYER_WEBHOOK_URL?.trim();
    const secret = process.env.OPERATING_LAYER_WEBHOOK_SECRET?.trim();
    if (!url || !secret) {
      await ctx.runMutation(recordDeliveryRef, {
        outboxId: args.outboxId,
        delivered: false,
        retryable: true,
        error: "Operating Layer webhook URL or secret is not configured",
        now: Date.now(),
      });
      return { delivered: false, skipped: false };
    }

    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = await signOperatingLayerPayload({
      secret,
      timestamp,
      body: row.payload,
    });

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-operating-layer-timestamp": timestamp,
          "x-operating-layer-signature": signature,
        },
        body: row.payload,
      });
      if (response.ok) {
        await ctx.runMutation(recordDeliveryRef, {
          outboxId: args.outboxId,
          delivered: true,
          retryable: false,
          responseStatus: response.status,
          now: Date.now(),
        });
        return { delivered: true, skipped: false };
      }

      const responseText = (await response.text()).slice(0, 500);
      await ctx.runMutation(recordDeliveryRef, {
        outboxId: args.outboxId,
        delivered: false,
        retryable: classifyDeliveryFailure(response.status) === "retry",
        responseStatus: response.status,
        error: responseText || `Operating Layer returned HTTP ${response.status}`,
        now: Date.now(),
      });
      return { delivered: false, skipped: false };
    } catch (error) {
      await ctx.runMutation(recordDeliveryRef, {
        outboxId: args.outboxId,
        delivered: false,
        retryable: true,
        error: error instanceof Error ? error.message : "Network delivery failed",
        now: Date.now(),
      });
      return { delivered: false, skipped: false };
    }
  },
});
