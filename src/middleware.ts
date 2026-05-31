import {
  convexAuthNextjsMiddleware,
  createRouteMatcher,
  nextjsMiddlewareRedirect,
} from "@convex-dev/auth/nextjs/server";

const isAuthPage = createRouteMatcher([
  "/signin",
  "/signup",
  "/forgot-password",
  "/reset-password",
]);
const isPublicPage = createRouteMatcher([
  "/",
  "/pricing",
  "/features",
  "/about",
  "/api/auth",
  "/api/health",
]);

export default convexAuthNextjsMiddleware(
  async (request, { convexAuth }) => {
    const isAuthenticated = await convexAuth.isAuthenticated();

    // Authenticated user on auth pages → redirect to dashboard
    if (isAuthenticated && isAuthPage(request)) {
      return nextjsMiddlewareRedirect(request, "/dashboard");
    }

    // Unauthenticated user on protected pages → redirect to signin
    if (!isAuthenticated && !isAuthPage(request) && !isPublicPage(request)) {
      return nextjsMiddlewareRedirect(request, "/signin");
    }
  },
  { convexUrl: process.env.NEXT_PUBLIC_CONVEX_URL },
);

export const config = {
  matcher: [
    // Exclude static assets, PWA files, public forms, and crawler/PWA metadata
    // (robots.txt / sitemap.xml / manifest.webmanifest) so they aren't caught by
    // the auth redirect — otherwise logged-out crawlers get bounced to /signin.
    "/((?!_next/static|_next/image|favicon.ico|favicon.png|sw.js|offline.html|icons/|convex|f/|robots.txt|sitemap.xml|manifest.webmanifest).*)",
  ],
};
