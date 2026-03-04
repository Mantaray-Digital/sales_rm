"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useSessionId } from "./useAuth";
import type {
  PipelineMetrics,
  StageMetrics,
  PerformanceMetrics,
  RevenueDataPoint,
  TeamMember,
  DealStage,
  TimePeriod,
} from "@/components/sections/analytics-reporting/types";

type Period = "week" | "month" | "quarter" | "year";

type UseAnalyticsParams = {
  period?: Period;
};

/**
 * Hook to fetch all analytics data for the AnalyticsReporting component
 */
export function useAnalytics(params?: UseAnalyticsParams) {
  const sessionId = useSessionId();
  const period = params?.period || "month";

  // Fetch all analytics queries in parallel
  const pipelineMetricsQuery = useQuery(
    api.analytics.queries.pipelineMetrics,
    sessionId ? { sessionId, period } : "skip"
  );

  const stageMetricsQuery = useQuery(
    api.analytics.queries.stageMetrics,
    sessionId ? { sessionId } : "skip"
  );

  const performanceMetricsQuery = useQuery(
    api.analytics.queries.performanceMetrics,
    sessionId ? { sessionId, period } : "skip"
  );

  const revenueDataQuery = useQuery(
    api.analytics.queries.revenueData,
    sessionId ? { sessionId, months: 12 } : "skip"
  );

  const teamPerformanceQuery = useQuery(
    api.analytics.queries.teamPerformance,
    sessionId ? { sessionId, period } : "skip"
  );

  const dealStagesQuery = useQuery(
    api.analytics.queries.dealStages,
    sessionId ? { sessionId } : "skip"
  );

  // Check if any query is loading
  const isLoading =
    pipelineMetricsQuery === undefined ||
    stageMetricsQuery === undefined ||
    performanceMetricsQuery === undefined ||
    revenueDataQuery === undefined ||
    teamPerformanceQuery === undefined ||
    dealStagesQuery === undefined;

  // Transform data to match component types
  const pipelineMetrics: PipelineMetrics | null = pipelineMetricsQuery
    ? {
        totalValue: pipelineMetricsQuery.totalValue,
        weightedValue: pipelineMetricsQuery.weightedValue,
        dealCount: pipelineMetricsQuery.dealCount,
        activeDeals: pipelineMetricsQuery.activeDeals,
        wonDeals: pipelineMetricsQuery.wonDeals,
        lostDeals: pipelineMetricsQuery.lostDeals,
        averageDealSize: pipelineMetricsQuery.averageDealSize,
        totalRevenue: pipelineMetricsQuery.totalRevenue,
        projectedRevenue: pipelineMetricsQuery.projectedRevenue,
      }
    : null;

  const stageMetrics: StageMetrics[] | null = stageMetricsQuery
    ? stageMetricsQuery.map((stage) => ({
        stageId: stage.stageId,
        stageName: stage.stageName,
        probability: stage.probability,
        dealCount: stage.dealCount,
        totalValue: stage.totalValue,
        weightedValue: stage.weightedValue,
        conversionRate: stage.conversionRate,
      }))
    : null;

  const performanceMetrics: PerformanceMetrics | null = performanceMetricsQuery
    ? {
        winRate: performanceMetricsQuery.winRate,
        lossRate: performanceMetricsQuery.lossRate,
        averageDealSize: performanceMetricsQuery.averageDealSize,
        averageSalesCycle: performanceMetricsQuery.averageSalesCycle,
        conversionRate: performanceMetricsQuery.conversionRate,
        activeOpportunities: performanceMetricsQuery.activeOpportunities,
        closedThisMonth: performanceMetricsQuery.closedThisMonth,
        pipelineVelocity: performanceMetricsQuery.pipelineVelocity,
        quotaAttainment: performanceMetricsQuery.quotaAttainment,
        trend: {
          winRate: performanceMetricsQuery.trend.winRate,
          averageDealSize: performanceMetricsQuery.trend.averageDealSize,
          salesCycle: performanceMetricsQuery.trend.salesCycle,
          conversionRate: performanceMetricsQuery.trend.conversionRate,
        },
      }
    : null;

  const revenueData: RevenueDataPoint[] | null = revenueDataQuery
    ? revenueDataQuery.map((point) => ({
        month: point.month,
        projected: point.projected,
        actual: point.actual,
      }))
    : null;

  const teamPerformance: TeamMember[] | null = teamPerformanceQuery
    ? teamPerformanceQuery.map((member) => ({
        id: member.id,
        name: member.name,
        quota: member.quota,
        revenue: member.revenue,
        attainment: member.attainment,
        dealsWon: member.dealsWon,
        dealsPending: member.dealsPending,
        averageDealSize: member.averageDealSize,
        winRate: member.winRate,
        rank: member.rank,
      }))
    : null;

  const dealStages: DealStage[] | null = dealStagesQuery
    ? dealStagesQuery.map((stage) => ({
        id: stage.id,
        name: stage.name,
        probability: stage.probability,
      }))
    : null;

  return {
    isLoading,
    pipelineMetrics,
    stageMetrics,
    performanceMetrics,
    revenueData,
    teamPerformance,
    dealStages,
  };
}

/**
 * Default empty data for loading/error states
 */
export function getDefaultAnalyticsData() {
  const pipelineMetrics: PipelineMetrics = {
    totalValue: 0,
    weightedValue: 0,
    dealCount: 0,
    activeDeals: 0,
    wonDeals: 0,
    lostDeals: 0,
    averageDealSize: 0,
    totalRevenue: 0,
    projectedRevenue: 0,
  };

  const stageMetrics: StageMetrics[] = [];

  const performanceMetrics: PerformanceMetrics = {
    winRate: 0,
    lossRate: 0,
    averageDealSize: 0,
    averageSalesCycle: 0,
    conversionRate: 0,
    activeOpportunities: 0,
    closedThisMonth: 0,
    pipelineVelocity: 0,
    quotaAttainment: 0,
    trend: {
      winRate: 0,
      averageDealSize: 0,
      salesCycle: 0,
      conversionRate: 0,
    },
  };

  const revenueData: RevenueDataPoint[] = [];
  const teamPerformance: TeamMember[] = [];
  const dealStages: DealStage[] = [];

  return {
    pipelineMetrics,
    stageMetrics,
    performanceMetrics,
    revenueData,
    teamPerformance,
    dealStages,
  };
}
