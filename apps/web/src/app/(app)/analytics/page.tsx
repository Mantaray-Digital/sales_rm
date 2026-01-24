"use client";

import { useState } from "react";
import { AnalyticsReporting } from "@/components/sections/analytics-reporting/AnalyticsReporting";
import { useAnalytics, getDefaultAnalyticsData } from "@/hooks/convex/useAnalytics";
import type { TimePeriod } from "@/components/sections/analytics-reporting/types";
import { exportToCSV, exportToPDF, type AnalyticsExportData } from "@/lib/export";
import { analytics } from "@/lib/analytics";

// Loading skeleton component
function AnalyticsSkeleton() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 animate-pulse">
      {/* Header skeleton */}
      <div className="sticky top-0 z-20 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="p-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <div className="h-8 w-64 bg-zinc-200 dark:bg-zinc-800 rounded mb-2" />
              <div className="h-4 w-96 bg-zinc-200 dark:bg-zinc-800 rounded" />
            </div>
            <div className="flex gap-2">
              <div className="h-10 w-32 bg-zinc-200 dark:bg-zinc-800 rounded-lg" />
              <div className="h-10 w-32 bg-zinc-200 dark:bg-zinc-800 rounded-lg" />
            </div>
          </div>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-8 w-20 bg-zinc-200 dark:bg-zinc-800 rounded-md" />
            ))}
          </div>
        </div>
      </div>

      {/* Content skeleton */}
      <div className="p-6 space-y-6">
        {/* Metrics cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white dark:bg-zinc-900 rounded-xl p-5 border border-zinc-200 dark:border-zinc-800">
              <div className="w-10 h-10 bg-zinc-200 dark:bg-zinc-800 rounded-lg mb-3" />
              <div className="h-4 w-24 bg-zinc-200 dark:bg-zinc-800 rounded mb-2" />
              <div className="h-8 w-32 bg-zinc-200 dark:bg-zinc-800 rounded" />
            </div>
          ))}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white dark:bg-zinc-900 rounded-xl p-6 border border-zinc-200 dark:border-zinc-800">
              <div className="h-6 w-32 bg-zinc-200 dark:bg-zinc-800 rounded mb-6" />
              <div className="space-y-4">
                {[1, 2, 3, 4].map((j) => (
                  <div key={j} className="h-12 bg-zinc-200 dark:bg-zinc-800 rounded" />
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Team table */}
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800">
          <div className="p-6 border-b border-zinc-200 dark:border-zinc-800">
            <div className="h-6 w-40 bg-zinc-200 dark:bg-zinc-800 rounded" />
          </div>
          <div className="p-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-14 bg-zinc-200 dark:bg-zinc-800 rounded mb-2" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<"week" | "month" | "quarter" | "year">("month");
  const { isLoading, ...analyticsData } = useAnalytics({ period });

  // Handle time period change
  const handleTimePeriodChange = (newPeriod: TimePeriod) => {
    if (newPeriod !== "custom") {
      setPeriod(newPeriod);
    }
  };

  // Handle export
  const handleExport = (format: "csv" | "pdf") => {
    const defaults = getDefaultAnalyticsData();
    
    const exportData: AnalyticsExportData = {
      pipelineMetrics: analyticsData.pipelineMetrics || defaults.pipelineMetrics,
      stageMetrics: analyticsData.stageMetrics || defaults.stageMetrics,
      performanceMetrics: analyticsData.performanceMetrics || defaults.performanceMetrics,
      revenueData: analyticsData.revenueData || defaults.revenueData,
      teamPerformance: analyticsData.teamPerformance || defaults.teamPerformance,
      period,
      exportedAt: new Date().toLocaleString(),
    };

    try {
      if (format === "csv") {
        exportToCSV(exportData);
      } else {
        exportToPDF(exportData);
      }
      analytics.export.completed("analytics", format, 1);
    } catch (error) {
      console.error("Export failed:", error);
      analytics.export.failed("analytics", error instanceof Error ? error.message : "Unknown error");
    }
  };

  // Handle drill-down (placeholder)
  const handleDrillDown = (type: string, data: unknown) => {
    console.log("Drill down:", type, data);
    // TODO: Implement drill-down navigation
  };

  // Handle view team member (placeholder)
  const handleViewTeamMember = (id: string) => {
    console.log("View team member:", id);
    // TODO: Navigate to team member details or open modal
  };

  // Show loading skeleton while data is loading
  if (isLoading) {
    return <AnalyticsSkeleton />;
  }

  // Use actual data or defaults for any missing pieces
  const defaults = getDefaultAnalyticsData();

  return (
    <AnalyticsReporting
      pipelineMetrics={analyticsData.pipelineMetrics || defaults.pipelineMetrics}
      stageMetrics={analyticsData.stageMetrics || defaults.stageMetrics}
      performanceMetrics={analyticsData.performanceMetrics || defaults.performanceMetrics}
      revenueData={analyticsData.revenueData || defaults.revenueData}
      teamPerformance={analyticsData.teamPerformance || defaults.teamPerformance}
      dealStages={analyticsData.dealStages || defaults.dealStages}
      timePeriod={period}
      onTimePeriodChange={handleTimePeriodChange}
      onExport={handleExport}
      onDrillDown={handleDrillDown}
      onViewTeamMember={handleViewTeamMember}
    />
  );
}
