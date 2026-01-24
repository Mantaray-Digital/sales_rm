import type {
  PipelineMetrics,
  StageMetrics,
  PerformanceMetrics,
  RevenueDataPoint,
  TeamMember,
} from "@/components/sections/analytics-reporting/types";

// ============================================================================
// Types
// ============================================================================

export interface AnalyticsExportData {
  pipelineMetrics: PipelineMetrics;
  stageMetrics: StageMetrics[];
  performanceMetrics: PerformanceMetrics;
  revenueData: RevenueDataPoint[];
  teamPerformance: TeamMember[];
  period: string;
  exportedAt: string;
}

// ============================================================================
// CSV Export
// ============================================================================

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

function escapeCSV(value: string | number | undefined | null): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function generateCSVContent(data: AnalyticsExportData): string {
  const lines: string[] = [];

  // Header
  lines.push(`SalesRM Analytics Report`);
  lines.push(`Period: ${data.period}`);
  lines.push(`Exported: ${data.exportedAt}`);
  lines.push("");

  // Pipeline Metrics
  lines.push("=== Pipeline Metrics ===");
  lines.push("Metric,Value");
  lines.push(`Total Pipeline Value,${formatCurrency(data.pipelineMetrics.totalValue)}`);
  lines.push(`Weighted Forecast,${formatCurrency(data.pipelineMetrics.weightedValue)}`);
  lines.push(`Total Deals,${data.pipelineMetrics.dealCount}`);
  lines.push(`Active Deals,${data.pipelineMetrics.activeDeals}`);
  lines.push(`Won Deals,${data.pipelineMetrics.wonDeals}`);
  lines.push(`Lost Deals,${data.pipelineMetrics.lostDeals}`);
  lines.push(`Average Deal Size,${formatCurrency(data.pipelineMetrics.averageDealSize)}`);
  lines.push(`Total Revenue,${formatCurrency(data.pipelineMetrics.totalRevenue)}`);
  lines.push(`Projected Revenue,${formatCurrency(data.pipelineMetrics.projectedRevenue)}`);
  lines.push("");

  // Performance Metrics
  lines.push("=== Performance Metrics ===");
  lines.push("Metric,Value,Trend");
  lines.push(`Win Rate,${data.performanceMetrics.winRate}%,${data.performanceMetrics.trend.winRate > 0 ? "+" : ""}${data.performanceMetrics.trend.winRate}%`);
  lines.push(`Loss Rate,${data.performanceMetrics.lossRate}%,`);
  lines.push(`Average Deal Size,${formatCurrency(data.performanceMetrics.averageDealSize)},${data.performanceMetrics.trend.averageDealSize > 0 ? "+" : ""}${data.performanceMetrics.trend.averageDealSize}%`);
  lines.push(`Average Sales Cycle,${data.performanceMetrics.averageSalesCycle} days,${data.performanceMetrics.trend.salesCycle > 0 ? "+" : ""}${data.performanceMetrics.trend.salesCycle}%`);
  lines.push(`Conversion Rate,${data.performanceMetrics.conversionRate}%,${data.performanceMetrics.trend.conversionRate > 0 ? "+" : ""}${data.performanceMetrics.trend.conversionRate}%`);
  lines.push(`Pipeline Velocity,${formatCurrency(data.performanceMetrics.pipelineVelocity)}/day,`);
  lines.push(`Quota Attainment,${data.performanceMetrics.quotaAttainment}%,`);
  lines.push(`Active Opportunities,${data.performanceMetrics.activeOpportunities},`);
  lines.push(`Closed This Period,${data.performanceMetrics.closedThisMonth},`);
  lines.push("");

  // Stage Metrics
  lines.push("=== Pipeline by Stage ===");
  lines.push("Stage,Probability,Deals,Total Value,Weighted Value,Conversion Rate");
  for (const stage of data.stageMetrics) {
    lines.push(
      `${escapeCSV(stage.stageName)},${stage.probability}%,${stage.dealCount},${formatCurrency(stage.totalValue)},${formatCurrency(stage.weightedValue)},${stage.conversionRate}%`
    );
  }
  lines.push("");

  // Revenue Data
  lines.push("=== Revenue Trend ===");
  lines.push("Month,Projected,Actual");
  for (const point of data.revenueData) {
    lines.push(`${point.month},${formatCurrency(point.projected)},${formatCurrency(point.actual)}`);
  }
  lines.push("");

  // Team Performance
  lines.push("=== Team Performance ===");
  lines.push("Rank,Name,Revenue,Quota,Attainment,Deals Won,Deals Pending,Win Rate,Avg Deal Size");
  for (const member of data.teamPerformance) {
    lines.push(
      `${member.rank},${escapeCSV(member.name)},${formatCurrency(member.revenue)},${formatCurrency(member.quota)},${member.attainment}%,${member.dealsWon},${member.dealsPending},${member.winRate}%,${formatCurrency(member.averageDealSize)}`
    );
  }

  return lines.join("\n");
}

export function exportToCSV(data: AnalyticsExportData): void {
  const content = generateCSVContent(data);
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.href = url;
  link.download = `salesrm-analytics-${data.period}-${new Date().toISOString().split("T")[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ============================================================================
// PDF Export
// ============================================================================

function generatePDFHTML(data: AnalyticsExportData): string {
  const formatMonth = (monthString: string) => {
    const date = new Date(monthString + "-01");
    return date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
  };

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>SalesRM Analytics Report</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #18181b;
      padding: 40px;
      max-width: 1000px;
      margin: 0 auto;
    }
    h1 { font-size: 28px; margin-bottom: 8px; color: #f97316; }
    h2 { font-size: 18px; margin: 24px 0 12px; color: #3f3f46; border-bottom: 2px solid #f97316; padding-bottom: 4px; }
    .header { margin-bottom: 32px; }
    .meta { color: #71717a; font-size: 14px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
    .card { background: #fafafa; border: 1px solid #e4e4e7; border-radius: 8px; padding: 16px; }
    .card-title { font-size: 12px; color: #71717a; margin-bottom: 4px; }
    .card-value { font-size: 24px; font-weight: 700; }
    .card-trend { font-size: 12px; margin-top: 4px; }
    .trend-up { color: #16a34a; }
    .trend-down { color: #dc2626; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
    th, td { padding: 10px 12px; text-align: left; border-bottom: 1px solid #e4e4e7; }
    th { background: #f4f4f5; font-weight: 600; font-size: 12px; text-transform: uppercase; color: #52525b; }
    td { font-size: 14px; }
    .text-right { text-align: right; }
    .rank { 
      width: 28px; height: 28px; border-radius: 50%; 
      display: inline-flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 12px;
    }
    .rank-1 { background: #fef3c7; color: #92400e; }
    .rank-2 { background: #e4e4e7; color: #3f3f46; }
    .rank-3 { background: #ffedd5; color: #c2410c; }
    .rank-other { background: #f4f4f5; color: #71717a; }
    .attainment-high { color: #16a34a; font-weight: 600; }
    .attainment-mid { color: #d97706; font-weight: 600; }
    .attainment-low { color: #dc2626; font-weight: 600; }
    .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e4e4e7; color: #a1a1aa; font-size: 12px; text-align: center; }
    @media print {
      body { padding: 20px; }
      .card { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>SalesRM Analytics Report</h1>
    <p class="meta">Period: ${data.period.charAt(0).toUpperCase() + data.period.slice(1)} | Exported: ${data.exportedAt}</p>
  </div>

  <h2>Key Metrics</h2>
  <div class="grid">
    <div class="card">
      <div class="card-title">Total Pipeline</div>
      <div class="card-value">${formatCurrency(data.pipelineMetrics.totalValue)}</div>
    </div>
    <div class="card">
      <div class="card-title">Weighted Forecast</div>
      <div class="card-value">${formatCurrency(data.pipelineMetrics.weightedValue)}</div>
    </div>
    <div class="card">
      <div class="card-title">Win Rate</div>
      <div class="card-value">${data.performanceMetrics.winRate}%</div>
      <div class="card-trend ${data.performanceMetrics.trend.winRate >= 0 ? "trend-up" : "trend-down"}">
        ${data.performanceMetrics.trend.winRate >= 0 ? "↑" : "↓"} ${Math.abs(data.performanceMetrics.trend.winRate)}%
      </div>
    </div>
    <div class="card">
      <div class="card-title">Avg Deal Size</div>
      <div class="card-value">${formatCurrency(data.performanceMetrics.averageDealSize)}</div>
      <div class="card-trend ${data.performanceMetrics.trend.averageDealSize >= 0 ? "trend-up" : "trend-down"}">
        ${data.performanceMetrics.trend.averageDealSize >= 0 ? "↑" : "↓"} ${Math.abs(data.performanceMetrics.trend.averageDealSize)}%
      </div>
    </div>
  </div>

  <div class="grid">
    <div class="card">
      <div class="card-title">Sales Cycle</div>
      <div class="card-value">${data.performanceMetrics.averageSalesCycle} days</div>
    </div>
    <div class="card">
      <div class="card-title">Conversion Rate</div>
      <div class="card-value">${data.performanceMetrics.conversionRate}%</div>
    </div>
    <div class="card">
      <div class="card-title">Pipeline Velocity</div>
      <div class="card-value">${formatCurrency(data.performanceMetrics.pipelineVelocity)}/day</div>
    </div>
    <div class="card">
      <div class="card-title">Quota Attainment</div>
      <div class="card-value">${data.performanceMetrics.quotaAttainment}%</div>
    </div>
  </div>

  <h2>Pipeline by Stage</h2>
  <table>
    <thead>
      <tr>
        <th>Stage</th>
        <th class="text-right">Probability</th>
        <th class="text-right">Deals</th>
        <th class="text-right">Total Value</th>
        <th class="text-right">Weighted Value</th>
      </tr>
    </thead>
    <tbody>
      ${data.stageMetrics
        .filter(s => s.probability > 0 && s.probability < 100)
        .map(stage => `
        <tr>
          <td>${stage.stageName}</td>
          <td class="text-right">${stage.probability}%</td>
          <td class="text-right">${stage.dealCount}</td>
          <td class="text-right">${formatCurrency(stage.totalValue)}</td>
          <td class="text-right">${formatCurrency(stage.weightedValue)}</td>
        </tr>
      `).join("")}
    </tbody>
  </table>

  <h2>Revenue Trend</h2>
  <table>
    <thead>
      <tr>
        <th>Month</th>
        <th class="text-right">Projected</th>
        <th class="text-right">Actual</th>
        <th class="text-right">Variance</th>
      </tr>
    </thead>
    <tbody>
      ${data.revenueData.slice(-6).map(point => {
        const variance = point.actual > 0 ? Math.round(((point.actual - point.projected) / point.projected) * 100) : 0;
        return `
        <tr>
          <td>${formatMonth(point.month)}</td>
          <td class="text-right">${formatCurrency(point.projected)}</td>
          <td class="text-right">${point.actual > 0 ? formatCurrency(point.actual) : "-"}</td>
          <td class="text-right ${variance >= 0 ? "trend-up" : "trend-down"}">${point.actual > 0 ? `${variance >= 0 ? "+" : ""}${variance}%` : "-"}</td>
        </tr>
      `}).join("")}
    </tbody>
  </table>

  <h2>Team Performance</h2>
  <table>
    <thead>
      <tr>
        <th>Rank</th>
        <th>Name</th>
        <th class="text-right">Revenue</th>
        <th class="text-right">Quota</th>
        <th class="text-right">Attainment</th>
        <th class="text-right">Deals Won</th>
        <th class="text-right">Win Rate</th>
      </tr>
    </thead>
    <tbody>
      ${data.teamPerformance.map(member => `
        <tr>
          <td>
            <span class="rank ${member.rank === 1 ? "rank-1" : member.rank === 2 ? "rank-2" : member.rank === 3 ? "rank-3" : "rank-other"}">
              ${member.rank}
            </span>
          </td>
          <td>${member.name}</td>
          <td class="text-right">${formatCurrency(member.revenue)}</td>
          <td class="text-right">${formatCurrency(member.quota)}</td>
          <td class="text-right ${member.attainment >= 100 ? "attainment-high" : member.attainment >= 80 ? "attainment-mid" : "attainment-low"}">${member.attainment}%</td>
          <td class="text-right">${member.dealsWon}</td>
          <td class="text-right">${member.winRate}%</td>
        </tr>
      `).join("")}
    </tbody>
  </table>

  <div class="footer">
    Generated by SalesRM | ${new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
  </div>
</body>
</html>
`;
}

export function exportToPDF(data: AnalyticsExportData): void {
  const html = generatePDFHTML(data);
  
  // Open in new window for printing
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Please allow popups to export PDF");
    return;
  }
  
  printWindow.document.write(html);
  printWindow.document.close();
  
  // Wait for content to load then trigger print
  printWindow.onload = () => {
    printWindow.print();
  };
}
