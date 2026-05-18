"use client";

import { useQuery, useConvexAuth } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type { Id } from "@/convex/_generated/dataModel";
import type {
  PipelineMetrics,
  StageMetrics,
  PerformanceMetrics,
  RevenueDataPoint,
  TeamMember,
  DealStage,
} from "@/components/sections/analytics-reporting/types";

// `api.analytics.*` resolution through Convex's FilterApi triggers TS2589
// against our 60-table schema. Use direct function references with explicit
// shapes, mirroring the workaround in useAuth.ts.

type Period = "week" | "month" | "quarter" | "year";

type PeriodArgs = { period?: Period } & Record<string, unknown>;

interface PipelineMetricsResult {
  totalValue: number;
  weightedValue: number;
  dealCount: number;
  activeDeals: number;
  wonDeals: number;
  lostDeals: number;
  averageDealSize: number;
  totalRevenue: number;
  projectedRevenue: number;
}

interface StageMetricsResult {
  stageId: Id<"dealStages">;
  stageName: string;
  probability: number;
  dealCount: number;
  totalValue: number;
  weightedValue: number;
  conversionRate: number;
}

interface PerformanceMetricsResult {
  winRate: number;
  lossRate: number;
  averageDealSize: number;
  averageSalesCycle: number;
  conversionRate: number;
  activeOpportunities: number;
  closedThisMonth: number;
  pipelineVelocity: number;
  quotaAttainment: number;
  trend: {
    winRate: number;
    averageDealSize: number;
    salesCycle: number;
    conversionRate: number;
  };
}

interface RevenueDataResult {
  month: string;
  projected: number;
  actual: number;
}

interface TeamPerformanceResult {
  id: Id<"users">;
  name: string;
  quota: number;
  revenue: number;
  attainment: number;
  dealsWon: number;
  dealsPending: number;
  averageDealSize: number;
  winRate: number;
  rank: number;
}

interface DealStageResult {
  id: Id<"dealStages">;
  name: string;
  probability: number;
}

const pipelineMetricsRef = makeFunctionReference<
  "query",
  PeriodArgs,
  PipelineMetricsResult
>("analytics/queries:pipelineMetrics");

const stageMetricsRef = makeFunctionReference<
  "query",
  Record<string, never>,
  StageMetricsResult[]
>("analytics/queries:stageMetrics");

const performanceMetricsRef = makeFunctionReference<
  "query",
  PeriodArgs,
  PerformanceMetricsResult
>("analytics/queries:performanceMetrics");

const revenueDataRef = makeFunctionReference<
  "query",
  { months?: number } & Record<string, unknown>,
  RevenueDataResult[]
>("analytics/queries:revenueData");

const teamPerformanceRef = makeFunctionReference<
  "query",
  PeriodArgs,
  TeamPerformanceResult[]
>("analytics/queries:teamPerformance");

const dealStagesRef = makeFunctionReference<
  "query",
  Record<string, never>,
  DealStageResult[]
>("analytics/queries:dealStages");

type UseAnalyticsParams = {
  period?: Period;
};

/**
 * Hook to fetch all analytics data for the AnalyticsReporting component
 */
export function useAnalytics(params?: UseAnalyticsParams) {
  const { isAuthenticated } = useConvexAuth();
  const period = params?.period || "month";

  const pipelineMetricsQuery = useQuery(
    pipelineMetricsRef,
    isAuthenticated ? { period } : "skip"
  );

  const stageMetricsQuery = useQuery(
    stageMetricsRef,
    isAuthenticated ? {} : "skip"
  );

  const performanceMetricsQuery = useQuery(
    performanceMetricsRef,
    isAuthenticated ? { period } : "skip"
  );

  const revenueDataQuery = useQuery(
    revenueDataRef,
    isAuthenticated ? { months: 12 } : "skip"
  );

  const teamPerformanceQuery = useQuery(
    teamPerformanceRef,
    isAuthenticated ? { period } : "skip"
  );

  const dealStagesQuery = useQuery(
    dealStagesRef,
    isAuthenticated ? {} : "skip"
  );

  const isLoading =
    pipelineMetricsQuery === undefined ||
    stageMetricsQuery === undefined ||
    performanceMetricsQuery === undefined ||
    revenueDataQuery === undefined ||
    teamPerformanceQuery === undefined ||
    dealStagesQuery === undefined;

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
