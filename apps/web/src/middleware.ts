import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public routes that don't require authentication
  const publicRoutes = ['/auth/signin', '/auth/signup', '/auth/error', '/'];
  const isPublicRoute = publicRoutes.some((route) => pathname === route);

  // Allow all routes for now until we have auth implemented
  // TODO: Add proper session checking once auth is fully set up
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
