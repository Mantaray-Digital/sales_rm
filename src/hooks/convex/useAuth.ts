"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useEffect, useRef, useState } from "react";
import { analytics } from "@/lib/analytics";

const SESSION_STORAGE_KEY = "salesrm_session";
const REFRESH_TOKEN_KEY = "salesrm_refresh_token";
const SESSION_CHANGE_EVENT = "salesrm_session_change";

/** Refresh the session 2 minutes before the server-reported interval expires. */
const REFRESH_BUFFER_MS = 2 * 60 * 1000;

/**
 * Module-level flag to prevent useCurrentUser from clearing the session
 * while a refresh is in flight (the old session is deleted on the server
 * before the new one is stored on the client).
 */
let _refreshInProgress = false;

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
  window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
}

function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SESSION_STORAGE_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  window.dispatchEvent(new Event(SESSION_CHANGE_EVENT));
}

/**
 * Reactive session ID hook. Listens for session changes (same-tab via
 * custom event, cross-tab via storage event) so components re-render
 * when the session is stored or cleared.
 */
export function useSessionId(): Id<"sessions"> | null {
  const [sessionId, setSessionId] = useState<string | null>(() => {
    return getStoredSession()?.sessionId ?? null;
  });

  useEffect(() => {
    const sync = () => {
      setSessionId(getStoredSession()?.sessionId ?? null);
    };

    window.addEventListener(SESSION_CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SESSION_CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return (sessionId as Id<"sessions">) ?? null;
}

/**
 * Returns the current authenticated user, or:
 *   `null`      — not authenticated (no session or session expired)
 *   `undefined` — loading (query in flight)
 *
 * When the server reports an expired/invalid session and no refresh is
 * in progress, localStorage is cleared automatically so the app can
 * redirect to signin without stale credentials.
 */
export function useCurrentUser() {
  const sessionId = useSessionId();
  const user = useQuery(
    api.auth.queries.me,
    sessionId ? { sessionId } : "skip"
  );

  // Server returned null for an existing sessionId → session expired/invalid.
  // Only clear if no refresh is currently in flight (refresh deletes the old
  // session on the server before the client stores the new one).
  useEffect(() => {
    if (sessionId && user === null && !_refreshInProgress) {
      clearSession();
    }
  }, [sessionId, user]);

  // No session in localStorage → definitively not authenticated
  if (!sessionId) return null;

  return user;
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

/**
 * Automatic session refresh. Call this once from a root-level authenticated
 * component (e.g. AppLayoutClient). It schedules a refresh before the
 * server-reported `expiresIn` interval elapses. Each successful refresh
 * re-schedules the next one, keeping the session alive while the app is open.
 *
 * If the refresh token has expired (7-day inactivity), the session is cleared
 * and the user will be redirected to signin via useCurrentUser → OnboardingGuard.
 */
export function useSessionLifecycle() {
  const refreshMutation = useMutation(api.auth.mutations.refresh);
  const refreshInFlightRef = useRef(false);
  const [refreshCycle, setRefreshCycle] = useState(0);

  useEffect(() => {
    const stored = getStoredSession();
    if (!stored?.sessionId || !stored.refreshToken) return;

    const elapsed = Date.now() - stored.createdAt;
    const remaining = stored.expiresIn - elapsed;

    // Schedule refresh before expiry, or immediately if past due
    const refreshIn = remaining > REFRESH_BUFFER_MS
      ? remaining - REFRESH_BUFFER_MS
      : 0;

    const timer = setTimeout(async () => {
      if (refreshInFlightRef.current) return;
      refreshInFlightRef.current = true;
      _refreshInProgress = true;

      try {
        const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
        if (!storedRefreshToken) {
          clearSession();
          return;
        }
        const result = await refreshMutation({ refreshToken: storedRefreshToken });
        storeSession({
          sessionId: result.sessionId,
          refreshToken: result.refreshToken,
          expiresIn: result.expiresIn,
          createdAt: Date.now(),
        });
        // Schedule next refresh cycle
        setRefreshCycle((c) => c + 1);
      } catch {
        // Refresh token expired or invalid — clear session
        clearSession();
      } finally {
        refreshInFlightRef.current = false;
        _refreshInProgress = false;
      }
    }, refreshIn);

    return () => clearTimeout(timer);
  }, [refreshMutation, refreshCycle]);
}
