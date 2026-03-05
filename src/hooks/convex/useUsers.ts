"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useSessionId } from "./useAuth";

export function useUsers() {
  const sessionId = useSessionId();
  return useQuery(
    api.teams.queries.getUsers,
    sessionId ? { sessionId } : "skip"
  );
}
