"use client";

import { useQuery, useConvexAuth } from "convex/react";
import { makeFunctionReference } from "convex/server";
import type {
  PipelineMetrics,
  PerformanceMetrics,
  DealStage,
  Deal,
  Task,
  Activity,
  AtRiskAlert,
} from "@/components/sections/dashboard/types";

// `api.dashboard.*` resolution through Convex's FilterApi triggers TS2589
// against our 60-table schema. Use direct function references with explicit
// shapes, mirroring the workaround in useAuth.ts.

type ConvexStats = {
  contacts: number;
  accounts: number;
  deals: { total: number; open: number; won: number; lost: number };
  pipeline: { totalValue: number; weightedValue: number; wonValue: number };
  tasks: { total: number; pending: number; overdue: number };
};

type ConvexPipelineStage = {
  stageId: string;
  stageName: string;
  stageColor: string;
  count: number;
  totalValue: number;
  weightedValue: number;
};

type ConvexActivity = {
  _id: string;
  type: string;
  subject: string;
  notes?: string;
  startTime?: number;
  endTime?: number;
  outcome?: string;
  user?: { id: string; name: string; avatarUrl?: string } | null;
  contact?: { id: string; name: string } | null;
  deal?: { id: string; name: string } | null;
};

type ConvexTask = {
  _id: string;
  title: string;
  description?: string;
  dueDate?: number;
  priority: string;
  status: string;
  contact?: { id: string; name: string } | null;
  deal?: { id: string; name: string } | null;
};

type ConvexDeal = {
  _id: string;
  name: string;
  value: number;
  probability: number;
  temperature?: string;
  priority?: string;
  expectedCloseDate?: number;
  owner?: { id: string; name: string; avatarUrl?: string } | null;
  contact?: { id: string; name: string } | null;
  stage?: { id: string; name: string; color: string } | null;
};

export type DashboardStats = {
  pipelineMetrics: PipelineMetrics;
  performanceMetrics: PerformanceMetrics;
  dealStages: DealStage[];
  deals: Deal[];
  tasks: Task[];
  activities: Activity[];
  atRiskAlerts: AtRiskAlert[];
};

const statsRef = makeFunctionReference<"query", Record<string, never>, ConvexStats>(
  "dashboard/queries:stats"
);
const pipelineByStageRef = makeFunctionReference<
  "query",
  Record<string, never>,
  ConvexPipelineStage[]
>("dashboard/queries:pipelineByStage");
const recentActivityRef = makeFunctionReference<
  "query",
  { limit?: number } & Record<string, unknown>,
  ConvexActivity[]
>("dashboard/queries:recentActivity");
const upcomingTasksRef = makeFunctionReference<
  "query",
  { limit?: number } & Record<string, unknown>,
  ConvexTask[]
>("dashboard/queries:upcomingTasks");
const dealsClosingSoonRef = makeFunctionReference<
  "query",
  { limit?: number; daysAhead?: number } & Record<string, unknown>,
  ConvexDeal[]
>("dashboard/queries:dealsClosingSoon");

function formatDate(timestamp?: number): string {
  if (!timestamp) return new Date().toISOString();
  return new Date(timestamp).toISOString();
}

function transformActivity(activity: ConvexActivity): Activity {
  const linkedTo = activity.deal
    ? { type: "deal" as const, id: activity.deal.id, name: activity.deal.name }
    : activity.contact
      ? { type: "contact" as const, id: activity.contact.id, name: activity.contact.name }
      : { type: "contact" as const, id: "", name: "Unknown" };

  return {
    id: activity._id,
    type: (activity.type?.toLowerCase() || "note") as "call" | "email" | "meeting" | "note",
    title: activity.subject || "Activity",
    description: activity.notes || "",
    timestamp: formatDate(activity.startTime),
    duration: activity.startTime && activity.endTime
      ? Math.round((activity.endTime - activity.startTime) / 60000)
      : undefined,
    outcome: activity.outcome as "positive" | "neutral" | "negative" | undefined,
    linkedTo,
    contact: activity.contact?.name || "Unknown",
    user: activity.user?.name || "Unknown",
  };
}

function transformTask(task: ConvexTask): Task {
  const linkedTo = task.deal
    ? { type: "deal" as const, id: task.deal.id, name: task.deal.name }
    : task.contact
      ? { type: "contact" as const, id: task.contact.id, name: task.contact.name }
      : { type: "contact" as const, id: "", name: "Unknown" };

  const dueDate = task.dueDate ? new Date(task.dueDate) : new Date();
  const isOverdue = task.status !== "COMPLETED" && dueDate < new Date();

  return {
    id: task._id,
    title: task.title,
    description: task.description || "",
    dueDate: formatDate(task.dueDate),
    priority: (task.priority?.toLowerCase() || "medium") as "high" | "medium" | "low",
    status: task.status === "COMPLETED"
      ? "completed"
      : task.status === "IN_PROGRESS"
        ? "in-progress"
        : "pending",
    linkedTo,
    assignee: "You",
    isOverdue,
  };
}

function transformDeal(deal: ConvexDeal): Deal {
  const closeDate = deal.expectedCloseDate
    ? new Date(deal.expectedCloseDate)
    : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  return {
    id: deal._id,
    title: deal.name,
    value: deal.value,
    stage: deal.stage?.name || "Unknown",
    probability: deal.probability,
    temperature: (deal.temperature?.toLowerCase() || "warm") as "hot" | "warm" | "cold",
    priority: (deal.priority?.toLowerCase() || "medium") as "high" | "medium" | "low",
    closeDate: closeDate.toISOString(),
    contact: deal.contact?.name || "Unknown",
    account: "",
    owner: deal.owner?.name || "Unknown",
    lastActivity: new Date().toISOString(),
    daysInStage: 0,
  };
}

function generateAtRiskAlerts(
  stats: ConvexStats | undefined,
  _tasks: ConvexTask[],
  deals: ConvexDeal[]
): AtRiskAlert[] {
  const alerts: AtRiskAlert[] = [];

  if (stats && stats.tasks.overdue > 0) {
    alerts.push({
      id: "overdue-tasks",
      type: "overdue-task",
      severity: stats.tasks.overdue > 5 ? "high" : stats.tasks.overdue > 2 ? "medium" : "low",
      title: `${stats.tasks.overdue} Overdue Task${stats.tasks.overdue > 1 ? "s" : ""}`,
      description: `You have ${stats.tasks.overdue} task${stats.tasks.overdue > 1 ? "s" : ""} past their due date`,
      taskCount: stats.tasks.overdue,
      suggestedAction: "Review and update task priorities",
    });
  }

  const urgentDeals = deals.filter((d) => {
    if (!d.expectedCloseDate) return false;
    const daysUntilClose = Math.ceil((d.expectedCloseDate - Date.now()) / (1000 * 60 * 60 * 24));
    return daysUntilClose <= 7;
  });

  if (urgentDeals.length > 0) {
    alerts.push({
      id: "deals-closing-soon",
      type: "stalled-deal",
      severity: "high",
      title: `${urgentDeals.length} Deal${urgentDeals.length > 1 ? "s" : ""} Closing This Week`,
      description: `Review these deals to ensure they close on time`,
      linkedTo: urgentDeals[0]
        ? { type: "deal", id: urgentDeals[0]._id, name: urgentDeals[0].name }
        : undefined,
      suggestedAction: "Schedule follow-up calls",
    });
  }

  return alerts;
}

export function useDashboard() {
  const { isAuthenticated } = useConvexAuth();

  const stats = useQuery(statsRef, isAuthenticated ? {} : "skip");

  const pipelineByStage = useQuery(pipelineByStageRef, isAuthenticated ? {} : "skip");

  const recentActivity = useQuery(
    recentActivityRef,
    isAuthenticated ? { limit: 10 } : "skip"
  );

  const upcomingTasks = useQuery(
    upcomingTasksRef,
    isAuthenticated ? { limit: 10 } : "skip"
  );

  const dealsClosingSoon = useQuery(
    dealsClosingSoonRef,
    isAuthenticated ? { limit: 10, daysAhead: 30 } : "skip"
  );

  const isLoading =
    stats === undefined ||
    pipelineByStage === undefined ||
    recentActivity === undefined ||
    upcomingTasks === undefined ||
    dealsClosingSoon === undefined;

  const error = !isAuthenticated ? new Error("Not authenticated") : null;

  const data: DashboardStats | undefined = !isLoading && stats && pipelineByStage
    ? {
        pipelineMetrics: {
          totalValue: stats.pipeline.totalValue,
          weightedValue: stats.pipeline.weightedValue,
          dealCount: stats.deals.open,
          dealsByStage: pipelineByStage.map((stage) => ({
            stage: stage.stageName,
            count: stage.count,
            value: stage.totalValue,
          })),
          closingThisMonth: {
            count: dealsClosingSoon?.length || 0,
            value: dealsClosingSoon?.reduce((sum, d) => sum + d.value, 0) || 0,
          },
        },
        performanceMetrics: {
          winRate: stats.deals.total > 0
            ? Math.round((stats.deals.won / stats.deals.total) * 100)
            : 0,
          closeRate: stats.deals.total > 0
            ? Math.round(((stats.deals.won + stats.deals.lost) / stats.deals.total) * 100)
            : 0,
          revenueTarget: 100000,
          revenueAchieved: stats.pipeline.wonValue,
          revenueProgress: Math.min(100, Math.round((stats.pipeline.wonValue / 100000) * 100)),
          dealsWon: stats.deals.won,
          dealsLost: stats.deals.lost,
          avgDealSize: stats.deals.won > 0
            ? Math.round(stats.pipeline.wonValue / stats.deals.won)
            : 0,
          avgSalesCycle: 30,
        },
        dealStages: pipelineByStage.map((stage, index) => ({
          id: stage.stageId,
          name: stage.stageName,
          probability: (index + 1) * 20,
          order: index,
        })),
        deals: (dealsClosingSoon || []).map(transformDeal),
        tasks: (upcomingTasks || []).map(transformTask),
        activities: (recentActivity || []).map(transformActivity),
        atRiskAlerts: generateAtRiskAlerts(
          stats,
          upcomingTasks || [],
          dealsClosingSoon || []
        ),
      }
    : undefined;

  return {
    data,
    isLoading,
    error,
    stats,
    pipelineByStage,
    recentActivity,
    upcomingTasks,
    dealsClosingSoon,
  };
}

export function useDashboardStats() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(statsRef, isAuthenticated ? {} : "skip");
}

export function usePipelineOverview() {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(pipelineByStageRef, isAuthenticated ? {} : "skip");
}

export function useRecentActivity(limit?: number) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    recentActivityRef,
    isAuthenticated ? { limit } : "skip"
  );
}

export function useDashboardUpcomingTasks(limit?: number) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    upcomingTasksRef,
    isAuthenticated ? { limit } : "skip"
  );
}

export function useDealsClosingSoon(daysAhead?: number, limit?: number) {
  const { isAuthenticated } = useConvexAuth();
  return useQuery(
    dealsClosingSoonRef,
    isAuthenticated ? { daysAhead, limit } : "skip"
  );
}
