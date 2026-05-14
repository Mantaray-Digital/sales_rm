import { internalMutation } from "../_generated/server";
import { v } from "convex/values";

/**
 * Backfill ownerName, ownerAvatarUrl, and contactName on deals.
 *
 * These fields were added to avoid N+1 db.get fan-out on pipeline reads.
 * Existing deals predate the denormalization — this populates them in
 * batches so admins can run repeatedly until everything is filled.
 *
 * Run via convex CLI:
 *   npx convex run migrations:backfillDealDenormalized --batchSize 200
 */
export const run = internalMutation({
  args: {
    batchSize: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const batchSize = args.batchSize ?? 200;

    const deals = await ctx.db
      .query("deals")
      .filter((q) => q.eq(q.field("ownerName"), undefined))
      .take(batchSize);

    const userCache = new Map<string, { name: string; avatarUrl?: string } | null>();
    const contactCache = new Map<string, { name: string } | null>();

    let patched = 0;

    for (const deal of deals) {
      const ownerKey = deal.ownerId as unknown as string;
      let owner = userCache.get(ownerKey);
      if (owner === undefined) {
        const fetched = await ctx.db.get(deal.ownerId);
        owner = fetched
          ? { name: fetched.name, avatarUrl: fetched.avatarUrl }
          : null;
        userCache.set(ownerKey, owner);
      }

      let contactName: string | undefined;
      if (deal.contactId) {
        const contactKey = deal.contactId as unknown as string;
        let contact = contactCache.get(contactKey);
        if (contact === undefined) {
          const fetched = await ctx.db.get(deal.contactId);
          contact = fetched ? { name: fetched.name } : null;
          contactCache.set(contactKey, contact);
        }
        contactName = contact?.name;
      }

      await ctx.db.patch(deal._id, {
        ownerName: owner?.name,
        ownerAvatarUrl: owner?.avatarUrl,
        contactName,
      });
      patched++;
    }

    return {
      patched,
      done: deals.length < batchSize,
    };
  },
});
