import { v } from "convex/values";

import { internalMutation, internalQuery } from "../_generated/server";

/**
 * Email one-time codes for the Plato quotation builder.
 *
 * The quotation builder (a separate app) has no user list of its own. Rather
 * than create a second place where sales people are managed, it asks this
 * system — the one that already owns their accounts — to verify who they are.
 * Deactivating someone here therefore locks them out of quoting too, which is
 * the whole point of linking the two.
 *
 * Codes live here rather than in the quotes app because this is where the
 * identity is: the quotes app never learns whether an address belongs to a
 * real account until a correct code proves it.
 */

/** Codes are short-lived and single-use; attempts are capped. */
export const CODE_TTL_MS = 10 * 60 * 1000;
export const MAX_ATTEMPTS = 5;
export const MAX_CODES_PER_HOUR = 5;

export const findActiveUserByEmail = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", args.email))
      .first();

    // `deletedAt` is this schema's soft delete — a removed rep must not be
    // able to keep issuing quotes.
    if (!user || user.deletedAt !== undefined) return null;

    return {
      id: user._id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organizationId,
    };
  },
});

export const recentCodeCount = internalQuery({
  args: { email: v.string(), since: v.number() },
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("quoteAuthCodes")
      .withIndex("by_email_created", (q) =>
        q.eq("email", args.email).gte("createdAt", args.since),
      )
      .collect();
    return rows.length;
  },
});

export const storeCode = internalMutation({
  args: {
    email: v.string(),
    codeHash: v.string(),
    expiresAt: v.number(),
  },
  handler: async (ctx, args) => {
    // A new code retires any outstanding one, so a forwarded older email
    // cannot still be redeemed.
    const outstanding = await ctx.db
      .query("quoteAuthCodes")
      .withIndex("by_email_created", (q) => q.eq("email", args.email))
      .collect();
    for (const row of outstanding) {
      if (row.consumedAt === undefined) {
        await ctx.db.patch(row._id, { consumedAt: Date.now() });
      }
    }

    await ctx.db.insert("quoteAuthCodes", {
      email: args.email,
      codeHash: args.codeHash,
      expiresAt: args.expiresAt,
      attempts: 0,
      createdAt: Date.now(),
    });
  },
});

/**
 * Redeem a code. Returns the reason on failure so the caller can distinguish
 * "wrong code" from "expired" — the user needs different advice for each — and
 * counts the attempt either way.
 */
export const consumeCode = internalMutation({
  args: { email: v.string(), codeHash: v.string() },
  handler: async (
    ctx,
    args,
  ): Promise<{ ok: boolean; reason?: "no_code" | "expired" | "too_many" | "mismatch" }> => {
    const rows = await ctx.db
      .query("quoteAuthCodes")
      .withIndex("by_email_created", (q) => q.eq("email", args.email))
      .collect();

    const live = rows
      .filter((row) => row.consumedAt === undefined)
      .sort((a, b) => b.createdAt - a.createdAt)[0];

    if (!live) return { ok: false, reason: "no_code" };
    if (live.expiresAt < Date.now()) {
      await ctx.db.patch(live._id, { consumedAt: Date.now() });
      return { ok: false, reason: "expired" };
    }
    if (live.attempts >= MAX_ATTEMPTS) {
      await ctx.db.patch(live._id, { consumedAt: Date.now() });
      return { ok: false, reason: "too_many" };
    }

    if (live.codeHash !== args.codeHash) {
      await ctx.db.patch(live._id, { attempts: live.attempts + 1 });
      return { ok: false, reason: "mismatch" };
    }

    await ctx.db.patch(live._id, { consumedAt: Date.now() });
    return { ok: true };
  },
});
