import { QueryCtx, MutationCtx, ActionCtx } from "../_generated/server";
import { Id, Doc } from "../_generated/dataModel";
import { ConvexError } from "convex/values";

export type UserRole = "ADMIN" | "MANAGER" | "REP";

export interface AuthUser extends Doc<"users"> {
  organization?: Doc<"organizations">;
  customRole?: Doc<"roles"> & { permissions?: Doc<"rolePermissions">[] };
  team?: Doc<"teams">;
}

export interface SessionUser {
  userId: Id<"users">;
  organizationId: Id<"organizations">;
  role: UserRole;
  customRoleId?: Id<"roles">;
  isOwner: boolean;
  teamId?: Id<"teams">;
}

export async function getAuthUser(
  ctx: QueryCtx | MutationCtx,
  sessionId: Id<"sessions">
): Promise<AuthUser | null> {
  const session = await ctx.db.get(sessionId);
  if (!session || session.expiresAt < Date.now()) {
    return null;
  }

  const user = await ctx.db.get(session.userId);
  if (!user || user.deletedAt) {
    return null;
  }

  const organization = await ctx.db.get(user.organizationId);
  
  let customRole = null;
  if (user.customRoleId) {
    customRole = await ctx.db.get(user.customRoleId);
    if (customRole) {
      const permissions = await ctx.db
        .query("rolePermissions")
        .withIndex("by_role", (q) => q.eq("roleId", customRole!._id))
        .collect();
      customRole = { ...customRole, permissions };
    }
  }

  let team = null;
  if (user.teamId) {
    team = await ctx.db.get(user.teamId);
  }

  return {
    ...user,
    organization: organization ?? undefined,
    customRole: customRole ?? undefined,
    team: team ?? undefined,
  };
}

export async function requireAuth(
  ctx: QueryCtx | MutationCtx,
  sessionId: Id<"sessions"> | undefined
): Promise<AuthUser> {
  if (!sessionId) {
    throw new ConvexError("Unauthorized: No session provided");
  }

  const user = await getAuthUser(ctx, sessionId);
  if (!user) {
    throw new ConvexError("Unauthorized: Invalid or expired session");
  }

  return user;
}

export async function requireRole(
  ctx: QueryCtx | MutationCtx,
  sessionId: Id<"sessions"> | undefined,
  allowedRoles: UserRole[]
): Promise<AuthUser> {
  const user = await requireAuth(ctx, sessionId);
  
  if (!allowedRoles.includes(user.role as UserRole)) {
    throw new ConvexError(`Forbidden: Requires one of roles: ${allowedRoles.join(", ")}`);
  }

  return user;
}

export async function requireAdmin(
  ctx: QueryCtx | MutationCtx,
  sessionId: Id<"sessions"> | undefined
): Promise<AuthUser> {
  return requireRole(ctx, sessionId, ["ADMIN"]);
}

export async function requireManagerOrAbove(
  ctx: QueryCtx | MutationCtx,
  sessionId: Id<"sessions"> | undefined
): Promise<AuthUser> {
  return requireRole(ctx, sessionId, ["ADMIN", "MANAGER"]);
}

export type PermissionScope = "own" | "team" | "all";

export interface PermissionCheck {
  hasPermission: boolean;
  scope: PermissionScope | null;
}

export async function checkPermission(
  ctx: QueryCtx | MutationCtx,
  user: AuthUser,
  permission: string
): Promise<PermissionCheck> {
  if (user.isOwner) {
    return { hasPermission: true, scope: "all" };
  }

  if (!user.customRoleId) {
    return { hasPermission: false, scope: null };
  }

  const rolePermission = await ctx.db
    .query("rolePermissions")
    .withIndex("by_role_permission", (q) =>
      q.eq("roleId", user.customRoleId!).eq("permission", permission)
    )
    .first();

  if (!rolePermission) {
    return { hasPermission: false, scope: null };
  }

  return {
    hasPermission: true,
    scope: rolePermission.scope as PermissionScope,
  };
}

export async function requirePermission(
  ctx: QueryCtx | MutationCtx,
  user: AuthUser,
  permission: string
): Promise<PermissionScope> {
  const check = await checkPermission(ctx, user, permission);
  if (!check.hasPermission) {
    throw new ConvexError(`Forbidden: Missing permission '${permission}'`);
  }
  return check.scope!;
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

export async function canAccessResource(
  ctx: QueryCtx | MutationCtx,
  user: AuthUser,
  resourceOwnerId: Id<"users">,
  scope: PermissionScope
): Promise<boolean> {
  if (scope === "all" || user.isOwner) {
    return true;
  }

  if (scope === "own") {
    return user._id === resourceOwnerId;
  }

  if (scope === "team" && user.teamId) {
    const teamMemberIds = await getTeamMemberIds(ctx, user.organizationId, user.teamId);
    return teamMemberIds.includes(resourceOwnerId);
  }

  return user._id === resourceOwnerId;
}
