"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ReactNode, useState, useEffect } from "react";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  const [client, setClient] = useState<ConvexReactClient | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!convexUrl) {
      setError("NEXT_PUBLIC_CONVEX_URL is not set");
      return;
    }
    try {
      const newClient = new ConvexReactClient(convexUrl);
      setClient(newClient);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create Convex client");
    }
  }, []);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-50">
        <div className="text-red-600 p-4 rounded bg-white shadow">
          <h2 className="font-bold">Convex Error</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="animate-spin rounded-full border-orange-500 border-t-transparent h-12 w-12 border-4"></div>
      </div>
    );
  }

  return <ConvexProvider client={client}>{children}</ConvexProvider>;
}
