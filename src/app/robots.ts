import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://salesrm.mantaray.digital";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private/authenticated surface and token-bearing routes must not be crawled.
      disallow: [
        "/dashboard",
        "/contacts",
        "/leads",
        "/pipeline",
        "/analytics",
        "/activities",
        "/tasks",
        "/notifications",
        "/settings",
        "/onboarding",
        "/forms",
        "/team-activity",
        "/pending-approvals",
        "/invite/",
        "/reset-password",
        "/forgot-password",
        "/f/", // public lead-capture forms — not indexable content
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
