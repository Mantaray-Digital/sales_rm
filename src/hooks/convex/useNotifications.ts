"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";

// `api.notifications.*` resolution through Convex's FilterApi triggers TS2589
// against our 60-table schema. Use direct function references with explicit
// shapes, mirroring the workaround in useAuth.ts.

type NotificationListParams = {
  limit?: number;
  unreadOnly?: boolean;
};

interface NotificationDoc {
  _id: Id<"notifications">;
  _creationTime: number;
  userId: Id<"users">;
  type: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  readAt?: number;
  createdAt: number;
}

const listRef = makeFunctionReference<
  "query",
  NotificationListParams & Record<string, unknown>,
  NotificationDoc[]
>("notifications/queries:list");

const unreadCountRef = makeFunctionReference<
  "query",
  Record<string, never>,
  { count: number }
>("notifications/queries:unreadCount");

const markReadRef = makeFunctionReference<
  "mutation",
  { id: Id<"notifications"> },
  { success: boolean }
>("notifications/mutations:markRead");

const markAllReadRef = makeFunctionReference<
  "mutation",
  Record<string, never>,
  { success: boolean; count: number }
>("notifications/mutations:markAllRead");

const removeRef = makeFunctionReference<
  "mutation",
  { id: Id<"notifications"> },
  { success: boolean }
>("notifications/mutations:remove");

export function useNotifications(params?: NotificationListParams) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(listRef, isAuthenticated ? { ...params } : "skip");
}

export function useUnreadNotificationCount() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(unreadCountRef, isAuthenticated ? {} : "skip");
}

export function useMarkNotificationAsRead() {
  const markMutation = useMutation(markReadRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const markAsRead = useCallback(
    async (id: Id<"notifications">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await markMutation({ id });
      } finally {
        setIsLoading(false);
      }
    },
    [markMutation, isAuthenticated]
  );

  return { markAsRead, isLoading };
}

export function useMarkAllNotificationsAsRead() {
  const markAllMutation = useMutation(markAllReadRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const markAllAsRead = useCallback(async () => {
    if (!isAuthenticated) throw new Error("Not authenticated");
    setIsLoading(true);
    try {
      return await markAllMutation({});
    } finally {
      setIsLoading(false);
    }
  }, [markAllMutation, isAuthenticated]);

  return { markAllAsRead, isLoading };
}

export function useDeleteNotification() {
  const deleteMutation = useMutation(removeRef);
  const { isAuthenticated } = useConvexAuth();
  const [isLoading, setIsLoading] = useState(false);

  const deleteNotification = useCallback(
    async (id: Id<"notifications">) => {
      if (!isAuthenticated) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await deleteMutation({ id });
      } finally {
        setIsLoading(false);
      }
    },
    [deleteMutation, isAuthenticated]
  );

  return { deleteNotification, isLoading };
}
