import { auth } from '@/auth';
import { NextResponse } from 'next/server';

export default auth((req) => {
  const { pathname } = req.nextUrl;

  // Public routes that don't require authentication
  const isAuthPage = pathname.startsWith('/signin') || pathname.startsWith('/signup');
  const isPublicPage = pathname === '/' || 
    pathname.startsWith('/auth/') || 
    pathname.startsWith('/invite') ||
    pathname.startsWith('/forgot-password') ||
    pathname.startsWith('/reset-password');

  // Check if user is authenticated AND has a valid (non-errored) session
  const hasValidSession = !!req.auth && !req.auth.error;

  // Redirect users without valid session trying to access protected routes
  if (!hasValidSession && !isPublicPage && !isAuthPage) {
    const signinUrl = new URL('/signin', req.url);
    signinUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(signinUrl);
  }

  // Redirect authenticated users away from auth pages
  if (hasValidSession && isAuthPage) {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
