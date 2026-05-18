"use client";

import { useQuery, useConvexAuth } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";

// `api.teams.queries.getUsers` resolution through Convex's FilterApi triggers
// TS2589 against our 60-table schema. Use a direct function reference with an
// explicit shape, mirroring the workaround in useAuth.ts.

export interface OrgUserListItem {
  id: Id<"users">;
  name: string;
  email: string;
  role: "ADMIN" | "MANAGER" | "REP";
  avatarUrl?: string;
  teamId?: Id<"teams">;
  customRole: { id: Id<"roles">; name: string } | null;
  team: { id: Id<"teams">; name: string } | null;
  isOwner?: boolean;
  createdAt: number;
}

const getUsersRef = makeFunctionReference<
  "query",
  Record<string, never>,
  OrgUserListItem[]
>("teams/queries:getUsers");

export function useUsers() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(getUsersRef, isAuthenticated ? {} : "skip");
}
