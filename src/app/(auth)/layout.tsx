'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useConvexAuth } from 'convex/react';
import { useCurrentUser } from '@/hooks/convex/useAuth';

/**
 * Auth layout — redirects already-authenticated users to dashboard.
 *
 * The middleware handles this for full-page navigations, but client-side
 * navigations (router.push) bypass middleware. This layout is the fallback.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useConvexAuth();
  const currentUser = useCurrentUser();

  useEffect(() => {
    if (currentUser !== null && currentUser !== undefined) {
      router.replace('/dashboard');
    }
  }, [currentUser, router]);

  // Not authenticated → show auth pages immediately
  if (!authLoading && !isAuthenticated) return <>{children}</>;

  // Authenticated, user loaded → hide while redirecting
  if (currentUser !== null && currentUser !== undefined) return null;

  // Still loading → avoid flashing auth form
  if (authLoading || currentUser === undefined) return null;

  // Auth resolved but no user record → show auth pages
  return <>{children}</>
}
