import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { SWRProvider } from "@/providers/SWRProvider";
import { ConvexClientProvider } from "@/providers/ConvexClientProvider";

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

export const metadata: Metadata = {
  title: "SalesRM - Affordable CRM for Sales Teams",
  description: "Visual pipeline management, client health tracking, and sales analytics",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} antialiased`}
      >
        <ConvexClientProvider>
          <SWRProvider>{children}</SWRProvider>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
