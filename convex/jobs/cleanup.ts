import { internalMutation } from "../_generated/server";

export const expiredSessions = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    const expiredSessions = await ctx.db
      .query("sessions")
      .withIndex("by_expires", (q) => q.lt("expiresAt", now))
      .take(100);

    let deleted = 0;

    for (const session of expiredSessions) {
      await ctx.db.delete(session._id);
      deleted++;
    }

    return { deleted };
  },
});

export const expiredInvitations = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    const pendingInvitations = await ctx.db
      .query("invitations")
      .filter((q) =>
        q.and(
          q.eq(q.field("status"), "PENDING"),
          q.lt(q.field("expiresAt"), now)
        )
      )
      .take(100);

    let expired = 0;

    for (const invitation of pendingInvitations) {
      await ctx.db.patch(invitation._id, {
        status: "EXPIRED",
        updatedAt: now,
      });
      expired++;
    }

    return { expired };
  },
});

export const expiredPasswordResets = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    const expiredResets = await ctx.db
      .query("passwordResets")
      .withIndex("by_expires", (q) => q.lt("expiresAt", now))
      .filter((q) => q.eq(q.field("usedAt"), undefined))
      .take(100);

    let deleted = 0;

    for (const reset of expiredResets) {
      await ctx.db.delete(reset._id);
      deleted++;
    }

    return { deleted };
  },
});
