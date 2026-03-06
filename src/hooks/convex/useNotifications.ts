"use client";

import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";

type NotificationListParams = {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
};

export function useNotifications(params?: NotificationListParams) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.notifications.queries.list,
    isAuthenticated ? { ...params } : "skip"
  );
}

export function useUnreadNotificationCount() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    api.notifications.queries.unreadCount,
    isAuthenticated ? {} : "skip"
  );
}

export function useMarkNotificationAsRead() {
  const markMutation = useMutation(api.notifications.mutations.markRead);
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
  const markAllMutation = useMutation(api.notifications.mutations.markAllRead);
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
  const deleteMutation = useMutation(api.notifications.mutations.remove);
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
