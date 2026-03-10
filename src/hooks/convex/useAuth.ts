"use client";

import { useConvexAuth, useQuery, useMutation } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "@/convex/_generated/api";
import { useCallback, useState } from "react";
import { analytics } from "@/lib/analytics";

/**
 * Returns the current authenticated user, or:
 *   `null`      — not authenticated (no session)
 *   `undefined` — loading (auth state or query in flight)
 */
export function useCurrentUser() {
  const { isAuthenticated, isLoading: authLoading } = useConvexAuth();
  const user = useQuery(
    api.auth.queries.me,
    isAuthenticated ? {} : "skip"
  );

  // Auth state still loading
  if (authLoading) return undefined;
  // Definitively not authenticated
  if (!isAuthenticated) return null;
  // Authenticated but query still loading, or returned data/null
  return user;
}

export function useValidateResetToken(token: string | null) {
  return useQuery(
    api.auth.queries.validateResetToken,
    token ? { token } : "skip"
  );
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
        const message = e instanceof Error ? e.message : "Registration failed";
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
        const message = e instanceof Error ? e.message : "Login failed";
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
