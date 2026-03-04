import { mutation } from "../_generated/server";

export const migrateOrganizations = mutation({
  args: {},
  handler: async (ctx) => {
    const orgs = await ctx.db.query("organizations").collect();
    let migrated = 0;

    for (const org of orgs) {
      if ((org as any).isLocked === undefined) {
        await ctx.db.patch(org._id, {
          isLocked: false,
        });
        migrated++;
      }
    }

    return { migrated, total: orgs.length };
  },
});
