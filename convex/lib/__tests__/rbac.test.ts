/// <reference types="vite/client" />
import { describe, it, expect } from "vitest";
import type { Id } from "../../_generated/dataModel";
import { buildWhereClause, filterByOwnership, canAccessResource, type RBACUser } from "../rbac";

// Helper to mint fake typed ids for pure-logic tests.
const uid = (s: string) => s as unknown as Id<"users">;
const oid = (s: string) => s as unknown as Id<"organizations">;
const tid = (s: string) => s as unknown as Id<"teams">;

const ORG = oid("org_1");

const admin: RBACUser = { _id: uid("u_admin"), organizationId: ORG, role: "ADMIN", isOwner: false };
const owner: RBACUser = { _id: uid("u_owner"), organizationId: ORG, role: "REP", isOwner: true };
const rep: RBACUser = { _id: uid("u_rep"), organizationId: ORG, role: "REP", isOwner: false };
const manager: RBACUser = {
  _id: uid("u_mgr"),
  organizationId: ORG,
  role: "MANAGER",
  isOwner: false,
  teamId: tid("t_1"),
};

// buildWhereClause only touches ctx for the MANAGER+team path; the ADMIN/owner
// and REP paths return synchronously, so a throwing stub proves they don't query.
const noDbCtx = {
  db: {
    query() {
      throw new Error("buildWhereClause should not query the DB on this path");
    },
  },
} as never;

describe("buildWhereClause", () => {
  it("ADMIN sees the whole org (no owner/team filter)", async () => {
    const where = await buildWhereClause(noDbCtx, admin);
    expect(where).toEqual({ organizationId: ORG });
  });

  it("org owner sees the whole org", async () => {
    const where = await buildWhereClause(noDbCtx, owner);
    expect(where).toEqual({ organizationId: ORG });
  });

  it("REP is scoped to their own records", async () => {
    const where = await buildWhereClause(noDbCtx, rep, "own");
    expect(where).toEqual({ organizationId: ORG, ownerId: rep._id });
  });

  it("MANAGER without a team falls back to own records", async () => {
    const teamlessManager: RBACUser = { ...manager, teamId: undefined };
    const where = await buildWhereClause(noDbCtx, teamlessManager, "team");
    expect(where).toEqual({ organizationId: ORG, ownerId: teamlessManager._id });
  });
});

describe("filterByOwnership", () => {
  const items = [
    { ownerId: uid("u_rep"), name: "mine" },
    { ownerId: uid("u_other"), name: "theirs" },
  ];

  it("returns all items when no ownership filter is set (admin clause)", () => {
    expect(filterByOwnership(items, { organizationId: ORG })).toHaveLength(2);
  });

  it("keeps only owned items when ownerId is set", () => {
    const result = filterByOwnership(items, { organizationId: ORG, ownerId: uid("u_rep") });
    expect(result).toEqual([{ ownerId: uid("u_rep"), name: "mine" }]);
  });

  it("keeps team-member items when teamMemberIds is set", () => {
    const result = filterByOwnership(items, {
      organizationId: ORG,
      teamMemberIds: [uid("u_other")],
    });
    expect(result).toEqual([{ ownerId: uid("u_other"), name: "theirs" }]);
  });
});

describe("canAccessResource", () => {
  it("ADMIN and owner can access any resource", () => {
    expect(canAccessResource(admin, uid("u_anyone"))).toBe(true);
    expect(canAccessResource(owner, uid("u_anyone"))).toBe(true);
  });

  it("REP can access only their own resource", () => {
    expect(canAccessResource(rep, rep._id)).toBe(true);
    expect(canAccessResource(rep, uid("u_other"))).toBe(false);
  });

  it("MANAGER can access resources owned by team members", () => {
    expect(canAccessResource(manager, uid("u_member"), [uid("u_member")])).toBe(true);
    expect(canAccessResource(manager, uid("u_outsider"), [uid("u_member")])).toBe(false);
  });

  it("MANAGER without team-member context falls back to own-only", () => {
    expect(canAccessResource(manager, manager._id)).toBe(true);
    expect(canAccessResource(manager, uid("u_other"))).toBe(false);
  });
});
