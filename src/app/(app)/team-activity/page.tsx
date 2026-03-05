"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { usePermissions, useCanViewTeamData } from "@/hooks/convex/usePermissions";
import { Users, Clock, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function TeamActivityPage() {
  const router = useRouter();
  const { user, isLoading } = usePermissions();
  const canViewTeamData = useCanViewTeamData();

  useEffect(() => {
    if (user === null && !isLoading) {
      router.push("/signin");
    } else if (user && !canViewTeamData) {
      router.push("/");
    }
  }, [user, canViewTeamData, router, isLoading]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (user === null || !canViewTeamData) {
    return null;
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <div className="max-w-4xl mx-auto px-6 py-16">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center">
            <Users className="w-10 h-10 text-white" />
          </div>
          
          <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 mb-3">
            Team Activity
          </h1>
          
          <p className="text-lg text-zinc-600 dark:text-zinc-400 mb-8 max-w-md mx-auto">
            Team activity tracking is being migrated to our new backend. This feature will be available soon.
          </p>

          <div className="flex items-center justify-center gap-2 text-sm text-zinc-500 dark:text-zinc-400 mb-8">
            <Clock className="w-4 h-4" />
            <span>Coming in the next update</span>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-medium rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
