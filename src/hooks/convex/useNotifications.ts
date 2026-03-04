"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useSessionId } from "./useAuth";
import { useCallback, useState } from "react";

type NotificationListParams = {
  page?: number;
  limit?: number;
  unreadOnly?: boolean;
};

export function useNotifications(params?: NotificationListParams) {
  const sessionId = useSessionId();
  return useQuery(
    api.notifications.queries.list,
    sessionId ? { sessionId, ...params } : "skip"
  );
}

export function useUnreadNotificationCount() {
  const sessionId = useSessionId();
  return useQuery(
    api.notifications.queries.unreadCount,
    sessionId ? { sessionId } : "skip"
  );
}

export function useMarkNotificationAsRead() {
  const markMutation = useMutation(api.notifications.mutations.markRead);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const markAsRead = useCallback(
    async (id: Id<"notifications">) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await markMutation({ sessionId, id });
      } finally {
        setIsLoading(false);
      }
    },
    [markMutation, sessionId]
  );

  return { markAsRead, isLoading };
}

export function useMarkAllNotificationsAsRead() {
  const markAllMutation = useMutation(api.notifications.mutations.markAllRead);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const markAllAsRead = useCallback(async () => {
    if (!sessionId) throw new Error("Not authenticated");
    setIsLoading(true);
    try {
      return await markAllMutation({ sessionId });
    } finally {
      setIsLoading(false);
    }
  }, [markAllMutation, sessionId]);

  return { markAllAsRead, isLoading };
}

export function useDeleteNotification() {
  const deleteMutation = useMutation(api.notifications.mutations.remove);
  const sessionId = useSessionId();
  const [isLoading, setIsLoading] = useState(false);

  const deleteNotification = useCallback(
    async (id: Id<"notifications">) => {
      if (!sessionId) throw new Error("Not authenticated");
      setIsLoading(true);
      try {
        return await deleteMutation({ sessionId, id });
      } finally {
        setIsLoading(false);
      }
    },
    [deleteMutation, sessionId]
  );

  return { deleteNotification, isLoading };
}
