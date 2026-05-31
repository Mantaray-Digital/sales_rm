"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import type { PipelineLeadsProps, Lead } from "./types";
import {
  Search,
  Filter,
  Plus,
  Calendar,
  User,
  Mail,
  Phone,
  MessageSquare,
  X,
  Tag as TagIcon,
  Settings,
  Trophy,
  XCircle,
  ArrowRight,
  ArrowUpDown,
  Flame,
  CheckCircle2,
  Clock,
  Building,
  LayoutGrid,
  List,
  ChevronDown,
  Loader2,
} from "lucide-react";

export function PipelineLeads({
  leadStages,
  leads,
  leadSources,
  activities,
  tasks,
  tags,
  leadMetrics,
  detailDrawerId = null,
  selectedIds = [],
  onViewLead,
  onCloseDrawer,
  onCreateLead,
  onEditLead,
  onDeleteLead,
  onMoveLead,
  onUpdateScore,
  onBulkDelete,
  onBulkMove,
  onBulkAssignOwner,
  onLogActivity,
  onConvertToContact,
  onConvertToDeal,
  isAdmin = false,
  onManageStages,
  onCreateTag,
  onUpdateLeadTags,
  users = [],
  filters = {},
  onFiltersChange,
  sortBy = "newest",
  onSortChange,
}: PipelineLeadsProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"board" | "list">("board");
  const [activeTab, setActiveTab] = useState<"overview" | "activity" | "edit">("overview");
  const [draggedLead, setDraggedLead] = useState<string | null>(null);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesValue, setNotesValue] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  const BOARD_PAGE_SIZE = 10;
  const [boardVisibleCounts, setBoardVisibleCounts] = useState<Record<string, number>>({});
  const [listPage, setListPage] = useState(1);
  const [listPageSize, setListPageSize] = useState(20);

  const getDetailLead = () => {
    if (!detailDrawerId) return null;
    return leads.find((l) => l.id === detailDrawerId) || null;
  };

  const detailLead = getDetailLead();

  useEffect(() => {
    if (detailDrawerId) {
      setActiveTab("overview");
      setEditingNotes(false);
      setNotesValue(detailLead?.notes || "");
    } else {
      setEditingNotes(false);
    }
  }, [detailLead, detailDrawerId]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.stageId) count++;
    if (filters.temperature) count++;
    if (filters.priority) count++;
    if (filters.ownerId) count++;
    if (filters.minScore !== undefined) count++;
    if (filters.maxScore !== undefined) count++;
    return count;
  }, [filters]);

  const filteredLeads = searchQuery
    ? leads.filter(
        (lead) =>
          lead.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          lead.lastName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          lead.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          lead.company?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          lead.owner?.name?.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : leads;

  const getLeadName = (lead: Lead) => {
    return [lead.firstName, lead.lastName].filter(Boolean).join(" ") || "Unknown";
  };

  const sortedLeads = useMemo(() => {
    const sorted = [...filteredLeads];
    switch (sortBy) {
      case "oldest":
        sorted.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        break;
      case "score-desc":
        sorted.sort((a, b) => b.score - a.score);
        break;
      case "score-asc":
        sorted.sort((a, b) => a.score - b.score);
        break;
      case "name-asc":
        sorted.sort((a, b) => getLeadName(a).localeCompare(getLeadName(b)));
        break;
      case "name-desc":
        sorted.sort((a, b) => getLeadName(b).localeCompare(getLeadName(a)));
        break;
      case "newest":
      default:
        sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
    }
    return sorted;
  }, [filteredLeads, sortBy]);

  const getLeadsByStage = (stageId: string) => {
    return sortedLeads.filter((lead) => lead.stageId === stageId);
  };

  const getVisibleLeadsForStage = (stageId: string) => {
    const stageLeads = getLeadsByStage(stageId);
    const visibleCount = boardVisibleCounts[stageId] || BOARD_PAGE_SIZE;
    return {
      visible: stageLeads.slice(0, visibleCount),
      total: stageLeads.length,
      hasMore: stageLeads.length > visibleCount,
    };
  };

  const handleLoadMore = (stageId: string) => {
    setBoardVisibleCounts((prev) => ({
      ...prev,
      [stageId]: (prev[stageId] || BOARD_PAGE_SIZE) + BOARD_PAGE_SIZE,
    }));
  };

  const getScoreColor = (score: number) => {
    if (score >= 61) return "bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-300";
    if (score >= 31)
      return "bg-yellow-100 dark:bg-yellow-950/30 text-yellow-700 dark:text-yellow-300";
    return "bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-300";
  };

  const getTemperatureIcon = (temperature: "HOT" | "WARM" | "COLD") => {
    if (temperature === "HOT") return <Flame className="w-3.5 h-3.5 text-red-500" />;
    if (temperature === "WARM") return <CheckCircle2 className="w-3.5 h-3.5 text-amber-500" />;
    return <XCircle className="w-3.5 h-3.5 text-zinc-400" />;
  };

  const getDaysInStage = (lead: Lead) => {
    if (!lead.createdAt) return 0;
    const created = new Date(lead.createdAt);
    const now = new Date();
    const diffTime = now.getTime() - created.getTime();
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
  };

  const handleDragStart = (leadId: string) => {
    setDraggedLead(leadId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (stageId: string) => {
    if (draggedLead && onMoveLead) {
      onMoveLead(draggedLead, stageId);
      setDraggedLead(null);
    }
  };

  const detailActivities = activities;
  const detailTasks = tasks;

  return (
    <div className="h-full bg-zinc-50 dark:bg-zinc-950 overflow-y-auto">
      <div className="min-h-full flex flex-col">
        {/* Header */}
        <div className="z-20 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
          <div className="pl-14 pr-6 py-4 lg:px-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h1 className="text-xl lg:text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                  Leads
                </h1>
                <p className="hidden sm:block text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Manage and track your leads through the pipeline
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={onCreateLead}
                  className="flex items-center gap-2 px-3 py-2 lg:px-4 lg:py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Add Lead</span>
                </button>
              </div>
            </div>

            {/* Pipeline Metrics */}
            {leadMetrics && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                    <div className="w-2 h-2 rounded-full bg-orange-500" />
                    Active Leads
                  </div>
                  <div className="text-2xl font-bold text-orange-500">
                    {leadMetrics.byStatus.find((s) => s.status === "ACTIVE")?._count || 0}
                  </div>
                </div>
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4">
                  <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                    Avg Score
                  </div>
                  <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                    {Math.round(leadMetrics.avgScore)}
                  </div>
                </div>
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                    <Flame className="w-3.5 h-3.5 text-red-500" />
                    Hot Leads
                  </div>
                  <div className="text-2xl font-bold text-red-500">
                    {leadMetrics.byTemperature.find((t) => t.temperature === "HOT")?._count || 0}
                  </div>
                </div>
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-4">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                    Converted
                  </div>
                  <div className="text-2xl font-bold text-green-500">
                    {leadMetrics.byStatus.find((s) => s.status === "CONVERTED")?._count || 0}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mt-4 mb-4 px-4 lg:px-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
            <input
              type="text"
              placeholder="Search leads..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-50 placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* View Toggle */}
            <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 rounded-lg p-1">
              <button
                onClick={() => setViewMode("board")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  viewMode === "board"
                    ? "bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
                Board
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  viewMode === "list"
                    ? "bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-50 shadow-sm"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
                }`}
              >
                <List className="w-4 h-4" />
                List
              </button>
            </div>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`relative flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-colors ${
                activeFilterCount > 0
                  ? "bg-orange-100 hover:bg-orange-200 dark:bg-orange-950/30 dark:hover:bg-orange-950/50 text-orange-700 dark:text-orange-300"
                  : "bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-50"
              }`}
            >
              <Filter className="w-4 h-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="flex items-center justify-center w-5 h-5 text-[10px] font-bold bg-orange-500 text-white rounded-full">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <select
              value={sortBy}
              onChange={(e) => onSortChange?.(e.target.value)}
              className="hidden sm:block px-3 py-2.5 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="score-desc">Score: High to Low</option>
              <option value="score-asc">Score: Low to High</option>
              <option value="name-asc">Name A–Z</option>
              <option value="name-desc">Name Z–A</option>
            </select>

            {/* Manage Stages Button */}
            {isAdmin && onManageStages && (
              <button
                onClick={onManageStages}
                className="hidden sm:flex items-center gap-2 px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-50 rounded-lg font-medium transition-colors"
              >
                <Settings className="w-4 h-4" />
                Stages
              </button>
            )}
          </div>
        </div>

        {showFilters && (
          <div className="mb-4 mx-6 p-4 bg-zinc-50 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Stage
                </label>
                <select
                  value={filters.stageId || ""}
                  onChange={(e) =>
                    onFiltersChange?.({ ...filters, stageId: e.target.value || undefined })
                  }
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">All Stages</option>
                  {leadStages.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Temperature
                </label>
                <select
                  value={filters.temperature || ""}
                  onChange={(e) =>
                    onFiltersChange?.({
                      ...filters,
                      temperature: (e.target.value || undefined) as typeof filters.temperature,
                    })
                  }
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">All</option>
                  <option value="HOT">Hot</option>
                  <option value="WARM">Warm</option>
                  <option value="COLD">Cold</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Priority
                </label>
                <select
                  value={filters.priority || ""}
                  onChange={(e) =>
                    onFiltersChange?.({
                      ...filters,
                      priority: (e.target.value || undefined) as typeof filters.priority,
                    })
                  }
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">All</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                  Owner
                </label>
                <select
                  value={filters.ownerId || ""}
                  onChange={(e) =>
                    onFiltersChange?.({ ...filters, ownerId: e.target.value || undefined })
                  }
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="">All Owners</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-4 mt-4">
              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Score:
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  placeholder="Min"
                  value={filters.minScore ?? ""}
                  onChange={(e) =>
                    onFiltersChange?.({
                      ...filters,
                      minScore: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-20 px-2 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="text-zinc-400">–</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  placeholder="Max"
                  value={filters.maxScore ?? ""}
                  onChange={(e) =>
                    onFiltersChange?.({
                      ...filters,
                      maxScore: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-20 px-2 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              {activeFilterCount > 0 && (
                <button
                  onClick={() => onFiltersChange?.({})}
                  className="text-sm font-medium text-orange-600 dark:text-orange-400 hover:text-orange-700 dark:hover:text-orange-300 transition-colors"
                >
                  Clear all filters
                </button>
              )}
            </div>
          </div>
        )}

        {viewMode === "list" ? (
          <div className="mx-6 mb-4 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/50">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Company
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Stage
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Score
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Temperature
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Owner
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                    Days
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {sortedLeads.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-zinc-500">
                      No leads found
                    </td>
                  </tr>
                ) : (
                  sortedLeads
                    .slice((listPage - 1) * listPageSize, listPage * listPageSize)
                    .map((lead) => {
                      const stage = leadStages.find((s) => s.id === lead.stageId);
                      const daysInStage = getDaysInStage(lead);
                      const scoreColor = getScoreColor(lead.score);

                      return (
                        <tr
                          key={lead.id}
                          onClick={() => onViewLead?.(lead.id)}
                          className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 cursor-pointer transition-colors"
                        >
                          <td className="px-4 py-3">
                            <span className="font-medium text-zinc-900 dark:text-zinc-100">
                              {getLeadName(lead)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">
                            {lead.email || "-"}
                          </td>
                          <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">
                            {lead.company || "-"}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                              style={{
                                backgroundColor: stage?.color ? `${stage.color}20` : "#6b728020",
                                color: stage?.color || "#6b7280",
                              }}
                            >
                              {stage?.name || "Unknown"}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`text-xs font-bold px-2 py-1 rounded ${scoreColor}`}>
                              {lead.score}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              {lead.temperature && getTemperatureIcon(lead.temperature)}
                              <span className="text-xs text-zinc-600 dark:text-zinc-400">
                                {lead.temperature || "-"}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">
                            {lead.owner?.name || "Unassigned"}
                          </td>
                          <td className="px-4 py-3 text-sm text-zinc-500">{daysInStage}d</td>
                        </tr>
                      );
                    })
                )}
              </tbody>
            </table>

            {sortedLeads.length > listPageSize &&
              (() => {
                const totalPages = Math.ceil(sortedLeads.length / listPageSize);
                return (
                  <div className="px-4 py-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <p className="text-sm text-zinc-500">
                        Showing {(listPage - 1) * listPageSize + 1}–
                        {Math.min(listPage * listPageSize, sortedLeads.length)} of{" "}
                        {sortedLeads.length}
                      </p>
                      <select
                        value={listPageSize}
                        onChange={(e) => {
                          setListPageSize(Number(e.target.value));
                          setListPage(1);
                        }}
                        className="px-2 py-1 text-sm bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-orange-500"
                      >
                        <option value={10}>10 / page</option>
                        <option value={20}>20 / page</option>
                        <option value={50}>50 / page</option>
                        <option value={100}>100 / page</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setListPage((p) => p - 1)}
                        disabled={listPage <= 1}
                        className="px-3 py-1.5 text-sm font-medium border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        Previous
                      </button>
                      <span className="text-sm text-zinc-500">
                        Page {listPage} of {totalPages}
                      </span>
                      <button
                        onClick={() => setListPage((p) => p + 1)}
                        disabled={listPage >= totalPages}
                        className="px-3 py-1.5 text-sm font-medium border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                );
              })()}
          </div>
        ) : (
          <div className="flex-1 flex items-stretch gap-4 px-4 lg:px-6 pb-4 overflow-x-auto min-h-[60vh]">
            {leadStages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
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
                      d="M12 9v2m0 4h.01m6.938 4h13.856c1.54 0 2.502 1.667 1.732 3.464 0L13.732 4c-.77 1.333-2.694 1.333-3.464 0L3.34 16c-.77 1.333.192 3.1.732 3.1.732 3.464 0L3.34 16c-.77-1.333 2.694 1.667 3z"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                  No Lead Stages Found
                </h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-md mb-4">
                  Lead stages could not be loaded. This might be a temporary issue. Check browser
                  console for more details.
                </p>
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 text-sm font-medium bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                >
                  Refresh Page
                </button>
              </div>
            ) : (
              leadStages.map((stage) => {
                const {
                  visible: stageLeads,
                  total: stageTotal,
                  hasMore,
                } = getVisibleLeadsForStage(stage.id);

                return (
                  <div
                    key={stage.id}
                    onDragOver={handleDragOver}
                    onDrop={() => handleDrop(stage.id)}
                    className="w-80 flex-shrink-0 lg:w-80 xl:w-80 2xl:w-96 flex flex-col"
                  >
                    <div className="bg-zinc-100/50 dark:bg-zinc-900/50 rounded-xl overflow-hidden border border-zinc-200/50 dark:border-zinc-800/50 flex flex-col flex-1">
                      <div
                        className="h-1 flex-shrink-0"
                        style={{ backgroundColor: stage.color || "#6b7280" }}
                      />

                      <div className="px-4 pt-3 pb-2 flex-shrink-0">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-2 h-2 rounded-full flex-shrink-0"
                              style={{ backgroundColor: stage.color || "#6b7280" }}
                            />
                            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                              {stage.name}
                            </h3>
                            <span className="text-xs font-medium bg-zinc-200 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300 px-1.5 py-0.5 rounded-full">
                              {stageTotal}
                            </span>
                          </div>
                          {stage.isConvertible && <Trophy className="w-3.5 h-3.5 text-green-500" />}
                        </div>
                      </div>

                      <div className="px-3 pb-3 space-y-3 flex-1 overflow-y-auto">
                        {stageLeads.length === 0 ? (
                          <div className="border-2 border-dashed border-zinc-200 dark:border-zinc-700 rounded-lg p-6 text-center mt-1">
                            <p className="text-sm text-zinc-400 dark:text-zinc-500">No leads yet</p>
                            <p className="text-xs text-zinc-300 dark:text-zinc-600 mt-1">
                              Drag a lead here or add a new one
                            </p>
                          </div>
                        ) : (
                          stageLeads.map((lead) => {
                            const daysInStage = getDaysInStage(lead);
                            const scoreColor = getScoreColor(lead.score);

                            return (
                              <div
                                key={lead.id}
                                draggable
                                onDragStart={() => handleDragStart(lead.id)}
                                onClick={() => onViewLead?.(lead.id)}
                                className="bg-white dark:bg-zinc-900 rounded-xl p-4 border border-zinc-200 dark:border-zinc-800 hover:shadow-lg hover:border-orange-300 dark:hover:border-orange-700 transition-all cursor-move group"
                              >
                                {/* Lead Name and Score */}
                                <div className="mb-3">
                                  <div className="flex items-start justify-between mb-1">
                                    <h4 className="font-semibold text-zinc-900 dark:text-zinc-50 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors line-clamp-1 flex-1">
                                      {getLeadName(lead)}
                                    </h4>
                                    <div className="flex items-center gap-2">
                                      <span
                                        className={`text-xs font-bold px-2 py-1 rounded ${scoreColor}`}
                                      >
                                        {lead.score}
                                      </span>
                                      {lead.temperature && getTemperatureIcon(lead.temperature)}
                                    </div>
                                  </div>
                                </div>

                                {/* Company and Email */}
                                <div className="space-y-1.5 mb-3 text-sm">
                                  {lead.company && (
                                    <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                                      <Building className="w-3.5 h-3.5" />
                                      <span className="line-clamp-1">{lead.company}</span>
                                    </div>
                                  )}
                                  {lead.email && (
                                    <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                                      <Mail className="w-3.5 h-3.5" />
                                      <span className="line-clamp-1">{lead.email}</span>
                                    </div>
                                  )}
                                </div>

                                {/* Tags */}
                                {lead.tags && lead.tags.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 mb-3">
                                    {lead.tags.slice(0, 2).map((tag) => (
                                      <span
                                        key={tag.id}
                                        className={`px-2 py-0.5 text-xs font-medium rounded bg-${tag.color}-100 dark:bg-${tag.color}-950/30 text-${tag.color}-700 dark:text-${tag.color}-300`}
                                      >
                                        {tag.name}
                                      </span>
                                    ))}
                                    {lead.tags.length > 2 && (
                                      <span className="px-2 py-0.5 text-xs font-medium rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                                        +{lead.tags.length - 2}
                                      </span>
                                    )}
                                  </div>
                                )}

                                {/* Source and Owner */}
                                <div className="space-y-1 mb-3">
                                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                                    <span className="font-medium">{lead.leadSource?.name}</span>
                                    <span>•</span>
                                    <span>Owner: {lead.owner?.name || "Unassigned"}</span>
                                  </div>
                                </div>

                                {/* Days in Stage */}
                                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
                                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                                    <Clock className="w-3.5 h-3.5" />
                                    <span>
                                      {daysInStage} day{daysInStage === 1 ? "" : "s"} in stage
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                        {hasMore && (
                          <button
                            onClick={() => handleLoadMore(stage.id)}
                            className="w-full py-2.5 text-sm font-medium text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/20 rounded-lg transition-colors"
                          >
                            Load more ({stageTotal - stageLeads.length} remaining)
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Detail Drawer */}
      {detailDrawerId && detailLead && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-zinc-500/50 dark:bg-zinc-900/50 backdrop-blur-sm"
            onClick={onCloseDrawer}
          />
          <div className="absolute inset-0 overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="h-full w-[480px] ml-auto bg-white dark:bg-zinc-900 shadow-2xl flex flex-col">
              {/* Drawer Header */}
              <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-800">
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  Lead Details
                </h2>
                <button
                  onClick={onCloseDrawer}
                  className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-zinc-500 dark:text-zinc-400" />
                </button>
              </div>

              {/* Drawer Content */}
              <div className="flex-1 overflow-y-auto p-6">
                {/* Overview Tab */}
                {activeTab === "overview" && (
                  <div className="space-y-6">
                    {/* Lead Info */}
                    <div className="bg-zinc-50 dark:bg-zinc-800 rounded-lg p-4">
                      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 mb-4">
                        Contact Information
                      </h3>
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                              Name
                            </label>
                            <div className="text-sm text-zinc-900 dark:text-zinc-50">
                              {getLeadName(detailLead)}
                            </div>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                              Email
                            </label>
                            <div className="text-sm text-zinc-900 dark:text-zinc-50">
                              {detailLead.email || "N/A"}
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                              Phone
                            </label>
                            <div className="text-sm text-zinc-900 dark:text-zinc-50">
                              {detailLead.phone || "N/A"}
                            </div>
                          </div>
                          <div>
                            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                              Company
                            </label>
                            <div className="text-sm text-zinc-900 dark:text-zinc-50">
                              {detailLead.company || "N/A"}
                            </div>
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                            Job Title
                          </label>
                          <div className="text-sm text-zinc-900 dark:text-zinc-50">
                            {detailLead.jobTitle || "N/A"}
                          </div>
                        </div>
                        <div>
                          <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                            Website
                          </label>
                          <div className="text-sm text-zinc-900 dark:text-zinc-50">
                            {detailLead.website ? (
                              <a
                                href={detailLead.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-orange-600 hover:text-orange-700 dark:text-orange-400 dark:hover:text-orange-500 transition-colors"
                              >
                                {detailLead.website}
                              </a>
                            ) : (
                              "N/A"
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Lead Score and Temperature */}
                      <div className="bg-zinc-50 dark:bg-zinc-800 rounded-lg p-4">
                        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 mb-4">
                          Lead Scoring
                        </h3>
                        <div className="space-y-4">
                          <div>
                            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                              Score (0-100)
                            </label>
                            <div className="flex items-center gap-4">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                value={detailLead.score}
                                onChange={(e) =>
                                  onUpdateScore?.(detailDrawerId!, parseInt(e.target.value) || 0)
                                }
                                className="w-24 px-3 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-orange-500"
                              />
                              <span
                                className={`text-xs font-bold px-3 py-1 rounded ${getScoreColor(detailLead.score)}`}
                              >
                                {detailLead.score}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-zinc-500">
                            <span className="font-medium">Temperature:</span>
                            {detailLead.temperature && getTemperatureIcon(detailLead.temperature)}
                          </div>
                          <div className="text-xs text-zinc-500">
                            <span className="font-medium">Status:</span>
                            <span className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                              {detailLead.status}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Stage and Source */}
                      <div className="bg-zinc-50 dark:bg-zinc-800 rounded-lg p-4">
                        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 mb-4">
                          Pipeline
                        </h3>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div>
                              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                Current Stage
                              </label>
                              <div className="text-sm text-zinc-900 dark:text-zinc-50">
                                {detailLead.stage?.name || "Unknown"}
                              </div>
                            </div>
                            {detailLead.stage?.isConvertible && (
                              <button
                                onClick={() =>
                                  onConvertToDeal?.(detailDrawerId!, {
                                    createNewAccount: false,
                                    dealName: getLeadName(detailLead),
                                    dealStageId: detailLead.stageId,
                                  })
                                }
                                className="px-3 py-1.5 text-xs font-medium bg-orange-600 text-white rounded hover:bg-orange-700 transition-colors"
                              >
                                <ArrowRight className="w-3.5 h-3.5" />
                                Convert to Deal
                              </button>
                            )}
                          </div>
                          <div className="flex items-center justify-between">
                            <div>
                              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                Source
                              </label>
                              <div className="text-sm text-zinc-900 dark:text-zinc-50">
                                {detailLead.leadSource?.name || "N/A"}
                              </div>
                            </div>
                            <div>
                              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                Days in Stage
                              </label>
                              <div className="text-sm text-zinc-900 dark:text-zinc-50">
                                {getDaysInStage(detailLead)}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Notes */}
                      <div>
                        <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-2">
                          Notes
                        </label>
                        <textarea
                          value={editingNotes ? notesValue : detailLead.notes || ""}
                          onChange={(e) => setNotesValue(e.target.value)}
                          disabled={!editingNotes}
                          rows={4}
                          className="w-full px-3 py-2 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                        />
                        {editingNotes && (
                          <button
                            onClick={async () => {
                              setSavingNotes(true);
                              await onEditLead?.(detailDrawerId!, { notes: notesValue });
                              setEditingNotes(false);
                              setSavingNotes(false);
                            }}
                            disabled={savingNotes}
                            className="mt-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:bg-orange-400 transition-colors text-sm font-medium"
                          >
                            {savingNotes ? "Saving..." : "Save Notes"}
                          </button>
                        )}
                        {!editingNotes && (
                          <button
                            onClick={() => {
                              setEditingNotes(true);
                              setNotesValue(detailLead.notes || "");
                            }}
                            className="mt-2 px-4 py-2 bg-zinc-600 text-white rounded-lg hover:bg-zinc-700 transition-colors text-sm font-medium"
                          >
                            Edit Notes
                          </button>
                        )}
                      </div>

                      {/* Convert to Contact */}
                      {!detailLead.convertedAt && detailLead.status !== "CONVERTED" && (
                        <button
                          onClick={() =>
                            onConvertToContact?.(detailDrawerId!, { createNewAccount: false })
                          }
                          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                        >
                          <User className="w-4 h-4" />
                          Convert to Contact
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Activity Tab */}
                {activeTab === "activity" && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <div>
                        <MessageSquare className="w-5 h-5 text-zinc-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                        Activity History
                      </h3>
                    </div>
                    {detailActivities.length === 0 ? (
                      <div className="text-center py-8 text-zinc-500">No activity recorded yet</div>
                    ) : (
                      <div className="space-y-4">
                        {detailActivities.map((activity) => (
                          <div
                            key={activity.id}
                            className="bg-zinc-50 dark:bg-zinc-800 rounded-lg p-4 border-l-4 border-orange-200 dark:border-orange-800"
                          >
                            <div className="flex items-center gap-3 mb-2">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                  activity.type === "CALL"
                                    ? "bg-blue-100 dark:bg-blue-950/30"
                                    : activity.type === "EMAIL"
                                      ? "bg-green-100 dark:bg-green-950/30"
                                      : activity.type === "MEETING"
                                        ? "bg-purple-100 dark:bg-purple-950/30"
                                        : "bg-zinc-100 dark:bg-zinc-800"
                                }`}
                              >
                                <Phone className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
                              </div>
                              <div className="flex-1">
                                <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 mb-1">
                                  {activity.subject || activity.type}
                                </div>
                                <div className="text-xs text-zinc-500">
                                  {new Date(
                                    activity.occurredAt || activity.createdAt,
                                  ).toLocaleDateString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  })}
                                </div>
                              </div>
                            </div>
                            <div className="text-sm text-zinc-700 dark:text-zinc-300">
                              {activity.description}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Tasks Tab */}
                {activeTab === "activity" && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-4">
                      <div>
                        <CheckCircle2 className="w-5 h-5 text-zinc-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                        Tasks
                      </h3>
                    </div>
                    {detailTasks.length === 0 ? (
                      <div className="text-center py-8 text-zinc-500">No tasks assigned yet</div>
                    ) : (
                      <div className="space-y-3">
                        {detailTasks.map((task) => (
                          <div
                            key={task.id}
                            className="bg-zinc-50 dark:bg-zinc-800 rounded-lg p-4 border-l-4 border-orange-200 dark:border-orange-800"
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex-1">
                                <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                                  {task.title}
                                </div>
                                {task.description && (
                                  <div className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 line-clamp-2">
                                    {task.description}
                                  </div>
                                )}
                              </div>
                              <span
                                className={`px-2 py-0.5 text-xs font-medium rounded ${
                                  task.priority === "HIGH"
                                    ? "bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-300"
                                    : task.priority === "MEDIUM"
                                      ? "bg-yellow-100 dark:bg-yellow-950/30 text-yellow-700 dark:text-yellow-300"
                                      : "bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-300"
                                }`}
                              >
                                {task.priority}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 text-xs text-zinc-500">
                              <Calendar className="w-3.5 h-3.5" />
                              <span className="font-medium">Due:</span>
                              <span>
                                {new Date(task.dueDate).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                              <span
                                className={`ml-2 px-2 py-0.5 rounded ${
                                  task.status === "COMPLETED"
                                    ? "bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-300"
                                    : task.status === "TODO"
                                      ? "bg-zinc-100 dark:bg-zinc-800"
                                      : "bg-orange-100 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300"
                                }`}
                              >
                                {task.status}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Tab Switcher */}
                <div className="border-t border-zinc-200 dark:border-zinc-800">
                  <div className="flex">
                    <button
                      onClick={() => setActiveTab("overview")}
                      className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
                        activeTab === "overview"
                          ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 border-b-2 border-orange-500"
                          : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
                      }`}
                    >
                      Overview
                    </button>
                    <button
                      onClick={() => setActiveTab("activity")}
                      className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
                        activeTab === "activity"
                          ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 border-b-2 border-orange-500"
                          : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
                      }`}
                    >
                      Activity
                    </button>
                    <button
                      onClick={() => setActiveTab("activity")}
                      className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
                        activeTab === "activity"
                          ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 border-b-2 border-orange-500"
                          : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
                      }`}
                    >
                      Tasks
                    </button>
                  </div>
                </div>

                {/* Delete Lead Button */}
                {onCloseDrawer && (
                  <div className="border-t border-zinc-200 dark:border-zinc-800 p-4">
                    <button
                      onClick={() => {
                        onDeleteLead?.(detailDrawerId!);
                        onCloseDrawer();
                      }}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded transition-colors"
                    >
                      <X className="w-4 h-4" />
                      Delete Lead
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PipelineLeads;
