"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";
import { analytics } from "@/lib/analytics";

const SESSION_STORAGE_KEY = "salesrm_session";
const REFRESH_TOKEN_KEY = "salesrm_refresh_token";

type SessionData = {
  sessionId: string;
  refreshToken: string;
  expiresIn: number;
  createdAt: number;
};

function getStoredSession(): SessionData | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!stored) return null;
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

function storeSession(data: SessionData) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(data));
  localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
}

function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SESSION_STORAGE_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function useSessionId(): Id<"sessions"> | null {
  const session = getStoredSession();
  return (session?.sessionId as Id<"sessions">) ?? null;
}

export function useCurrentUser() {
  const sessionId = useSessionId();
  return useQuery(
    api.auth.queries.me,
    sessionId ? { sessionId } : "skip"
  );
}

export function useSession() {
  const sessionId = useSessionId();
  return useQuery(
    api.auth.queries.getSession,
    sessionId ? { sessionId } : "skip"
  );
}

export function useValidateResetToken(token: string | null) {
  return useQuery(
    api.auth.queries.validateResetToken,
    token ? { token } : "skip"
  );
}

export function useRegister() {
  const registerMutation = useMutation(api.auth.mutations.register);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const register = useCallback(
    async (data: {
      email: string;
      password: string;
      name: string;
      organizationName?: string;
    }) => {
      setIsLoading(true);
      setError(null);
      analytics.auth.signupStarted();
      try {
        const result = await registerMutation(data);
        storeSession({
          sessionId: result.sessionId,
          refreshToken: result.refreshToken,
          expiresIn: result.expiresIn,
          createdAt: Date.now(),
        });
        analytics.auth.signupCompleted(result.user._id, data.organizationName);
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Registration failed";
        setError(message);
        analytics.auth.signupFailed(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [registerMutation]
  );

  return { register, isLoading, error };
}

export function useLogin() {
  const loginMutation = useMutation(api.auth.mutations.login);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(
    async (data: { email: string; password: string }) => {
      setIsLoading(true);
      setError(null);
      analytics.auth.loginStarted();
      try {
        const result = await loginMutation(data);
        storeSession({
          sessionId: result.sessionId,
          refreshToken: result.refreshToken,
          expiresIn: result.expiresIn,
          createdAt: Date.now(),
        });
        analytics.auth.loginCompleted(result.user._id);
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Login failed";
        setError(message);
        analytics.auth.loginFailed(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [loginMutation]
  );

  return { login, isLoading, error };
}

export function useLogout() {
  const logoutMutation = useMutation(api.auth.mutations.logout);
  const [isLoading, setIsLoading] = useState(false);

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      const session = getStoredSession();
      if (session?.sessionId) {
        await logoutMutation({ sessionId: session.sessionId as Id<"sessions"> });
      }
      analytics.auth.logout();
    } catch {
    } finally {
      clearSession();
      setIsLoading(false);
    }
  }, [logoutMutation]);

  return { logout, isLoading };
}

export function useRefreshSession() {
  const refreshMutation = useMutation(api.auth.mutations.refresh);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
      if (!storedRefreshToken) {
        throw new Error("No refresh token");
      }
      const result = await refreshMutation({ refreshToken: storedRefreshToken });
      storeSession({
        sessionId: result.sessionId,
        refreshToken: result.refreshToken,
        expiresIn: result.expiresIn,
        createdAt: Date.now(),
      });
      return result;
    } catch (e) {
      clearSession();
      throw e;
    } finally {
      setIsLoading(false);
    }
  }, [refreshMutation]);

  return { refresh, isLoading };
}

export function useForgotPassword() {
  const forgotMutation = useMutation(api.auth.mutations.forgotPassword);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const forgotPassword = useCallback(
    async (email: string) => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await forgotMutation({ email });
        analytics.auth.passwordResetRequested();
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Request failed";
        setError(message);
        analytics.auth.passwordResetFailed(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [forgotMutation]
  );

  return { forgotPassword, isLoading, error };
}

export function useResetPassword() {
  const resetMutation = useMutation(api.auth.mutations.resetPassword);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetPassword = useCallback(
    async (data: { token: string; password: string; confirmPassword: string }) => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await resetMutation(data);
        analytics.auth.passwordResetCompleted();
        return result;
      } catch (e) {
        const message = e instanceof Error ? e.message : "Reset failed";
        setError(message);
        analytics.auth.passwordResetFailed(message);
        throw e;
      } finally {
        setIsLoading(false);
      }
    },
    [resetMutation]
  );

  return { resetPassword, isLoading, error };
}
