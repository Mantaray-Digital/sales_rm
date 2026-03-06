"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";
import { analytics } from "@/lib/analytics";

type TaskStatus = "TODO" | "IN_PROGRESS" | "COMPLETED";
type Priority = "HIGH" | "MEDIUM" | "LOW";

type TaskListParams = {
  page?: number;
  limit?: number;
  status?: TaskStatus;
  priority?: Priority;
  contactId?: Id<"contacts">;
  dealId?: Id<"deals">;
  assigneeId?: Id<"users">;
};

export function useTasks(params?: TaskListParams) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.tasks.queries.list,
    isAuthenticated ? { ...params } : "skip"
  );
}

export function useTask(id: Id<"tasks"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.tasks.queries.getById,
    isAuthenticated && id ? { id } : "skip"
  );
}

export function useMyTasks(params?: { status?: TaskStatus; priority?: Priority }) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.tasks.queries.myTasks,
    isAuthenticated ? { ...params } : "skip"
  );
}

export function useLeadTasks(leadId: Id<"leads"> | null) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.tasks.queries.list,
    isAuthenticated && leadId ? { leadId } : "skip"
  );
}

type CreateTaskData = {
  title: string;
  description?: string;
  priority?: Priority;
  dueDate?: number;
  contactId?: Id<"contacts">;
  dealId?: Id<"deals">;
  accountId?: Id<"accounts">;
  assigneeId?: Id<"users">;
};

export function useCreateTask() {
  const createMutation = useMutation(api.tasks.mutations.create);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createTask = useCallback(
    async (data: CreateTaskData) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      setError(null);
      try {
        const result = await createMutation({ ...data });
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

type UpdateTaskData = Partial<CreateTaskData> & { status?: TaskStatus };

export function useUpdateTask() {
  const updateMutation = useMutation(api.tasks.mutations.update);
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
  const deleteMutation = useMutation(api.tasks.mutations.remove);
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
  const completeMutation = useMutation(api.tasks.mutations.complete);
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
  return useQuery(
    api.tasks.queries.stats,
    isAuthenticated ? {} : "skip"
  );
}

export function useSnoozeTask() {
  const snoozeMutation = useMutation(api.tasks.mutations.snooze);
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
