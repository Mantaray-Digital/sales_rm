import { auth } from '@/auth';
import { NextResponse } from 'next/server';

export default auth((req) => {
  const isAuthenticated = !!req.auth;
  const { pathname } = req.nextUrl;

  // Public routes
  const isAuthPage = pathname.startsWith('/signin') || pathname.startsWith('/signup');
  const isPublicPage = pathname === '/' || pathname.startsWith('/auth/') || pathname.startsWith('/invite');

  // Redirect unauthenticated users trying to access protected routes
  if (!isAuthenticated && !isPublicPage && !isAuthPage) {
    const signinUrl = new URL('/signin', req.url);
    signinUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(signinUrl);
  }

  // Redirect authenticated users away from auth pages
  if (isAuthenticated && isAuthPage) {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
