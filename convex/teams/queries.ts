import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";

export const list = query({
  args: {
    sessionId: v.id("sessions"),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const teams = await ctx.db
      .query("teams")
      .withIndex("by_organization", (q) => q.eq("organizationId", user.organizationId))
      .collect();

    const activeTeams = teams.filter((t) => !t.deletedAt);

    const data = await Promise.all(
      activeTeams.map(async (team) => {
        const manager = await ctx.db.get(team.managerId);
        const members = await ctx.db
          .query("users")
          .withIndex("by_organization_team", (q) =>
            q.eq("organizationId", user.organizationId).eq("teamId", team._id)
          )
          .collect();

        return {
          ...team,
          manager: manager
            ? { id: manager._id, name: manager.name, avatarUrl: manager.avatarUrl }
            : null,
          _count: { members: members.filter((m) => !m.deletedAt).length },
        };
      })
    );

    data.sort((a, b) => a.name.localeCompare(b.name));

    return data;
  },
});

export const getById = query({
  args: {
    sessionId: v.id("sessions"),
    id: v.id("teams"),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const team = await ctx.db.get(args.id);
    if (!team || team.deletedAt || team.organizationId !== user.organizationId) {
      throw new ConvexError("Team not found");
    }

    const manager = await ctx.db.get(team.managerId);

    const members = await ctx.db
      .query("users")
      .withIndex("by_organization_team", (q) =>
        q.eq("organizationId", user.organizationId).eq("teamId", team._id)
      )
      .collect();

    const activeMembers = members.filter((m) => !m.deletedAt);

    const enrichedMembers = await Promise.all(
      activeMembers.map(async (member) => {
        const customRole = member.customRoleId ? await ctx.db.get(member.customRoleId) : null;

        return {
          id: `${team._id}-${member._id}`,
          userId: member._id,
          user: {
            id: member._id,
            name: member.name,
            email: member.email,
            avatarUrl: member.avatarUrl,
            role: member.role,
            customRole: customRole ? { id: customRole._id, name: customRole.name } : null,
          },
          joinedAt: member.createdAt,
        };
      })
    );

    return {
      ...team,
      manager: manager
        ? { id: manager._id, name: manager.name, email: manager.email, avatarUrl: manager.avatarUrl }
        : null,
      members: enrichedMembers,
    };
  },
});

export const getOrganization = query({
  args: {
    sessionId: v.id("sessions"),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const org = await ctx.db.get(user.organizationId);
    return org;
  },
});

export const getUsers = query({
  args: {
    sessionId: v.id("sessions"),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const users = await ctx.db
      .query("users")
      .withIndex("by_organization_deleted", (q) =>
        q.eq("organizationId", user.organizationId).eq("deletedAt", undefined)
      )
      .collect();

    const data = await Promise.all(
      users.map(async (u) => {
        const [customRole, team] = await Promise.all([
          u.customRoleId ? ctx.db.get(u.customRoleId) : null,
          u.teamId ? ctx.db.get(u.teamId) : null,
        ]);

        return {
          id: u._id,
          name: u.name,
          email: u.email,
          role: u.role,
          avatarUrl: u.avatarUrl,
          teamId: u.teamId,
          customRole: customRole ? { id: customRole._id, name: customRole.name } : null,
          team: team ? { id: team._id, name: team.name } : null,
          isOwner: u.isOwner,
          createdAt: u.createdAt,
        };
      })
    );

    data.sort((a, b) => a.name.localeCompare(b.name));

    return data;
  },
});

export const getInvitations = query({
  args: {
    sessionId: v.id("sessions"),
  },
  handler: async (ctx, args) => {
    const session = await ctx.db.get(args.sessionId);
    if (!session || session.expiresAt < Date.now()) {
      throw new ConvexError("Unauthorized");
    }

    const user = await ctx.db.get(session.userId);
    if (!user || user.deletedAt) {
      throw new ConvexError("User not found");
    }

    const invitations = await ctx.db
      .query("invitations")
      .withIndex("by_organization_status", (q) =>
        q.eq("organizationId", user.organizationId).eq("status", "PENDING")
      )
      .collect();

    const data = await Promise.all(
      invitations.map(async (inv) => {
        const invitedBy = await ctx.db.get(inv.invitedById);

        return {
          ...inv,
          invitedBy: invitedBy ? { id: invitedBy._id, name: invitedBy.name } : null,
        };
      })
    );

    data.sort((a, b) => b.createdAt - a.createdAt);

    return data;
  },
});
