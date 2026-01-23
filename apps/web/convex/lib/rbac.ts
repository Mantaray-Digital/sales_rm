import { Id, Doc } from "../_generated/dataModel";
import { QueryCtx, MutationCtx } from "../_generated/server";

export type UserRole = "ADMIN" | "MANAGER" | "REP";
export type Scope = "own" | "team" | "all";

export interface RBACUser {
  _id: Id<"users">;
  organizationId: Id<"organizations">;
  teamId?: Id<"teams">;
  role: UserRole;
  isOwner: boolean;
}

export interface WhereClause {
  organizationId: Id<"organizations">;
  ownerId?: Id<"users">;
  teamMemberIds?: Id<"users">[];
}

export async function getTeamMemberIds(
  ctx: QueryCtx | MutationCtx,
  organizationId: Id<"organizations">,
  teamId: Id<"teams">
): Promise<Id<"users">[]> {
  const members = await ctx.db
    .query("users")
    .withIndex("by_organization_team", (q) => 
      q.eq("organizationId", organizationId).eq("teamId", teamId)
    )
    .filter((q) => q.eq(q.field("deletedAt"), undefined))
    .collect();
  
  return members.map((m) => m._id);
}

export async function buildWhereClause(
  ctx: QueryCtx | MutationCtx,
  user: RBACUser,
  scope: Scope = "own"
): Promise<WhereClause> {
  const result: WhereClause = {
    organizationId: user.organizationId,
  };

  if (user.role === "ADMIN" || user.isOwner) {
    return result;
  }

  if (user.role === "MANAGER" && (scope === "team" || scope === "all")) {
    if (user.teamId) {
      result.teamMemberIds = await getTeamMemberIds(ctx, user.organizationId, user.teamId);
    } else {
      result.ownerId = user._id;
    }
    return result;
  }

  result.ownerId = user._id;
  return result;
}

export function filterByOwnership<T extends { ownerId: Id<"users"> }>(
  items: T[],
  whereClause: WhereClause
): T[] {
  if (!whereClause.ownerId && !whereClause.teamMemberIds) {
    return items;
  }

  return items.filter((item) => {
    if (whereClause.ownerId) {
      return item.ownerId === whereClause.ownerId;
    }
    if (whereClause.teamMemberIds) {
      return whereClause.teamMemberIds.includes(item.ownerId);
    }
    return true;
  });
}

export function canAccessResource(
  user: RBACUser,
  resourceOwnerId: Id<"users">,
  resourceTeamMemberIds?: Id<"users">[]
): boolean {
  if (user.role === "ADMIN" || user.isOwner) {
    return true;
  }

  if (user.role === "MANAGER" && user.teamId && resourceTeamMemberIds) {
    return resourceTeamMemberIds.includes(resourceOwnerId);
  }

  return user._id === resourceOwnerId;
}
