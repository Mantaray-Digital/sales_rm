import { QueryCtx, MutationCtx } from "../_generated/server";
import { Id } from "../_generated/dataModel";
import { ConvexError } from "convex/values";

type ResourceType = "contacts" | "deals" | "pipelines" | "leadLists" | "forms" | "emailSequences" | "users";

const RESOURCE_TO_LIMIT_KEY: Record<ResourceType, string> = {
  contacts: "maxContacts",
  deals: "maxDeals",
  pipelines: "maxPipelines",
  leadLists: "maxLeadLists",
  forms: "maxForms",
  emailSequences: "maxEmailSequences",
  users: "maxSeats",
};

export async function checkResourceLimit(
  ctx: QueryCtx | MutationCtx,
  organizationId: Id<"organizations">,
  resource: ResourceType
): Promise<void> {
  const subscription = await ctx.db
    .query("subscriptions")
    .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
    .first();

  if (!subscription) {
    throw new ConvexError(`No subscription found. Please set up billing to add ${resource}.`);
  }

  const planLimits = await ctx.db
    .query("planLimits")
    .withIndex("by_plan", (q) => q.eq("plan", subscription.plan))
    .first();

  const limitKey = RESOURCE_TO_LIMIT_KEY[resource];
  let limit: number;

  if (planLimits) {
    switch (limitKey) {
      case "maxContacts": limit = planLimits.maxContacts; break;
      case "maxDeals": limit = planLimits.maxDeals; break;
      case "maxPipelines": limit = planLimits.maxPipelines; break;
      case "maxLeadLists": limit = planLimits.maxLeadLists; break;
      case "maxForms": limit = planLimits.maxForms; break;
      case "maxEmailSequences": limit = planLimits.maxEmailSequences; break;
      case "maxSeats": limit = planLimits.maxSeats; break;
      default: limit = -1;
    }
  } else {
    limit = -1;
  }

  if (limit === -1) {
    return;
  }

  let currentCount = 0;

  switch (resource) {
    case "contacts":
      currentCount = (await ctx.db
        .query("contacts")
        .withIndex("by_organization_deleted", (q) => 
          q.eq("organizationId", organizationId).eq("deletedAt", undefined)
        )
        .collect()).length;
      break;

    case "deals":
      currentCount = (await ctx.db
        .query("deals")
        .withIndex("by_organization_deleted", (q) => 
          q.eq("organizationId", organizationId).eq("deletedAt", undefined)
        )
        .collect()).length;
      break;

    case "users":
      currentCount = (await ctx.db
        .query("users")
        .withIndex("by_organization_deleted", (q) => 
          q.eq("organizationId", organizationId).eq("deletedAt", undefined)
        )
        .collect()).length;
      break;

    case "leadLists":
      currentCount = (await ctx.db
        .query("leadLists")
        .withIndex("by_organization_deleted", (q) => 
          q.eq("organizationId", organizationId).eq("deletedAt", undefined)
        )
        .collect()).length;
      break;

    case "forms":
      currentCount = (await ctx.db
        .query("forms")
        .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
        .collect()).length;
      break;

    case "pipelines":
      currentCount = (await ctx.db
        .query("pipelines")
        .withIndex("by_organization_deleted", (q) =>
          q.eq("organizationId", organizationId).eq("deletedAt", undefined)
        )
        .collect()).length;
      break;

    case "emailSequences":
      currentCount = (await ctx.db
        .query("emailSequences")
        .withIndex("by_organization", (q) => q.eq("organizationId", organizationId))
        .collect()).length;
      break;

    default:
      return;
  }

  if (currentCount >= limit) {
    const resourceName = resource === "users" ? "team members" : resource;
    throw new ConvexError(
      `You've reached your ${resourceName} limit (${currentCount}/${limit}). Please upgrade your plan to add more.`
    );
  }
}

export async function checkOrgNotLocked(
  ctx: QueryCtx | MutationCtx,
  organizationId: Id<"organizations">
): Promise<void> {
  const org = await ctx.db.get(organizationId);
  if (!org) {
    throw new ConvexError("Organization not found");
  }
  
  if (org.isLocked) {
    throw new ConvexError(
      "Your account is locked. Please update your subscription to continue."
    );
  }
}
