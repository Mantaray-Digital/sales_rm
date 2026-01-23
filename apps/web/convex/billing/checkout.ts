"use node";

import { action } from "../_generated/server";
import { v } from "convex/values";

const CREEM_API_KEY = process.env.CREEM_API_KEY;
const CREEM_TEST_MODE = process.env.CREEM_TEST_MODE !== "false";
const BASE_URL = CREEM_TEST_MODE ? "https://test-api.creem.io" : "https://api.creem.io";

export const createCheckoutSession = action({
  args: {
    organizationId: v.id("organizations"),
    productId: v.string(),
    seats: v.number(),
    successUrl: v.string(),
    cancelUrl: v.optional(v.string()),
    customerEmail: v.optional(v.string()),
    customerName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (!CREEM_API_KEY) {
      throw new Error("CREEM_API_KEY not configured");
    }

    const response = await fetch(`${BASE_URL}/v1/checkouts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": CREEM_API_KEY,
      },
      body: JSON.stringify({
        product_id: args.productId,
        units: args.seats,
        success_url: args.successUrl,
        metadata: {
          organizationId: args.organizationId,
        },
        customer: args.customerEmail ? {
          email: args.customerEmail,
        } : undefined,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Creem checkout error:", response.status, errorText);
      console.error("Request body was:", JSON.stringify({
        product_id: args.productId,
        units: args.seats,
        success_url: args.successUrl,
      }));
      throw new Error(`Failed to create checkout session: ${response.status} - ${errorText}`);
    }

    const data = await response.json();

    return {
      checkoutUrl: data.checkout_url,
      checkoutId: data.id,
    };
  },
});

export const createPortalSession = action({
  args: {
    customerId: v.string(),
    returnUrl: v.string(),
  },
  handler: async (ctx, args) => {
    if (!CREEM_API_KEY) {
      throw new Error("CREEM_API_KEY not configured");
    }

    const response = await fetch(`${BASE_URL}/v1/customers/billing`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": CREEM_API_KEY,
      },
      body: JSON.stringify({
        customer_id: args.customerId,
        return_url: args.returnUrl,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("Creem portal error:", response.status, error);
      throw new Error(`Failed to create portal session: ${response.status}`);
    }

    const data = await response.json();

    return {
      portalUrl: data.url,
    };
  },
});

export const updateSubscriptionSeats = action({
  args: {
    subscriptionId: v.string(),
    itemId: v.string(),
    priceId: v.string(),
    newSeats: v.number(),
  },
  handler: async (ctx, args) => {
    if (!CREEM_API_KEY) {
      throw new Error("CREEM_API_KEY not configured");
    }

    const response = await fetch(`${BASE_URL}/v1/subscriptions/${args.subscriptionId}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": CREEM_API_KEY,
      },
      body: JSON.stringify({
        items: [
          {
            id: args.itemId,
            price_id: args.priceId,
            units: args.newSeats,
          },
        ],
        update_behavior: "proration-charge",
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("Creem update subscription error:", response.status, error);
      throw new Error(`Failed to update subscription: ${response.status}`);
    }

    const data = await response.json();

    return {
      subscriptionId: data.id,
      newSeats: args.newSeats,
    };
  },
});

export const cancelSubscription = action({
  args: {
    subscriptionId: v.string(),
  },
  handler: async (ctx, args) => {
    if (!CREEM_API_KEY) {
      throw new Error("CREEM_API_KEY not configured");
    }

    const response = await fetch(`${BASE_URL}/v1/subscriptions/${args.subscriptionId}/cancel`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": CREEM_API_KEY,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("Creem cancel subscription error:", response.status, error);
      throw new Error(`Failed to cancel subscription: ${response.status}`);
    }

    return { success: true };
  },
});

export const getSubscriptionDetails = action({
  args: {
    subscriptionId: v.string(),
  },
  handler: async (ctx, args) => {
    if (!CREEM_API_KEY) {
      throw new Error("CREEM_API_KEY not configured");
    }

    const response = await fetch(`${BASE_URL}/v1/subscriptions?subscription_id=${args.subscriptionId}`, {
      method: "GET",
      headers: {
        "x-api-key": CREEM_API_KEY,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("Creem get subscription error:", response.status, error);
      throw new Error(`Failed to get subscription: ${response.status}`);
    }

    return await response.json();
  },
});
