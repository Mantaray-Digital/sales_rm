import type { Metadata, Viewport } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ConvexAuthNextjsServerProvider } from "@convex-dev/auth/nextjs/server";
import { ConvexClientProvider } from "@/providers/ConvexClientProvider";
import { PostHogProvider } from "@/components/providers/PostHogProvider";
import { ServiceWorkerRegistration } from "@/components/providers/ServiceWorkerRegistration";
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#09090b' },
  ],
  width: 'device-width',
  initialScale: 1,
  // WCAG 2.1 SC 1.4.4: never block user zoom (no maximumScale/userScalable restriction).
  viewportFit: 'cover',
};

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://salesrm.mantaray.digital";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "SalesRM — Affordable CRM for Sales Teams",
    template: "%s · SalesRM",
  },
  description:
    "Visual pipeline management, client health tracking, and sales analytics for small and mid-size sales teams.",
  applicationName: "SalesRM",
  keywords: ["CRM", "sales pipeline", "deal tracking", "sales analytics", "lead management"],
  authors: [{ name: "Mantaray" }],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "SalesRM",
    title: "SalesRM — Affordable CRM for Sales Teams",
    description:
      "Visual pipeline management, client health tracking, and sales analytics for small and mid-size sales teams.",
    url: siteUrl,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "SalesRM — Affordable CRM for Sales Teams",
    description:
      "Visual pipeline management, client health tracking, and sales analytics.",
  },
  // Public marketing surface is indexable by default; authed routes opt out
  // via their own layout metadata (see (app)/layout.tsx).
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'SalesRM',
  },
  formatDetection: {
    telephone: false,
  },
  other: {
    'mobile-web-app-capable': 'yes',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.png" type="image/png" sizes="32x32" />
        <link rel="icon" href="/icons/icon-192.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
      </head>
      <body
        className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} antialiased`}
      >
        <ServiceWorkerRegistration />
        <ConvexAuthNextjsServerProvider>
          <PostHogProvider>
            <ConvexClientProvider>{children}</ConvexClientProvider>
          </PostHogProvider>
        </ConvexAuthNextjsServerProvider>
      </body>
    </html>
  );
}
