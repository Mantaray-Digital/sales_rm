"use client";

import { useState, useEffect } from "react";
import type { PipelineDealsProps, Deal } from "./types";
import {
  Search,
  Filter,
  Plus,
  ChevronRight,
  Calendar,
  User,
  Building2,
  TrendingUp,
  CheckCircle2,
  Clock,
  Mail,
  Phone,
  MessageSquare,
  X,
  Trash2,
  Tag as TagIcon,
  Settings,
  Trophy,
  XCircle,
  ArrowRight,
  DollarSign,
  PlusCircle,
} from "lucide-react";
import { LogActivityModal } from "@/components/sections/activities-tasks/LogActivityModal";

// Stage colors for kanban column indicators
const STAGE_COLORS = [
  "#3b82f6",
  "#8b5cf6",
  "#f59e0b",
  "#10b981",
  "#ef4444",
  "#6366f1",
  "#ec4899",
  "#14b8a6",
];
// Typography: Space Grotesk (heading & body), JetBrains Mono (mono)
// Colors: orange (primary), amber (secondary), zinc (neutral)

export function PipelineDeals({
  dealStages,
  deals,
  closedDeals = [],
  contacts,
  accounts,
  activities,
  tasks,
  tags,
  pipelineMetrics,
  detailDrawerId = null,
  selectedIds = [],
  onViewDeal,
  onCloseDrawer,
  onCreateDeal,
  onEditDeal,
  onDeleteDeal,
  onMoveDeal,
  onCloseDeal,
  onBulkDelete,
  onBulkTag,
  onBulkAssignOwner,
  onCompleteTask,
  onLogActivity,
  onReopenDeal,
  isAdmin = false,
  onManageStages,
  onManageReasons,
}: PipelineDealsProps & { closedDeals?: any[] }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [draggedDeal, setDraggedDeal] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "activity" | "edit">("overview");
  const [pipelineView, setPipelineView] = useState<"active" | "won" | "lost">("active");
  const [reopenStageId, setReopenStageId] = useState<string | null>(null);
  const [showReopenDialog, setShowReopenDialog] = useState(false);
  const [isLogActivityOpen, setIsLogActivityOpen] = useState(false);

  // Edit form state
  const [editTitle, setEditTitle] = useState("");
  const [editValue, setEditValue] = useState(0);
  const [editExpectedCloseDate, setEditExpectedCloseDate] = useState("");

  // Initialize edit form when deal changes
  useEffect(() => {
    if (detailDrawerId) {
      const deal =
        deals.find((d) => d.id === detailDrawerId) ||
        closedDeals.find((d) => d.id === detailDrawerId);
      if (deal) {
        setEditTitle(deal.title || "");
        setEditValue(deal.value || 0);
        setEditExpectedCloseDate(deal.expectedCloseDate?.split("T")[0] || "");
      }
    }
    // Reset to overview tab when drawer opens
    setActiveTab("overview");
  }, [detailDrawerId, deals, closedDeals]);

  // Filter deals by search query
  const filteredDeals = searchQuery
    ? deals.filter(
        (deal) =>
          deal.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          deal.contactName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          deal.accountName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          deal.owner?.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : deals;

  // Filter closed deals by status and search
  const wonDeals = closedDeals.filter((d) => d.status === "WON");
  const lostDeals = closedDeals.filter((d) => d.status === "LOST");

  const filteredClosedDeals = (pipelineView === "won" ? wonDeals : lostDeals).filter(
    (deal) =>
      !searchQuery ||
      deal.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      deal.contactName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      deal.accountName?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Get deals by stage (from filtered deals)
  const getDealsByStage = (stageId: string) => {
    return filteredDeals.filter((deal) => deal.stageId === stageId);
  };

  // Calculate stage metrics (from filtered deals)
  const getStageMetrics = (stageId: string) => {
    const stageDeals = getDealsByStage(stageId);
    return {
      count: stageDeals.length,
      totalValue: stageDeals.reduce((sum, deal) => sum + deal.value, 0),
    };
  };

  // Get detail drawer deal (search in both active and closed deals)
  const detailDeal = detailDrawerId
    ? deals.find((d) => d.id === detailDrawerId) || closedDeals.find((d) => d.id === detailDrawerId)
    : null;
  const detailActivities = detailDrawerId
    ? activities.filter((a) => a.dealId === detailDrawerId)
    : [];
  const detailTasks = detailDrawerId ? tasks.filter((t) => t.dealId === detailDrawerId) : [];

  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  // Handle drag
  const handleDragStart = (dealId: string) => {
    setDraggedDeal(dealId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (stageId: string) => {
    if (draggedDeal && onMoveDeal) {
      onMoveDeal(draggedDeal, stageId);
      setDraggedDeal(null);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex flex-col">
      {/* Sticky Header — Title + Tabs only */}
      <div className="sticky top-0 z-20 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="pl-14 pr-4 py-3 lg:px-6 lg:py-4">
          {/* Title and Actions */}
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-xl lg:text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                Pipeline & Deals
              </h1>
              <p className="hidden sm:block text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
                Manage your sales opportunities through the pipeline
              </p>
            </div>
            <div className="flex items-center gap-2">
              {isAdmin && onManageReasons && (
                <button
                  onClick={onManageReasons}
                  className="hidden sm:flex items-center gap-2 px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-lg font-medium transition-colors"
                  title="Manage Won/Lost Reasons"
                >
                  <TagIcon className="w-4 h-4" />
                  Reasons
                </button>
              )}
              {isAdmin && onManageStages && (
                <button
                  onClick={onManageStages}
                  className="hidden sm:flex items-center gap-2 px-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-lg font-medium transition-colors"
                  title="Manage Pipeline Stages"
                >
                  <Settings className="w-4 h-4" />
                  Stages
                </button>
              )}
              <button
                onClick={onCreateDeal}
                className="flex items-center gap-2 px-3 py-2 lg:px-4 lg:py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Add Deal</span>
              </button>
            </div>
          </div>

          {/* View Tabs */}
          <div className="flex gap-1 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-lg w-fit overflow-x-auto max-w-full">
            <button
              onClick={() => setPipelineView("active")}
              className={`px-3 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                pipelineView === "active"
                  ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 shadow-sm"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
              }`}
            >
              <span className="hidden sm:inline">Active </span>Pipeline
              <span className="ml-2 px-1.5 py-0.5 text-xs rounded bg-zinc-200 dark:bg-zinc-700">
                {deals.length}
              </span>
            </button>
            <button
              onClick={() => setPipelineView("won")}
              className={`px-3 py-2 text-sm font-medium rounded-md transition-colors flex items-center gap-1 whitespace-nowrap ${
                pipelineView === "won"
                  ? "bg-white dark:bg-zinc-900 text-green-600 dark:text-green-400 shadow-sm"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              Won
              <span className="ml-1 px-1.5 py-0.5 text-xs rounded bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-300">
                {wonDeals.length}
              </span>
            </button>
            <button
              onClick={() => setPipelineView("lost")}
              className={`px-3 py-2 text-sm font-medium rounded-md transition-colors flex items-center gap-1 whitespace-nowrap ${
                pipelineView === "lost"
                  ? "bg-white dark:bg-zinc-900 text-red-600 dark:text-red-400 shadow-sm"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
              }`}
            >
              <XCircle className="w-3.5 h-3.5" />
              Lost
              <span className="ml-1 px-1.5 py-0.5 text-xs rounded bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-300">
                {lostDeals.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable content — Metrics, Search, Filters */}
      <div className="px-4 pt-3 lg:px-6 lg:pt-4">
        {/* Pipeline Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-3 lg:p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
              <DollarSign className="w-3.5 h-3.5 text-orange-500" />
              Pipeline Value
            </div>
            <div className="text-lg lg:text-2xl font-bold text-orange-500">
              {formatCurrency(pipelineMetrics.totalValue)}
            </div>
          </div>
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-3 lg:p-4">
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
              Weighted Value
            </div>
            <div className="text-lg lg:text-2xl font-bold text-zinc-900 dark:text-zinc-50">
              {formatCurrency(pipelineMetrics.weightedValue)}
            </div>
          </div>
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-3 lg:p-4">
            <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
              Active Deals
            </div>
            <div className="text-lg lg:text-2xl font-bold text-zinc-900 dark:text-zinc-50">
              {pipelineMetrics.activeDeals}
            </div>
          </div>
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-3 lg:p-4">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
              <TrendingUp className="w-3.5 h-3.5 text-green-500" />
              Win Rate
            </div>
            <div className="text-lg lg:text-2xl font-bold text-green-500">
              {pipelineMetrics.winRate}%
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
            <input
              type="text"
              placeholder="Search deals..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-50 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-50 rounded-lg font-medium transition-colors"
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>
        </div>

        {/* Bulk Actions Bar */}
        {selectedIds.length > 0 && (
          <div className="mb-4 flex items-center justify-between p-4 bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded-lg">
            <span className="text-sm font-medium text-orange-900 dark:text-orange-100">
              {selectedIds.length} deal{selectedIds.length > 1 ? "s" : ""} selected
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => onBulkDelete?.(selectedIds)}
                className="px-3 py-1.5 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Kanban Board - Active Pipeline View */}
      {pipelineView === "active" && (
        <div className="flex-1 flex items-stretch gap-4 px-4 lg:px-6 pb-20 lg:pb-4 pt-2 overflow-x-auto min-h-[55vh] lg:min-h-0">
          {/* Show message if no stages */}
          {dealStages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center w-full">
              <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-950/30 flex items-center justify-center mb-4">
                <svg
                  className="w-8 h-8 text-amber-600 dark:text-amber-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                No Pipeline Stages Found
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md mb-4">
                Pipeline stages could not be loaded. This might be a temporary issue. Check the
                browser console for more details.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 text-sm font-medium bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
              >
                Refresh Page
              </button>
            </div>
          ) : (
            dealStages.map((stage, stageIndex) => {
              const stageDeals = getDealsByStage(stage.id);
              const metrics = getStageMetrics(stage.id);
              const stageColor = STAGE_COLORS[stageIndex % STAGE_COLORS.length];

              return (
                <div
                  key={stage.id}
                  onDragOver={handleDragOver}
                  onDrop={() => handleDrop(stage.id)}
                  className="w-72 flex-shrink-0 sm:w-80 lg:w-80 xl:w-80 2xl:w-96 flex flex-col"
                >
                  <div className="bg-zinc-100/50 dark:bg-zinc-900/50 rounded-xl overflow-hidden border border-zinc-200/50 dark:border-zinc-800/50 flex flex-col flex-1">
                    {/* Colored top bar */}
                    <div className="h-1 flex-shrink-0" style={{ backgroundColor: stageColor }} />

                    {/* Column header */}
                    <div className="px-4 pt-3 pb-2 flex-shrink-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ backgroundColor: stageColor }}
                          />
                          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                            {stage.name}
                          </h3>
                          <span className="text-xs font-medium bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300 px-1.5 py-0.5 rounded-full">
                            {metrics.count}
                          </span>
                        </div>
                        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap ml-2">
                          {stage.probability}% • {formatCurrency(metrics.totalValue)}
                        </span>
                      </div>
                    </div>

                    {/* Scrollable card area */}
                    <div className="px-3 pb-3 space-y-3 flex-1 overflow-y-auto flex flex-col">
                      {stageDeals.length === 0 ? (
                        <div className="border-2 border-dashed border-zinc-200 dark:border-zinc-700 rounded-lg p-6 text-center mt-1 flex-1 flex flex-col items-center justify-center min-h-[120px]">
                          <p className="text-sm text-zinc-400 dark:text-zinc-500">No deals yet</p>
                          <p className="text-xs text-zinc-300 dark:text-zinc-600 mt-1">
                            Drag a deal here
                          </p>
                        </div>
                      ) : (
                        stageDeals.map((deal) => (
                          <div
                            key={deal.id}
                            draggable
                            onDragStart={() => handleDragStart(deal.id)}
                            onClick={() => onViewDeal?.(deal.id)}
                            className="bg-white dark:bg-zinc-900 rounded-xl p-4 border border-zinc-200 dark:border-zinc-800 border-l-2 hover:shadow-lg hover:border-orange-300 dark:hover:border-orange-700 transition-all cursor-move group"
                            style={{ borderLeftColor: stageColor }}
                          >
                            {/* Deal Title and Value */}
                            <div className="mb-3">
                              <div className="flex items-start justify-between mb-1">
                                <h4 className="font-semibold text-zinc-900 dark:text-zinc-50 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors line-clamp-2 flex-1">
                                  {deal.title}
                                </h4>
                                <ChevronRight className="w-4 h-4 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 ml-2" />
                              </div>
                              <div className="flex items-baseline gap-2">
                                <span className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
                                  {formatCurrency(deal.value)}
                                </span>
                                <span className="text-xs text-zinc-500">
                                  • {formatCurrency(deal.weightedValue)} wtd
                                </span>
                              </div>
                            </div>

                            {/* Contact and Account */}
                            <div className="space-y-1.5 mb-3 text-sm">
                              <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                                <User className="w-3.5 h-3.5" />
                                <span className="line-clamp-1">{deal.contactName}</span>
                              </div>
                              <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                                <Building2 className="w-3.5 h-3.5" />
                                <span className="line-clamp-1">{deal.accountName}</span>
                              </div>
                            </div>

                            {/* Tags */}
                            {deal.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mb-3">
                                {deal.tags.slice(0, 2).map((tagName) => {
                                  const tag = tags.find((t) => t.name === tagName);
                                  return (
                                    <span
                                      key={tagName}
                                      className={`px-2 py-0.5 text-xs font-medium rounded bg-${tag?.color}-100 dark:bg-${tag?.color}-950/30 text-${tag?.color}-700 dark:text-${tag?.color}-300`}
                                    >
                                      {tagName}
                                    </span>
                                  );
                                })}
                                {deal.tags.length > 2 && (
                                  <span className="px-2 py-0.5 text-xs font-medium rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                                    +{deal.tags.length - 2}
                                  </span>
                                )}
                              </div>
                            )}

                            {/* Next Activity or Last Contacted */}
                            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
                              {deal.nextActivity ? (
                                <div className="flex items-start gap-2 text-xs text-orange-600 dark:text-orange-400">
                                  <Clock className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                                  <span className="line-clamp-2">{deal.nextActivity}</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2 text-xs text-zinc-500">
                                  <Calendar className="w-3.5 h-3.5" />
                                  <span>Last contacted {formatDate(deal.lastContactedAt)}</span>
                                </div>
                              )}
                            </div>

                            {/* Owner and Probability */}
                            <div className="mt-3 flex items-center justify-between">
                              <span className="text-xs text-zinc-500">Owner: {deal.owner}</span>
                              <span
                                className="px-2 py-0.5 text-xs font-bold rounded-full"
                                style={{ backgroundColor: `${stageColor}20`, color: stageColor }}
                              >
                                {deal.probability}%
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Closed Deals List View - Won/Lost */}
      {(pipelineView === "won" || pipelineView === "lost") && (
        <div className="p-6">
          {filteredClosedDeals.length > 0 ? (
            <div className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                    <th className="text-left px-6 py-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Deal
                    </th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Value
                    </th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Contact
                    </th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Account
                    </th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Closed Date
                    </th>
                    <th className="text-left px-6 py-3 text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Reason
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {filteredClosedDeals.map((deal) => (
                    <tr
                      key={deal.id}
                      onClick={() => onViewDeal?.(deal.id)}
                      className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              pipelineView === "won"
                                ? "bg-green-100 dark:bg-green-950/30"
                                : "bg-red-100 dark:bg-red-950/30"
                            }`}
                          >
                            {pipelineView === "won" ? (
                              <Trophy className="w-4 h-4 text-green-600 dark:text-green-400" />
                            ) : (
                              <XCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                            )}
                          </div>
                          <span className="font-medium text-zinc-900 dark:text-zinc-50">
                            {deal.title}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-semibold text-zinc-900 dark:text-zinc-50">
                          {formatCurrency(deal.value)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-zinc-600 dark:text-zinc-400">
                        {deal.contactName}
                      </td>
                      <td className="px-6 py-4 text-zinc-600 dark:text-zinc-400">
                        {deal.accountName}
                      </td>
                      <td className="px-6 py-4 text-zinc-600 dark:text-zinc-400">
                        {deal.actualCloseDate ? formatDate(deal.actualCloseDate) : "-"}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded ${
                            pipelineView === "won"
                              ? "bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-300"
                              : "bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-300"
                          }`}
                        >
                          {deal.wonReason || deal.lostReason || "No reason"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-16">
              <div
                className={`w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center ${
                  pipelineView === "won"
                    ? "bg-green-100 dark:bg-green-950/30"
                    : "bg-red-100 dark:bg-red-950/30"
                }`}
              >
                {pipelineView === "won" ? (
                  <Trophy className="w-8 h-8 text-green-600 dark:text-green-400" />
                ) : (
                  <XCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
                )}
              </div>
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 mb-2">
                No {pipelineView === "won" ? "won" : "lost"} deals yet
              </h3>
              <p className="text-zinc-600 dark:text-zinc-400">
                {pipelineView === "won"
                  ? "Deals marked as won will appear here"
                  : "Deals marked as lost will appear here"}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Side Drawer */}
      {detailDeal && (
        <div className="fixed inset-0 z-50 flex items-start justify-end">
          {/* Backdrop */}
          <div onClick={onCloseDrawer} className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

          {/* Drawer */}
          <div className="relative w-full max-w-2xl h-full bg-white dark:bg-zinc-900 shadow-2xl overflow-y-auto animate-in slide-in-from-right duration-300">
            {/* Drawer Header */}
            <div className="sticky top-0 z-10 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-2">
                    {detailDeal.title}
                  </h2>
                  <div className="flex items-center gap-2">
                    {detailDeal.status === "WON" ? (
                      <span className="px-3 py-1 text-sm font-medium rounded-full bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-300 flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5" />
                        Won
                      </span>
                    ) : detailDeal.status === "LOST" ? (
                      <span className="px-3 py-1 text-sm font-medium rounded-full bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-300 flex items-center gap-1">
                        <XCircle className="w-3.5 h-3.5" />
                        Lost
                      </span>
                    ) : (
                      <>
                        <span className="px-3 py-1 text-sm font-medium rounded-full bg-orange-100 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300">
                          {dealStages.find((s) => s.id === detailDeal.stageId)?.name}
                        </span>
                        <span className="text-sm text-zinc-500">
                          {detailDeal.probability}% probability
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <button
                  onClick={onCloseDrawer}
                  className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex gap-1 border-b border-zinc-200 dark:border-zinc-800">
                <button
                  onClick={() => setActiveTab("overview")}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === "overview"
                      ? "text-orange-600 dark:text-orange-400 border-b-2 border-orange-500"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
                  }`}
                >
                  Overview
                </button>
                <button
                  onClick={() => setActiveTab("activity")}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === "activity"
                      ? "text-orange-600 dark:text-orange-400 border-b-2 border-orange-500"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
                  }`}
                >
                  Activity History
                </button>
                <button
                  onClick={() => setActiveTab("edit")}
                  className={`px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === "edit"
                      ? "text-orange-600 dark:text-orange-400 border-b-2 border-orange-500"
                      : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
                  }`}
                >
                  Edit
                </button>
              </div>
            </div>

            {/* Drawer Content */}
            <div className="p-6">
              {/* Overview Tab */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  {/* Deal Value */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-2">
                      Deal Value
                    </label>
                    <div className="flex items-baseline gap-3">
                      <span className="text-4xl font-bold text-zinc-900 dark:text-zinc-50">
                        {formatCurrency(detailDeal.value)}
                      </span>
                      <span className="text-lg text-zinc-500">
                        {formatCurrency(detailDeal.weightedValue)} weighted
                      </span>
                    </div>
                  </div>

                  {/* Contact and Account */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-2">
                        Contact
                      </label>
                      <div className="flex items-center gap-2 text-zinc-900 dark:text-zinc-50">
                        <User className="w-4 h-4" />
                        <span>{detailDeal.contactName}</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-2">
                        Account
                      </label>
                      <div className="flex items-center gap-2 text-zinc-900 dark:text-zinc-50">
                        <Building2 className="w-4 h-4" />
                        <span>{detailDeal.accountName}</span>
                      </div>
                    </div>
                  </div>

                  {/* Dates */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-2">
                        Expected Close
                      </label>
                      <div className="text-zinc-900 dark:text-zinc-50">
                        {formatDate(detailDeal.expectedCloseDate)}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-2">
                        Last Contacted
                      </label>
                      <div className="text-zinc-900 dark:text-zinc-50">
                        {formatDate(detailDeal.lastContactedAt)}
                      </div>
                    </div>
                  </div>

                  {/* Owner */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-2">
                      Owner
                    </label>
                    <div className="text-zinc-900 dark:text-zinc-50">{detailDeal.owner}</div>
                  </div>

                  {/* Tags */}
                  {detailDeal.tags && detailDeal.tags.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-2">
                        Tags
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {detailDeal.tags.map((tagName: string) => {
                          const tag = tags.find((t) => t.name === tagName);
                          return (
                            <span
                              key={tagName}
                              className={`px-3 py-1 text-sm font-medium rounded-full bg-${tag?.color}-100 dark:bg-${tag?.color}-950/30 text-${tag?.color}-700 dark:text-${tag?.color}-300`}
                            >
                              {tagName}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Next Activity */}
                  {detailDeal.nextActivity && (
                    <div className="p-4 bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded-lg">
                      <label className="block text-sm font-medium text-orange-900 dark:text-orange-100 mb-1">
                        Next Activity
                      </label>
                      <p className="text-orange-800 dark:text-orange-200">
                        {detailDeal.nextActivity}
                      </p>
                    </div>
                  )}

                  {/* Close Deal Action - only for open deals */}
                  {detailDeal.status === "OPEN" && (
                    <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                      <button
                        onClick={() => onCloseDeal?.(detailDeal.id)}
                        className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Close Deal
                      </button>
                    </div>
                  )}

                  {/* Closed Deal Info - only for won/lost deals */}
                  {(detailDeal.status === "WON" || detailDeal.status === "LOST") && (
                    <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                      <div
                        className={`p-4 rounded-lg ${
                          detailDeal.status === "WON"
                            ? "bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800"
                            : "bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800"
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-3">
                          {detailDeal.status === "WON" ? (
                            <Trophy className="w-5 h-5 text-green-600 dark:text-green-400" />
                          ) : (
                            <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                          )}
                          <span
                            className={`font-semibold ${
                              detailDeal.status === "WON"
                                ? "text-green-900 dark:text-green-100"
                                : "text-red-900 dark:text-red-100"
                            }`}
                          >
                            Deal {detailDeal.status === "WON" ? "Won" : "Lost"}
                          </span>
                        </div>
                        <div className="space-y-2 text-sm">
                          {detailDeal.actualCloseDate && (
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-zinc-500" />
                              <span className="text-zinc-600 dark:text-zinc-400">
                                Closed on {formatDate(detailDeal.actualCloseDate)}
                              </span>
                            </div>
                          )}
                          {(detailDeal.wonReason || detailDeal.lostReason) && (
                            <div className="flex items-start gap-2">
                              <TagIcon className="w-4 h-4 text-zinc-500 mt-0.5" />
                              <span className="text-zinc-600 dark:text-zinc-400">
                                Reason: {detailDeal.wonReason || detailDeal.lostReason}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tasks */}
                  {detailTasks.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-zinc-600 dark:text-zinc-400 mb-3">
                        Upcoming Tasks
                      </label>
                      <div className="space-y-2">
                        {detailTasks.map((task) => (
                          <div
                            key={task.id}
                            className="flex items-start gap-3 p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg"
                          >
                            <button onClick={() => onCompleteTask?.(task.id)} className="mt-0.5">
                              <CheckCircle2 className="w-5 h-5 text-zinc-400 hover:text-orange-500 transition-colors" />
                            </button>
                            <div className="flex-1">
                              <div className="font-medium text-zinc-900 dark:text-zinc-50 mb-1">
                                {task.title}
                              </div>
                              <div className="text-sm text-zinc-600 dark:text-zinc-400">
                                Due {formatDate(task.dueDate)} • {task.priority} priority
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Activity History Tab */}
              {activeTab === "activity" && (
                <div className="space-y-4">
                  {/* Log Activity Button */}
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-medium text-zinc-900 dark:text-zinc-100">
                      Activity History
                    </h4>
                    <button
                      onClick={() => setIsLogActivityOpen(true)}
                      className="flex items-center gap-1 text-sm text-orange-600 hover:text-orange-700"
                    >
                      <Plus className="w-4 h-4" />
                      Log Activity
                    </button>
                  </div>
                  {detailActivities.length > 0 ? (
                    detailActivities.map((activity) => {
                      // Determine icon and colors based on activity type
                      const activityType = activity.type?.toUpperCase() || activity.type;
                      let Icon = MessageSquare;
                      let bgColor = "bg-zinc-100 dark:bg-zinc-800";
                      let iconColor = "text-zinc-600 dark:text-zinc-400";

                      switch (activityType) {
                        case "CALL":
                        case "call":
                          Icon = Phone;
                          bgColor = "bg-blue-100 dark:bg-blue-950/30";
                          iconColor = "text-blue-600 dark:text-blue-400";
                          break;
                        case "EMAIL":
                        case "email":
                          Icon = Mail;
                          bgColor = "bg-purple-100 dark:bg-purple-950/30";
                          iconColor = "text-purple-600 dark:text-purple-400";
                          break;
                        case "MEETING":
                        case "meeting":
                          Icon = User;
                          bgColor = "bg-amber-100 dark:bg-amber-950/30";
                          iconColor = "text-amber-600 dark:text-amber-400";
                          break;
                        case "STAGE_CHANGE":
                          Icon = ArrowRight;
                          bgColor = "bg-orange-100 dark:bg-orange-950/30";
                          iconColor = "text-orange-600 dark:text-orange-400";
                          break;
                        case "VALUE_CHANGE":
                          Icon = DollarSign;
                          bgColor = "bg-emerald-100 dark:bg-emerald-950/30";
                          iconColor = "text-emerald-600 dark:text-emerald-400";
                          break;
                        case "DEAL_WON":
                          Icon = Trophy;
                          bgColor = "bg-green-100 dark:bg-green-950/30";
                          iconColor = "text-green-600 dark:text-green-400";
                          break;
                        case "DEAL_LOST":
                          Icon = XCircle;
                          bgColor = "bg-red-100 dark:bg-red-950/30";
                          iconColor = "text-red-600 dark:text-red-400";
                          break;
                        case "DEAL_CREATED":
                          Icon = PlusCircle;
                          bgColor = "bg-blue-100 dark:bg-blue-950/30";
                          iconColor = "text-blue-600 dark:text-blue-400";
                          break;
                        case "DEAL_REOPENED":
                          Icon = ArrowRight;
                          bgColor = "bg-blue-100 dark:bg-blue-950/30";
                          iconColor = "text-blue-600 dark:text-blue-400";
                          break;
                        default:
                          Icon = MessageSquare;
                          bgColor = "bg-zinc-100 dark:bg-zinc-800";
                          iconColor = "text-zinc-600 dark:text-zinc-400";
                      }

                      const timestamp =
                        activity.occurredAt || activity.timestamp || activity.createdAt;
                      const title =
                        activity.subject || activity.title || activityType.replace(/_/g, " ");
                      const outcome = activity.outcome?.toLowerCase();
                      const isDeleted = !!activity.deletedAt;
                      const isEdited = !!activity.editedAt && !isDeleted;

                      return (
                        <div
                          key={activity.id}
                          className={`flex gap-4 ${isDeleted ? "opacity-50" : ""}`}
                        >
                          <div className="flex-shrink-0">
                            <div
                              className={`w-10 h-10 rounded-full ${isDeleted ? "bg-zinc-200 dark:bg-zinc-700" : bgColor} flex items-center justify-center`}
                            >
                              <Icon
                                className={`w-5 h-5 ${isDeleted ? "text-zinc-400 dark:text-zinc-500" : iconColor}`}
                              />
                            </div>
                          </div>
                          <div className="flex-1 pb-4 border-b border-zinc-200 dark:border-zinc-800 last:border-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span
                                className={`font-medium ${isDeleted ? "text-zinc-400 dark:text-zinc-500 line-through" : "text-zinc-900 dark:text-zinc-50"}`}
                              >
                                {title}
                              </span>
                              {activity.user && (
                                <span className="text-xs text-zinc-500">
                                  by {activity.user.name}
                                </span>
                              )}
                              {isEdited && (
                                <span className="text-xs text-zinc-400 italic">(edited)</span>
                              )}
                              {isDeleted && (
                                <span className="text-xs px-2 py-0.5 rounded bg-red-100 dark:bg-red-950/30 text-red-600 dark:text-red-400">
                                  Deleted
                                </span>
                              )}
                            </div>
                            <p
                              className={`text-sm mb-2 ${isDeleted ? "text-zinc-400 dark:text-zinc-500" : "text-zinc-600 dark:text-zinc-400"}`}
                            >
                              {activity.description}
                            </p>
                            <div className="flex items-center gap-3 text-xs text-zinc-500">
                              {timestamp && <span>{formatDate(timestamp)}</span>}
                              {activity.duration && <span>• {activity.duration} min</span>}
                              {outcome && !isDeleted && (
                                <span
                                  className={`px-2 py-0.5 rounded-full ${
                                    outcome === "positive"
                                      ? "bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-300"
                                      : outcome === "negative"
                                        ? "bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-300"
                                        : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                                  }`}
                                >
                                  {outcome}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-12 text-zinc-500">No activity history yet</div>
                  )}
                </div>
              )}

              {/* Edit Tab */}
              {activeTab === "edit" && (
                <div className="space-y-6">
                  {/* Closed Deal Info - Read Only */}
                  {detailDeal.status === "WON" || detailDeal.status === "LOST" ? (
                    <>
                      <div
                        className={`p-4 rounded-lg ${
                          detailDeal.status === "WON"
                            ? "bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800"
                            : "bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800"
                        }`}
                      >
                        <p
                          className={`text-sm ${
                            detailDeal.status === "WON"
                              ? "text-green-700 dark:text-green-300"
                              : "text-red-700 dark:text-red-300"
                          }`}
                        >
                          This deal has been marked as{" "}
                          <strong>{detailDeal.status === "WON" ? "Won" : "Lost"}</strong>. Editing
                          is limited for closed deals.
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                          Deal Title
                        </label>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                          Final Value
                        </label>
                        <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                          {formatCurrency(detailDeal.value)}
                        </div>
                        <p className="text-xs text-zinc-500 mt-1">
                          Value was finalized when the deal was closed
                        </p>
                      </div>

                      {detailDeal.actualCloseDate && (
                        <div>
                          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                            Closed On
                          </label>
                          <div className="text-zinc-900 dark:text-zinc-50">
                            {formatDate(detailDeal.actualCloseDate)}
                          </div>
                        </div>
                      )}

                      {(detailDeal.wonReason || detailDeal.lostReason) && (
                        <div>
                          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                            Closing Reason
                          </label>
                          <div className="text-zinc-900 dark:text-zinc-50">
                            {detailDeal.wonReason || detailDeal.lostReason}
                          </div>
                        </div>
                      )}

                      <div className="flex gap-3 pt-4">
                        <button
                          onClick={() =>
                            onEditDeal?.(detailDeal.id, {
                              name: editTitle,
                            })
                          }
                          className="flex-1 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
                        >
                          Save Title
                        </button>
                        <button
                          onClick={() => onDeleteDeal?.(detailDeal.id)}
                          className="px-4 py-2.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-950/50 text-red-600 dark:text-red-400 rounded-lg font-medium transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Reopen Deal Section */}
                      <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 mt-6">
                        {showReopenDialog ? (
                          <div className="space-y-4">
                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                              Select the stage to reopen this deal to:
                            </p>
                            <div className="space-y-2">
                              {dealStages.map((stage) => (
                                <button
                                  key={stage.id}
                                  onClick={() => setReopenStageId(stage.id)}
                                  className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all ${
                                    reopenStageId === stage.id
                                      ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
                                      : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
                                  }`}
                                >
                                  <span className="font-medium text-zinc-900 dark:text-zinc-100">
                                    {stage.name}
                                  </span>
                                  <span className="text-sm text-zinc-500">
                                    {stage.probability}%
                                  </span>
                                </button>
                              ))}
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => {
                                  setShowReopenDialog(false);
                                  setReopenStageId(null);
                                }}
                                className="flex-1 px-4 py-2.5 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg font-medium transition-colors"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => {
                                  if (reopenStageId) {
                                    onReopenDeal?.(detailDeal.id, reopenStageId);
                                    setShowReopenDialog(false);
                                    setReopenStageId(null);
                                  }
                                }}
                                disabled={!reopenStageId}
                                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-500 hover:bg-blue-600 disabled:bg-zinc-300 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
                              >
                                <ArrowRight className="w-4 h-4" />
                                Reopen Deal
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3">
                              Want to reactivate this deal? It will be placed back in your pipeline.
                            </p>
                            <button
                              onClick={() => setShowReopenDialog(true)}
                              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium transition-colors"
                            >
                              <ArrowRight className="w-4 h-4" />
                              Reopen Deal
                            </button>
                          </>
                        )}
                      </div>
                    </>
                  ) : (
                    /* Open Deal Edit Form */
                    <>
                      <div>
                        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                          Deal Title
                        </label>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                          Deal Value
                        </label>
                        <input
                          type="number"
                          value={editValue}
                          onChange={(e) => setEditValue(Number(e.target.value))}
                          className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                          Expected Close Date
                        </label>
                        <input
                          type="date"
                          value={editExpectedCloseDate}
                          onChange={(e) => setEditExpectedCloseDate(e.target.value)}
                          className="w-full px-4 py-2.5 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-orange-500"
                        />
                      </div>

                      <div className="flex gap-3 pt-4">
                        <button
                          onClick={() =>
                            onEditDeal?.(detailDeal.id, {
                              name: editTitle,
                              value: editValue,
                              expectedCloseDate: editExpectedCloseDate,
                            })
                          }
                          className="flex-1 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
                        >
                          Save Changes
                        </button>
                        <button
                          onClick={() => onDeleteDeal?.(detailDeal.id)}
                          className="px-4 py-2.5 bg-red-50 hover:bg-red-100 dark:bg-red-950/30 dark:hover:bg-red-950/50 text-red-600 dark:text-red-400 rounded-lg font-medium transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Log Activity Modal */}
      {detailDeal && (
        <LogActivityModal
          isOpen={isLogActivityOpen}
          onClose={() => setIsLogActivityOpen(false)}
          onSubmit={async (data) => {
            if (onLogActivity) {
              return onLogActivity({ ...data, dealId: detailDeal.id });
            }
            return { success: false, error: "Not implemented" };
          }}
          preselectedDeal={{ id: detailDeal.id, name: detailDeal.title }}
        />
      )}
    </div>
  );
}
