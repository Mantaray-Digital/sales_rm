"use client";

import { useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";

export function useUsers() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.teams.queries.getUsers,
    isAuthenticated ? {} : "skip"
  );
}
