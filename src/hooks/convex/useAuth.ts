"use client";

import { useConvexAuth, useQuery, useMutation } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { ConvexError } from "convex/values";
import { makeFunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";
import { useCallback, useState } from "react";
import { analytics } from "@/lib/analytics";

// Convex serializes ConvexError payloads into `error.data` on the client.
// Unwrap that here so each auth flow can render its own copy.
function authErrorMessage(e: unknown, fallback: string): string {
  if (e instanceof ConvexError) {
    const data = e.data as { kind?: string; message?: string; retryAfter?: number } | undefined;
    if (data?.kind === "EMAIL_TAKEN") {
      return "An account with this email already exists. Try signing in instead.";
    }
    if (data?.kind === "INVALID_CREDENTIALS") {
      return "Invalid email or password.";
    }
    if (data?.kind === "RateLimited") {
      const minutes = data.retryAfter ? Math.ceil(data.retryAfter / 60000) : null;
      return minutes
        ? `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`
        : "Too many attempts. Please wait a few minutes and try again.";
    }
    if (typeof data?.message === "string") return data.message;
    if (typeof e.data === "string") return e.data;
  }
  if (e instanceof Error) return e.message;
  return fallback;
}

// The `api.auth.queries.me` reference, when resolved by Convex's FilterApi
// helper, recursively traverses every table in our schema. With 60+ tables
// that crosses TypeScript's instantiation-depth limit and produces a TS2589
// error. The server side dodges this in convex/auth.ts with the same trick.
type MeQuery = ReturnType<typeof makeFunctionReference<
  "query",
  Record<string, never>,
  MeResult | null
>>;

interface MeResult {
  _id: Id<"users">;
  email: string;
  name: string;
  role: "ADMIN" | "MANAGER" | "REP";
  organizationId: Id<"organizations">;
  teamId?: Id<"teams">;
  avatarUrl?: string;
  isOwner: boolean;
  hasCompletedOnboarding: boolean;
  createdAt: number;
  organization: {
    _id: Id<"organizations">;
    name: string;
    status: "ACTIVE" | "SUSPENDED" | "CANCELLED";
    isLocked: boolean;
  } | null;
  subscription: {
    _id: Id<"subscriptions">;
    plan: "STARTER" | "PRO" | "PREMIUM";
    status: "TRIALING" | "ACTIVE" | "PAST_DUE" | "CANCELED" | "EXPIRED";
    isTrialing: boolean;
    trialEndsAt?: number;
    seatsIncluded: number;
    seatsUsed: number;
    currentPeriodEnd?: number;
    cancelAtPeriodEnd: boolean;
  } | null;
  customRole: {
    _id: Id<"roles">;
    name: string;
    permissions: Array<{ permission: string; scope: string }>;
  } | null;
  team: { _id: Id<"teams">; name: string } | null;
}

const meRef: MeQuery = makeFunctionReference<
  "query",
  Record<string, never>,
  MeResult | null
>("auth/queries:me");

const validateResetTokenRef = makeFunctionReference<
  "query",
  { token: string },
  { valid: true; email: string } | { valid: false; message: string }
>("auth/queries:validateResetToken");

const forgotPasswordRef = makeFunctionReference<
  "mutation",
  { email: string },
  { success: boolean; message: string }
>("auth/mutations:forgotPassword");

const resetPasswordRef = makeFunctionReference<
  "mutation",
  { token: string; password: string; confirmPassword: string },
  { message: string }
>("auth/mutations:resetPassword");

/**
 * Returns the current authenticated user, or:
 *   `null`      — not authenticated (no session)
 *   `undefined` — loading (auth state or query in flight)
 */
export function useCurrentUser() {
  const { isAuthenticated, isLoading: authLoading } = useConvexAuth();
  const user = useQuery(meRef, isAuthenticated ? {} : "skip");

  // Auth state still loading
  if (authLoading) return undefined;
  // Definitively not authenticated
  if (!isAuthenticated) return null;
  // Authenticated but query still loading, or returned data/null
  return user;
}

export function useValidateResetToken(token: string | null) {
  return useQuery(validateResetTokenRef, token ? { token } : "skip");
}

export function useRegister() {
  const { signIn } = useAuthActions();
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
        await signIn("password", {
          email: data.email,
          password: data.password,
          name: data.name,
          ...(data.organizationName ? { organizationName: data.organizationName } : {}),
          flow: "signUp",
        });
        analytics.auth.signupCompleted("", data.organizationName);
        return true;
      } catch (e) {
        const message = authErrorMessage(e, "Registration failed. Please try again.");
        setError(message);
        analytics.auth.signupFailed(message);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [signIn]
  );

  return { register, isLoading, error };
}

export function useLogin() {
  const { signIn } = useAuthActions();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(
    async (data: { email: string; password: string }) => {
      setIsLoading(true);
      setError(null);
      analytics.auth.loginStarted();
      try {
        await signIn("password", {
          email: data.email,
          password: data.password,
          flow: "signIn",
        });
        analytics.auth.loginCompleted("");
        return true;
      } catch (e) {
        const message = authErrorMessage(e, "Login failed. Please try again.");
        setError(message);
        analytics.auth.loginFailed(message);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [signIn]
  );

  return { login, isLoading, error };
}

export function useLogout() {
  const { signOut } = useAuthActions();
  const [isLoading, setIsLoading] = useState(false);

  const logout = useCallback(async () => {
    setIsLoading(true);
    try {
      analytics.auth.logout();
      await signOut();
    } catch {
    } finally {
      setIsLoading(false);
    }
  }, [signOut]);

  return { logout, isLoading };
}

export function useForgotPassword() {
  const forgotMutation = useMutation(forgotPasswordRef);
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
  const resetMutation = useMutation(resetPasswordRef);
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
