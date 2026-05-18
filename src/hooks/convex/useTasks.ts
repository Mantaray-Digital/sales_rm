"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";
import { analytics } from "@/lib/analytics";

// `api.tasks.*` resolution through Convex's FilterApi triggers TS2589 against
// our 60-table schema. Use direct function references with explicit shapes,
// mirroring the workaround in useAuth.ts.

type TaskStatus = "TODO" | "IN_PROGRESS" | "COMPLETED";
type Priority = "HIGH" | "MEDIUM" | "LOW";

export interface TaskDoc {
  _id: Id<"tasks">;
  _creationTime: number;
  organizationId: Id<"organizations">;
  title: string;
  description?: string;
  status: TaskStatus;
  priority?: Priority;
  dueDate?: number;
  completedAt?: number;
  snoozedUntil?: number;
  assigneeId?: Id<"users">;
  contactId?: Id<"contacts">;
  accountId?: Id<"accounts">;
  dealId?: Id<"deals">;
  leadId?: Id<"leads">;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

interface UserLite {
  id: Id<"users">;
  name: string;
  avatarUrl?: string;
}

export interface TaskEnriched extends TaskDoc {
  assignee: UserLite | null;
  contact: { id: Id<"contacts">; name: string } | null;
  account: { id: Id<"accounts">; name: string } | null;
  deal: { id: Id<"deals">; name: string } | null;
}

interface TaskListResult {
  data: TaskEnriched[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

interface TaskStats {
  total: number;
  overdue: number;
  dueToday: number;
  upcoming: number;
  highPriority: number;
  completed: number;
  badgeCount: number;
}

type TaskListParams = {
  page?: number;
  limit?: number;
  status?: TaskStatus;
  priority?: Priority;
  contactId?: Id<"contacts">;
  dealId?: Id<"deals">;
  leadId?: Id<"leads">;
  assigneeId?: Id<"users">;
} & Record<string, unknown>;

type MyTasksParams = { status?: TaskStatus; priority?: Priority } & Record<string, unknown>;

type CreateTaskData = {
  title: string;
  description?: string;
  priority?: Priority;
  dueDate?: number;
  contactId?: Id<"contacts">;
  dealId?: Id<"deals">;
  accountId?: Id<"accounts">;
  assigneeId?: Id<"users">;
} & Record<string, unknown>;

type UpdateTaskData = Partial<CreateTaskData> & { status?: TaskStatus };

const listRef = makeFunctionReference<"query", TaskListParams, TaskListResult>(
  "tasks/queries:list"
);
const getByIdRef = makeFunctionReference<"query", { id: Id<"tasks"> }, TaskEnriched>(
  "tasks/queries:getById"
);
const myTasksRef = makeFunctionReference<"query", MyTasksParams, TaskEnriched[]>(
  "tasks/queries:myTasks"
);
const statsRef = makeFunctionReference<"query", Record<string, never>, TaskStats>(
  "tasks/queries:stats"
);

const createRef = makeFunctionReference<"mutation", CreateTaskData, Id<"tasks">>(
  "tasks/mutations:create"
);
const updateRef = makeFunctionReference<
  "mutation",
  UpdateTaskData & { id: Id<"tasks"> },
  Id<"tasks">
>("tasks/mutations:update");
const removeRef = makeFunctionReference<"mutation", { id: Id<"tasks"> }, { success: boolean }>(
  "tasks/mutations:remove"
);
const completeRef = makeFunctionReference<
  "mutation",
  { id: Id<"tasks"> },
  { success: boolean }
>("tasks/mutations:complete");
const snoozeRef = makeFunctionReference<
  "mutation",
  { id: Id<"tasks">; until: number },
  { success: boolean }
>("tasks/mutations:snooze");

export function useTasks(params?: TaskListParams) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(listRef, isAuthenticated ? { ...params } : "skip");
}

export function useTask(id: Id<"tasks"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(getByIdRef, isAuthenticated && id ? { id } : "skip");
}

export function useMyTasks(params?: MyTasksParams) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(myTasksRef, isAuthenticated ? { ...params } : "skip");
}

export function useLeadTasks(leadId: Id<"leads"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(listRef, isAuthenticated && leadId ? { leadId } : "skip");
}

export function useCreateTask() {
  const createMutation = useMutation(createRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createTask = useCallback(
    async (data: CreateTaskData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await createMutation(data);
        analytics.tasks.created(result, data.priority);
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Failed to create task";
        setError(message);
        analytics.tasks.createFailed(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [createMutation, isAuthenticated]
  );

  return { createTask, isLoading, error };
}

export function useUpdateTask() {
  const updateMutation = useMutation(updateRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const updateTask = useCallback(
    async (id: Id<"tasks">, data: UpdateTaskData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await updateMutation({ id, ...data });
      } finally {
        setIsLoading(false);
      }
    },
    [updateMutation, isAuthenticated]
  );

  return { updateTask, isLoading };
}

export function useDeleteTask() {
  const deleteMutation = useMutation(removeRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const deleteTask = useCallback(
    async (id: Id<"tasks">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await deleteMutation({ id });
        analytics.tasks.deleted(id);
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [deleteMutation, isAuthenticated]
  );

  return { deleteTask, isLoading };
}

export function useCompleteTask() {
  const completeMutation = useMutation(completeRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const completeTask = useCallback(
    async (id: Id<"tasks">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        const result = await completeMutation({ id });
        analytics.tasks.completed(id);
        return result;
      } finally {
        setIsLoading(false);
      }
    },
    [completeMutation, isAuthenticated]
  );

  return { completeTask, isLoading };
}

export function useTaskStats() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(statsRef, isAuthenticated ? {} : "skip");
}

export function useSnoozeTask() {
  const snoozeMutation = useMutation(snoozeRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const snoozeTask = useCallback(
    async (id: Id<"tasks">, until: number) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await snoozeMutation({ id, until });
      } finally {
        setIsLoading(false);
      }
    },
    [snoozeMutation, isAuthenticated]
  );

  return { snoozeTask, isLoading };
}
