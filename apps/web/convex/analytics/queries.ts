import { v } from "convex/values";
import { query } from "../_generated/server";
import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";

// Helper to get authenticated user
async function getAuthenticatedUser(
  ctx: { db: any },
  sessionId: Id<"sessions">
) {
  const session = await ctx.db.get(sessionId);
  if (!session || session.expiresAt < Date.now()) {
    throw new ConvexError("Unauthorized");
  }

  const user = await ctx.db.get(session.userId);
  if (!user || user.deletedAt) {
    throw new ConvexError("User not found");
  }

  return user;
}

// Helper to get period boundaries
function getPeriodBoundaries(
  period: "week" | "month" | "quarter" | "year",
  customRange?: { start: number; end: number }
): { start: number; end: number; previousStart: number; previousEnd: number } {
  const now = Date.now();
  const currentDate = new Date(now);
  let start: number;
  let end = now;
  let previousStart: number;
  let previousEnd: number;

  if (customRange) {
    start = customRange.start;
    end = customRange.end;
    const duration = end - start;
    previousStart = start - duration;
    previousEnd = start;
  } else {
    switch (period) {
      case "week":
        const dayOfWeek = currentDate.getDay();
        start = new Date(
          currentDate.getFullYear(),
          currentDate.getMonth(),
          currentDate.getDate() - dayOfWeek
        ).getTime();
        previousStart = start - 7 * 24 * 60 * 60 * 1000;
        previousEnd = start;
        break;
      case "month":
        start = new Date(
          currentDate.getFullYear(),
          currentDate.getMonth(),
          1
        ).getTime();
        previousStart = new Date(
          currentDate.getFullYear(),
          currentDate.getMonth() - 1,
          1
        ).getTime();
        previousEnd = start;
        break;
      case "quarter":
        const quarterMonth = Math.floor(currentDate.getMonth() / 3) * 3;
        start = new Date(
          currentDate.getFullYear(),
          quarterMonth,
          1
        ).getTime();
        previousStart = new Date(
          currentDate.getFullYear(),
          quarterMonth - 3,
          1
        ).getTime();
        previousEnd = start;
        break;
      case "year":
        start = new Date(currentDate.getFullYear(), 0, 1).getTime();
        previousStart = new Date(
          currentDate.getFullYear() - 1,
          0,
          1
        ).getTime();
        previousEnd = start;
        break;
    }
  }

  return { start, end, previousStart, previousEnd };
}

/**
 * Get pipeline metrics - total value, weighted, deal counts, avg deal size
 */
export const pipelineMetrics = query({
  args: {
    sessionId: v.id("sessions"),
    period: v.optional(
      v.union(
        v.literal("week"),
        v.literal("month"),
        v.literal("quarter"),
        v.literal("year")
      )
    ),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx, args.sessionId);
    const period = args.period || "month";

    const deals = await ctx.db
      .query("deals")
      .withIndex("by_organization", (q: any) =>
        q.eq("organizationId", user.organizationId)
      )
      .filter((q: any) => q.eq(q.field("deletedAt"), undefined))
      .collect();

    const openDeals = deals.filter((d: any) => d.status === "OPEN");
    const wonDeals = deals.filter((d: any) => d.status === "WON");
    const lostDeals = deals.filter((d: any) => d.status === "LOST");

    const totalValue = openDeals.reduce((sum: number, d: any) => sum + d.value, 0);
    const weightedValue = openDeals.reduce(
      (sum: number, d: any) => sum + d.weightedValue,
      0
    );
    const totalRevenue = wonDeals.reduce((sum: number, d: any) => sum + d.value, 0);

    // Calculate projected revenue (weighted value of open deals)
    const projectedRevenue = weightedValue;

    const averageDealSize =
      wonDeals.length > 0 ? Math.round(totalRevenue / wonDeals.length) : 0;

    return {
      totalValue,
      weightedValue,
      dealCount: deals.length,
      activeDeals: openDeals.length,
      wonDeals: wonDeals.length,
      lostDeals: lostDeals.length,
      averageDealSize,
      totalRevenue,
      projectedRevenue,
    };
  },
});

/**
 * Get stage metrics - per-stage breakdown with conversion rates
 */
export const stageMetrics = query({
  args: {
    sessionId: v.id("sessions"),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx, args.sessionId);

    const [stages, deals] = await Promise.all([
      ctx.db
        .query("dealStages")
        .withIndex("by_organization", (q: any) =>
          q.eq("organizationId", user.organizationId)
        )
        .collect(),
      ctx.db
        .query("deals")
        .withIndex("by_organization", (q: any) =>
          q.eq("organizationId", user.organizationId)
        )
        .filter((q: any) => q.eq(q.field("deletedAt"), undefined))
        .collect(),
    ]);

    // Sort stages by order
    stages.sort((a: any, b: any) => a.order - b.order);

    const openDeals = deals.filter((d: any) => d.status === "OPEN");
    const totalOpenDeals = openDeals.length;

    const stageMetrics = stages.map((stage: any, index: number) => {
      const stageDeals = openDeals.filter((d: any) => d.stageId === stage._id);
      const totalValue = stageDeals.reduce((sum: number, d: any) => sum + d.value, 0);
      const weightedValue = stageDeals.reduce(
        (sum: number, d: any) => sum + d.weightedValue,
        0
      );

      // Calculate conversion rate (deals that moved past this stage)
      const dealsInLaterStages = openDeals.filter((d: any) => {
        const dealStage = stages.find((s: any) => s._id === d.stageId);
        return dealStage && dealStage.order > stage.order;
      }).length;

      const conversionRate =
        stageDeals.length > 0
          ? Math.round(
              ((stageDeals.length + dealsInLaterStages) / totalOpenDeals) * 100
            )
          : 0;

      return {
        stageId: stage._id,
        stageName: stage.name,
        probability: stage.probability,
        dealCount: stageDeals.length,
        totalValue,
        weightedValue,
        conversionRate,
      };
    });

    return stageMetrics;
  },
});

/**
 * Get performance metrics - win rate, sales cycle, velocity, quota attainment with trends
 */
export const performanceMetrics = query({
  args: {
    sessionId: v.id("sessions"),
    period: v.optional(
      v.union(
        v.literal("week"),
        v.literal("month"),
        v.literal("quarter"),
        v.literal("year")
      )
    ),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx, args.sessionId);
    const period = args.period || "month";
    const { start, end, previousStart, previousEnd } =
      getPeriodBoundaries(period);

    const deals = await ctx.db
      .query("deals")
      .withIndex("by_organization", (q: any) =>
        q.eq("organizationId", user.organizationId)
      )
      .filter((q: any) => q.eq(q.field("deletedAt"), undefined))
      .collect();

    // Current period closed deals
    const currentClosedDeals = deals.filter(
      (d: any) =>
        (d.status === "WON" || d.status === "LOST") &&
        d.closedAt &&
        d.closedAt >= start &&
        d.closedAt <= end
    );

    const currentWonDeals = currentClosedDeals.filter((d: any) => d.status === "WON");
    const currentLostDeals = currentClosedDeals.filter((d: any) => d.status === "LOST");

    // Previous period closed deals
    const previousClosedDeals = deals.filter(
      (d: any) =>
        (d.status === "WON" || d.status === "LOST") &&
        d.closedAt &&
        d.closedAt >= previousStart &&
        d.closedAt < previousEnd
    );

    const previousWonDeals = previousClosedDeals.filter((d: any) => d.status === "WON");

    // Current metrics
    const winRate =
      currentClosedDeals.length > 0
        ? Math.round(
            (currentWonDeals.length / currentClosedDeals.length) * 100
          )
        : 0;

    const lossRate =
      currentClosedDeals.length > 0
        ? Math.round(
            (currentLostDeals.length / currentClosedDeals.length) * 100
          )
        : 0;

    const currentTotalRevenue = currentWonDeals.reduce(
      (sum: number, d: any) => sum + d.value,
      0
    );
    const averageDealSize =
      currentWonDeals.length > 0
        ? Math.round(currentTotalRevenue / currentWonDeals.length)
        : 0;

    // Average sales cycle (days from creation to close)
    const salesCycles = currentWonDeals
      .map((d: any) => {
        const createdAt = d.createdAt || d._creationTime;
        const closedAt = d.closedAt;
        return (closedAt - createdAt) / (1000 * 60 * 60 * 24);
      })
      .filter((days: number) => days > 0);

    const averageSalesCycle =
      salesCycles.length > 0
        ? Math.round(
            salesCycles.reduce((a: number, b: number) => a + b, 0) / salesCycles.length
          )
        : 0;

    // Open deals for conversion rate
    const openDeals = deals.filter((d: any) => d.status === "OPEN");
    const conversionRate =
      deals.length > 0
        ? Math.round(
            (currentWonDeals.length / (openDeals.length + currentClosedDeals.length)) *
              100
          )
        : 0;

    // Pipeline velocity (revenue / avg sales cycle)
    const pipelineVelocity =
      averageSalesCycle > 0
        ? Math.round(currentTotalRevenue / averageSalesCycle)
        : 0;

    // Quota attainment (assuming 100k quota per month as placeholder)
    const monthlyQuota = 100000;
    const quotaAttainment = Math.min(
      100,
      Math.round((currentTotalRevenue / monthlyQuota) * 100)
    );

    // Previous period metrics for trends
    const previousWinRate =
      previousClosedDeals.length > 0
        ? Math.round(
            (previousWonDeals.length / previousClosedDeals.length) * 100
          )
        : 0;

    const previousTotalRevenue = previousWonDeals.reduce(
      (sum: number, d: any) => sum + d.value,
      0
    );
    const previousAvgDealSize =
      previousWonDeals.length > 0
        ? Math.round(previousTotalRevenue / previousWonDeals.length)
        : 0;

    const previousSalesCycles = previousWonDeals
      .map((d: any) => {
        const createdAt = d.createdAt || d._creationTime;
        const closedAt = d.closedAt;
        return (closedAt - createdAt) / (1000 * 60 * 60 * 24);
      })
      .filter((days: number) => days > 0);

    const previousAvgSalesCycle =
      previousSalesCycles.length > 0
        ? Math.round(
            previousSalesCycles.reduce((a: number, b: number) => a + b, 0) /
              previousSalesCycles.length
          )
        : 0;

    // Calculate trends (percentage change)
    const winRateTrend =
      previousWinRate > 0
        ? Math.round(((winRate - previousWinRate) / previousWinRate) * 100)
        : 0;

    const avgDealSizeTrend =
      previousAvgDealSize > 0
        ? Math.round(
            ((averageDealSize - previousAvgDealSize) / previousAvgDealSize) *
              100
          )
        : 0;

    // Negative trend is good for sales cycle (shorter is better)
    const salesCycleTrend =
      previousAvgSalesCycle > 0
        ? Math.round(
            ((previousAvgSalesCycle - averageSalesCycle) /
              previousAvgSalesCycle) *
              100
          )
        : 0;

    const previousConversionRate =
      previousClosedDeals.length > 0
        ? Math.round((previousWonDeals.length / previousClosedDeals.length) * 100)
        : 0;

    const conversionRateTrend =
      previousConversionRate > 0
        ? Math.round(
            ((conversionRate - previousConversionRate) / previousConversionRate) *
              100
          )
        : 0;

    return {
      winRate,
      lossRate,
      averageDealSize,
      averageSalesCycle,
      conversionRate,
      activeOpportunities: openDeals.length,
      closedThisMonth: currentClosedDeals.length,
      pipelineVelocity,
      quotaAttainment,
      trend: {
        winRate: winRateTrend,
        averageDealSize: avgDealSizeTrend,
        salesCycle: salesCycleTrend,
        conversionRate: conversionRateTrend,
      },
    };
  },
});

/**
 * Get revenue data - monthly projected vs actual (last 6-12 months)
 */
export const revenueData = query({
  args: {
    sessionId: v.id("sessions"),
    months: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx, args.sessionId);
    const monthsToFetch = args.months || 12;

    const now = new Date();
    const startDate = new Date(
      now.getFullYear(),
      now.getMonth() - monthsToFetch + 1,
      1
    );

    const deals = await ctx.db
      .query("deals")
      .withIndex("by_organization", (q: any) =>
        q.eq("organizationId", user.organizationId)
      )
      .filter((q: any) => q.eq(q.field("deletedAt"), undefined))
      .collect();

    const revenueByMonth: {
      month: string;
      projected: number;
      actual: number;
    }[] = [];

    for (let i = 0; i < monthsToFetch; i++) {
      const monthStart = new Date(
        startDate.getFullYear(),
        startDate.getMonth() + i,
        1
      );
      const monthEnd = new Date(
        startDate.getFullYear(),
        startDate.getMonth() + i + 1,
        0,
        23,
        59,
        59,
        999
      );

      const monthStr = `${monthStart.getFullYear()}-${String(
        monthStart.getMonth() + 1
      ).padStart(2, "0")}`;

      // Actual revenue: won deals closed in this month
      const actualDeals = deals.filter(
        (d: any) =>
          d.status === "WON" &&
          d.closedAt &&
          d.closedAt >= monthStart.getTime() &&
          d.closedAt <= monthEnd.getTime()
      );

      const actual = actualDeals.reduce((sum: number, d: any) => sum + d.value, 0);

      // Projected revenue: weighted value of open deals expected to close in this month
      // OR for past months, use historical data
      let projected = 0;
      if (monthEnd.getTime() >= now.getTime()) {
        // Future or current month: sum weighted values of deals expected to close
        const projectedDeals = deals.filter(
          (d: any) =>
            d.status === "OPEN" &&
            d.expectedCloseDate &&
            d.expectedCloseDate >= monthStart.getTime() &&
            d.expectedCloseDate <= monthEnd.getTime()
        );
        projected = projectedDeals.reduce(
          (sum: number, d: any) => sum + d.weightedValue,
          0
        );
      } else {
        // Past months: use actual as projected for comparison
        projected = actual * 1.1; // 10% buffer for visualization
      }

      revenueByMonth.push({
        month: monthStr,
        projected: Math.round(projected),
        actual: Math.round(actual),
      });
    }

    return revenueByMonth;
  },
});

/**
 * Get team performance - per-user stats with ranking
 */
export const teamPerformance = query({
  args: {
    sessionId: v.id("sessions"),
    period: v.optional(
      v.union(
        v.literal("week"),
        v.literal("month"),
        v.literal("quarter"),
        v.literal("year")
      )
    ),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx, args.sessionId);
    const period = args.period || "month";
    const { start, end } = getPeriodBoundaries(period);

    // Get all users in the organization
    const users = await ctx.db
      .query("users")
      .withIndex("by_organization", (q: any) =>
        q.eq("organizationId", user.organizationId)
      )
      .filter((q: any) => q.eq(q.field("deletedAt"), undefined))
      .collect();

    // Get all deals
    const deals = await ctx.db
      .query("deals")
      .withIndex("by_organization", (q: any) =>
        q.eq("organizationId", user.organizationId)
      )
      .filter((q: any) => q.eq(q.field("deletedAt"), undefined))
      .collect();

    // Calculate metrics per user
    const teamStats = users.map((member: any) => {
      const memberDeals = deals.filter((d: any) => d.ownerId === member._id);

      // Won deals in current period
      const wonDeals = memberDeals.filter(
        (d: any) =>
          d.status === "WON" &&
          d.closedAt &&
          d.closedAt >= start &&
          d.closedAt <= end
      );

      // Lost deals in current period
      const lostDeals = memberDeals.filter(
        (d: any) =>
          d.status === "LOST" &&
          d.closedAt &&
          d.closedAt >= start &&
          d.closedAt <= end
      );

      // Open deals (pending)
      const pendingDeals = memberDeals.filter((d: any) => d.status === "OPEN");

      const revenue = wonDeals.reduce((sum: number, d: any) => sum + d.value, 0);
      const quota = 100000; // Placeholder quota
      const attainment = Math.min(100, Math.round((revenue / quota) * 100));

      const closedCount = wonDeals.length + lostDeals.length;
      const winRate =
        closedCount > 0 ? Math.round((wonDeals.length / closedCount) * 100) : 0;

      const averageDealSize =
        wonDeals.length > 0 ? Math.round(revenue / wonDeals.length) : 0;

      return {
        id: member._id,
        name: member.name,
        quota,
        revenue,
        attainment,
        dealsWon: wonDeals.length,
        dealsPending: pendingDeals.length,
        averageDealSize,
        winRate,
        rank: 0, // Will be calculated after sorting
      };
    });

    // Sort by revenue and assign ranks
    teamStats.sort((a: any, b: any) => b.revenue - a.revenue);
    teamStats.forEach((member: any, index: number) => {
      member.rank = index + 1;
    });

    return teamStats;
  },
});

/**
 * Get deal stages for filtering
 */
export const dealStages = query({
  args: {
    sessionId: v.id("sessions"),
  },
  handler: async (ctx, args) => {
    const user = await getAuthenticatedUser(ctx, args.sessionId);

    const stages = await ctx.db
      .query("dealStages")
      .withIndex("by_organization", (q: any) =>
        q.eq("organizationId", user.organizationId)
      )
      .collect();

    // Sort by order
    stages.sort((a: any, b: any) => a.order - b.order);

    return stages.map((stage: any) => ({
      id: stage._id,
      name: stage.name,
      probability: stage.probability,
    }));
  },
});
