"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { PipelineLeads } from "@/components/sections/leads/Pipeline-leads";
import { LeadDetailDrawer } from "@/components/sections/leads/LeadDetailDrawer";
import { LeadStageManagementModal } from "@/components/sections/leads/LeadStageManagementModal";
import { LeadListSidebar } from "@/components/sections/leads/LeadListSidebar";
import { LeadListManagementModal } from "@/components/sections/leads/LeadListManagementModal";
import { useLeadData } from "@/hooks/useLeadData";
import {
  useCreateLeadStage,
  useUpdateLeadStage,
  useDeleteLeadStage,
  useReorderLeadStages,
  useLead,
  useMarkLeadAsLost,
  useSnoozeLead,
  useLogLeadActivity,
  useCreateLeadTask,
  useCompleteLeadTask,
} from "@/hooks/convex/useLeads";
import {
  useLeadLists,
  useAllLeadsCount,
  useCreateLeadList,
  useUpdateLeadList,
  useDeleteLeadList,
  useSetDefaultLeadList,
  useReorderLeadLists,
} from "@/hooks/convex/useLeadLists";
import { useUsers } from "@/hooks/convex/useUsers";
import { useLeadActivities } from "@/hooks/convex/useActivities";
import { useLeadTasks } from "@/hooks/convex/useTasks";
import type { Id } from "../../../../convex/_generated/dataModel";
import type {
  Lead,
  LeadActivity,
  LeadTask,
  LostReason,
  CallOutcome,
  LeadActivityType,
  ConversionToContactOptions,
  ConversionToDealOptions,
} from "@/components/sections/leads/types";
import { X } from "lucide-react";

interface CreateLeadFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  jobTitle: string;
  temperature: "HOT" | "WARM" | "COLD";
  priority: "HIGH" | "MEDIUM" | "LOW";
}

export default function LeadsPage() {
  const searchParams = useSearchParams();
  const initialLeadId = searchParams.get("lead") || null;
  const [leadFilters, setLeadFilters] = useState<{
    stageId?: string;
    temperature?: "HOT" | "WARM" | "COLD";
    priority?: "HIGH" | "MEDIUM" | "LOW";
    ownerId?: string;
    minScore?: number;
    maxScore?: number;
  }>({});
  const [sortBy, setSortBy] = useState("newest");

  const {
    leads,
    stages,
    loading,
    error,
    fetchLeads,
    fetchStages,
    createLead,
    updateLead,
    moveLead,
    updateLeadScore,
    deleteLead,
    convertToContact,
    convertToDeal,
    createTag,
    fetchTags,
    updateLeadTags,
  } = useLeadData(leadFilters);

  const leadLists = useLeadLists();
  const allLeadsCount = useAllLeadsCount();
  const { createLeadList } = useCreateLeadList();
  const { updateLeadList } = useUpdateLeadList();
  const { deleteLeadList } = useDeleteLeadList();
  const { setDefaultLeadList } = useSetDefaultLeadList();
  const { reorderLeadLists } = useReorderLeadLists();

  const [initialized, setInitialized] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showStageModal, setShowStageModal] = useState(false);
  const [showListModal, setShowListModal] = useState(false);
  const [detailDrawerId, setDetailDrawerId] = useState<string | null>(initialLeadId);
  const [creating, setCreating] = useState(false);
  const [availableTags, setAvailableTags] = useState<{ id: string; name: string; color: string }[]>(
    [],
  );
  const [selectedListId, setSelectedListId] = useState<Id<"leadLists"> | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<"all" | "lost" | "snoozed" | "list">("all");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [drawerExpanded, setDrawerExpanded] = useState(false);

  const { markAsLost } = useMarkLeadAsLost();
  const { snoozeLead } = useSnoozeLead();
  const { logActivity } = useLogLeadActivity();
  const { createTask } = useCreateLeadTask();
  const { completeTask } = useCompleteLeadTask();

  const users = useUsers();

  const selectedLeadId = detailDrawerId as Id<"leads"> | null;
  const selectedLeadData = useLead(selectedLeadId);
  const leadActivitiesData = useLeadActivities(selectedLeadId);
  const leadTasksData = useLeadTasks(selectedLeadId);

  const { createLeadStage } = useCreateLeadStage();
  const { updateLeadStage } = useUpdateLeadStage();
  const { deleteLeadStage } = useDeleteLeadStage();
  const { reorderLeadStages } = useReorderLeadStages();
  const [formData, setFormData] = useState<CreateLeadFormData>({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    company: "",
    jobTitle: "",
    temperature: "WARM",
    priority: "MEDIUM",
  });

  useEffect(() => {
    const init = async () => {
      await fetchStages();
      await fetchLeads();
      const tags = await fetchTags();
      setAvailableTags(tags);
      setInitialized(true);
    };
    init();
  }, []);

  useEffect(() => {
    if (initialLeadId && initialized) {
      setDetailDrawerId(initialLeadId);
    }
  }, [initialLeadId, initialized]);

  const filteredLeads = useMemo(() => {
    if (!leads) return [];
    const now = Date.now();

    switch (selectedFilter) {
      case "lost":
        return leads.filter((l) => l.status === "LOST");
      case "snoozed":
        return leads.filter((l) => l.snoozeUntil && new Date(l.snoozeUntil).getTime() > now);
      case "list":
        return selectedListId ? leads.filter((l) => l.listId === selectedListId) : leads;
      case "all":
      default:
        return leads.filter((l) => l.status !== "LOST");
    }
  }, [leads, selectedFilter, selectedListId]);

  const lostLeadsCount = useMemo(() => {
    return leads?.filter((l) => l.status === "LOST")?.length || 0;
  }, [leads]);

  const snoozedLeadsCount = useMemo(() => {
    const now = Date.now();
    return (
      leads?.filter((l) => l.snoozeUntil && new Date(l.snoozeUntil).getTime() > now)?.length || 0
    );
  }, [leads]);

  const selectedLead = useMemo(() => {
    if (!detailDrawerId || !filteredLeads) return null;
    return filteredLeads.find((l) => l.id === detailDrawerId) || null;
  }, [detailDrawerId, filteredLeads]);

  const leadActivities: LeadActivity[] = useMemo(() => {
    if (!leadActivitiesData?.data) return [];
    return leadActivitiesData.data.map((a) => ({
      id: a._id,
      type: a.type as LeadActivityType,
      subject: a.subject,
      description: a.description ?? null,
      outcome: a.outcome ?? null,
      callOutcome: (a.callOutcome as CallOutcome) ?? null,
      duration: a.duration ?? null,
      occurredAt: a.occurredAt
        ? new Date(a.occurredAt).toISOString()
        : new Date(a.createdAt).toISOString(),
      createdAt: new Date(a.createdAt).toISOString(),
      user: a.user ? { id: a.user.id, name: a.user.name, avatarUrl: a.user.avatarUrl } : undefined,
    }));
  }, [leadActivitiesData]);

  const leadTasks: LeadTask[] = useMemo(() => {
    if (!leadTasksData?.data) return [];
    return leadTasksData.data.map((t) => ({
      id: t._id,
      title: t.title,
      description: t.description ?? null,
      dueDate: t.dueDate ? new Date(t.dueDate).toISOString() : new Date().toISOString(),
      priority: t.priority as "HIGH" | "MEDIUM" | "LOW",
      status: t.status as "TODO" | "IN_PROGRESS" | "COMPLETED",
      assignee: t.assignee
        ? { id: t.assignee.id, name: t.assignee.name, avatarUrl: t.assignee.avatarUrl }
        : undefined,
    }));
  }, [leadTasksData]);

  const usersList = useMemo(() => {
    if (!users) return [];
    return users.map((u: { id: string; name: string; avatarUrl?: string }) => ({
      id: u.id,
      name: u.name,
      avatarUrl: u.avatarUrl,
    }));
  }, [users]);

  const currentLeadIndex = useMemo(() => {
    if (!detailDrawerId || !filteredLeads) return -1;
    return filteredLeads.findIndex((l) => l.id === detailDrawerId);
  }, [detailDrawerId, filteredLeads]);

  const handleNavigatePrev = useCallback(() => {
    if (currentLeadIndex > 0 && filteredLeads) {
      setDetailDrawerId(filteredLeads[currentLeadIndex - 1].id);
    }
  }, [currentLeadIndex, filteredLeads]);

  const handleNavigateNext = useCallback(() => {
    if (filteredLeads && currentLeadIndex < filteredLeads.length - 1) {
      setDetailDrawerId(filteredLeads[currentLeadIndex + 1].id);
    }
  }, [currentLeadIndex, filteredLeads]);

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stages[0]) {
      alert("No stages available. Please contact support to set up lead stages.");
      return;
    }

    setCreating(true);

    const result = await createLead({
      ...formData,
      stageId: stages[0].id,
      status: "ACTIVE",
      score: 0,
    });

    if (result.success) {
      setShowCreateModal(false);
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        company: "",
        jobTitle: "",
        temperature: "WARM",
        priority: "MEDIUM",
      });
      await fetchLeads();
    } else {
      alert(`Failed to create lead: ${result.error || "Unknown error"}`);
    }
    setCreating(false);
  };

  if (!initialized) {
    return (
      <div className="h-full bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-2rem)] bg-zinc-50 dark:bg-zinc-950 flex overflow-hidden max-lg:h-screen">
      <LeadListSidebar
        lists={leadLists ?? []}
        selectedListId={selectedListId}
        selectedFilter={selectedFilter}
        allLeadsCount={allLeadsCount ?? 0}
        lostLeadsCount={lostLeadsCount}
        snoozedLeadsCount={snoozedLeadsCount}
        onSelectList={setSelectedListId}
        onSelectFilter={setSelectedFilter}
        onCreateList={() => setShowListModal(true)}
        onEditList={(id) => {
          setShowListModal(true);
        }}
        onDeleteList={async (id) => {
          await deleteLeadList(id);
        }}
        onSetDefault={async (id) => {
          await setDefaultLeadList(id);
        }}
        onManageLists={() => setShowListModal(true)}
        isAdmin={true}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      <div className="flex-1 min-w-0 overflow-y-auto">
        {showCreateModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-lg">
              <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-700">
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  Add New Lead
                </h2>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-zinc-500" />
                </button>
              </div>
              <form onSubmit={handleCreateLead} className="p-4 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      First Name
                    </label>
                    <input
                      type="text"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="John"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="Doe"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="john@company.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="+1 (555) 000-0000"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Company
                    </label>
                    <input
                      type="text"
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="Acme Inc"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Job Title
                    </label>
                    <input
                      type="text"
                      value={formData.jobTitle}
                      onChange={(e) => setFormData({ ...formData, jobTitle: e.target.value })}
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="Marketing Manager"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Temperature
                    </label>
                    <select
                      value={formData.temperature}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          temperature: e.target.value as "HOT" | "WARM" | "COLD",
                        })
                      }
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    >
                      <option value="HOT">Hot</option>
                      <option value="WARM">Warm</option>
                      <option value="COLD">Cold</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                      Priority
                    </label>
                    <select
                      value={formData.priority}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          priority: e.target.value as "HIGH" | "MEDIUM" | "LOW",
                        })
                      }
                      className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    >
                      <option value="HIGH">High</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="LOW">Low</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-zinc-200 dark:border-zinc-700">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creating}
                    className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white rounded-lg font-medium transition-colors"
                  >
                    {creating ? "Creating..." : "Create Lead"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <PipelineLeads
          leadStages={
            stages.length > 0
              ? stages
              : [
                  {
                    id: "temp-1",
                    name: "New",
                    order: 0,
                    color: "#6b7280",
                    isDefault: true,
                    isConvertible: false,
                  },
                  {
                    id: "temp-2",
                    name: "Contacted",
                    order: 1,
                    color: "#3b82f6",
                    isDefault: false,
                    isConvertible: false,
                  },
                  {
                    id: "temp-3",
                    name: "Qualified",
                    order: 2,
                    color: "#8b5cf6",
                    isDefault: false,
                    isConvertible: false,
                  },
                  {
                    id: "temp-4",
                    name: "Opportunity",
                    order: 3,
                    color: "#10b981",
                    isDefault: false,
                    isConvertible: true,
                  },
                ]
          }
          leads={filteredLeads || []}
          activities={[]}
          tasks={[]}
          tags={availableTags}
          leadSources={[]}
          leadMetrics={{
            totalLeads: filteredLeads?.length || 0,
            byStatus: [
              {
                status: "ACTIVE",
                _count: filteredLeads?.filter((l) => l.status === "ACTIVE")?.length || 0,
              },
              {
                status: "CONVERTED",
                _count: filteredLeads?.filter((l) => l.status === "CONVERTED")?.length || 0,
              },
              {
                status: "LOST",
                _count: filteredLeads?.filter((l) => l.status === "LOST")?.length || 0,
              },
            ],
            byStage: stages.map((s) => ({
              stageId: s.id,
              _count: filteredLeads?.filter((l) => l.stageId === s.id)?.length || 0,
            })),
            byTemperature: [
              {
                temperature: "HOT",
                _count: filteredLeads?.filter((l) => l.temperature === "HOT")?.length || 0,
              },
              {
                temperature: "WARM",
                _count: filteredLeads?.filter((l) => l.temperature === "WARM")?.length || 0,
              },
              {
                temperature: "COLD",
                _count: filteredLeads?.filter((l) => l.temperature === "COLD")?.length || 0,
              },
            ],
            avgScore:
              filteredLeads && filteredLeads.length > 0
                ? Math.round(
                    filteredLeads.reduce((sum, l) => sum + (l.score || 0), 0) /
                      filteredLeads.length,
                  )
                : 0,
          }}
          detailDrawerId={detailDrawerId}
          onCloseDrawer={() => setDetailDrawerId(null)}
          onViewLead={(id) => setDetailDrawerId(id)}
          onCreateLead={() => setShowCreateModal(true)}
          onEditLead={async (id, updates) => {
            await updateLead(id, updates);
            await fetchLeads();
          }}
          onDeleteLead={async (id) => {
            await deleteLead(id);
            await fetchLeads();
          }}
          onMoveLead={async (id, stageId) => {
            await moveLead(id, stageId);
            await fetchLeads();
          }}
          onUpdateScore={async (id, score) => {
            await updateLeadScore(id, score);
            await fetchLeads();
          }}
          onLogActivity={async (data) => {
            return { success: true };
          }}
          onConvertToContact={async (id, options) => {
            const result = await convertToContact(
              id,
              options as unknown as Record<string, unknown>,
            );
            if (result.success) {
              await fetchLeads();
            } else {
              alert(`Failed to convert: ${result.error || "Unknown error"}`);
            }
          }}
          onConvertToDeal={async (id, options) => {
            const result = await convertToDeal(id, options as unknown as Record<string, unknown>);
            if (result.success) {
              await fetchLeads();
            } else {
              alert(`Failed to convert: ${result.error || "Unknown error"}`);
            }
          }}
          isAdmin={true}
          onManageStages={() => setShowStageModal(true)}
          users={usersList}
          filters={leadFilters}
          onFiltersChange={setLeadFilters}
          sortBy={sortBy}
          onSortChange={setSortBy}
          onCreateTag={async (tagData) => {
            const result = await createTag(tagData);
            if (result.success) {
              const tags = await fetchTags();
              setAvailableTags(tags);
              return result.tag;
            }
            return null;
          }}
          onUpdateLeadTags={async (leadId, tagIds) => {
            await updateLeadTags(leadId, tagIds);
          }}
        />

        {selectedLead && (
          <LeadDetailDrawer
            lead={selectedLead}
            stages={stages}
            activities={leadActivities}
            tasks={leadTasks}
            users={usersList}
            isOpen={!!detailDrawerId}
            isExpanded={drawerExpanded}
            onClose={() => {
              setDetailDrawerId(null);
              setDrawerExpanded(false);
            }}
            onToggleExpand={() => setDrawerExpanded(!drawerExpanded)}
            onNavigatePrev={handleNavigatePrev}
            onNavigateNext={handleNavigateNext}
            hasPrev={currentLeadIndex > 0}
            hasNext={filteredLeads ? currentLeadIndex < filteredLeads.length - 1 : false}
            onUpdateLead={async (updates) => {
              await updateLead(detailDrawerId!, updates);
              await fetchLeads();
            }}
            onMoveLead={async (stageId) => {
              await moveLead(detailDrawerId!, stageId);
              await fetchLeads();
            }}
            onUpdateScore={async (score) => {
              await updateLeadScore(detailDrawerId!, score);
              await fetchLeads();
            }}
            onLogActivity={async (data) => {
              await logActivity(selectedLeadId!, {
                type: data.type,
                subject: data.subject,
                description: data.description,
                callOutcome: data.callOutcome,
                duration: data.duration,
              });
            }}
            onCreateTask={async (data) => {
              await createTask(selectedLeadId!, {
                title: data.title,
                description: data.description,
                dueDate: new Date(data.dueDate).getTime(),
                priority: data.priority,
              });
            }}
            onCompleteTask={async (taskId) => {
              await completeTask(taskId as Id<"tasks">);
            }}
            onConvertToContact={async (options) => {
              const result = await convertToContact(
                detailDrawerId!,
                options as unknown as Record<string, unknown>,
              );
              if (result.success) {
                await fetchLeads();
              }
            }}
            onConvertToDeal={async (options) => {
              const result = await convertToDeal(
                detailDrawerId!,
                options as unknown as Record<string, unknown>,
              );
              if (result.success) {
                setDetailDrawerId(null);
                await fetchLeads();
              }
            }}
            onMarkAsLost={async (reason, otherReason) => {
              await markAsLost(selectedLeadId!, reason, otherReason);
              await fetchLeads();
            }}
            onSnoozeLead={async (until, reason) => {
              await snoozeLead(selectedLeadId!, new Date(until).getTime(), reason, true);
              await fetchLeads();
            }}
            onDeleteLead={async () => {
              await deleteLead(detailDrawerId!);
              setDetailDrawerId(null);
              await fetchLeads();
            }}
          />
        )}
      </div>

      <LeadStageManagementModal
        isOpen={showStageModal}
        onClose={() => setShowStageModal(false)}
        stages={stages}
        onCreateStage={async (data) => {
          await createLeadStage(data);
          await fetchStages();
        }}
        onUpdateStage={async (id, data) => {
          await updateLeadStage(id as Id<"leadStages">, data);
          await fetchStages();
        }}
        onDeleteStage={async (id) => {
          await deleteLeadStage(id as Id<"leadStages">);
          await fetchStages();
        }}
        onReorderStages={async (stageIds) => {
          await reorderLeadStages(stageIds as Id<"leadStages">[]);
          await fetchStages();
        }}
      />

      <LeadListManagementModal
        isOpen={showListModal}
        onClose={() => setShowListModal(false)}
        lists={(leadLists ?? []).map((l) => ({
          ...l,
          useCustomStages: l.useCustomStages ?? false,
        }))}
        onCreateList={async (data) => {
          await createLeadList(data);
        }}
        onUpdateList={async (id, data) => {
          await updateLeadList(id, data);
        }}
        onDeleteList={async (id) => {
          await deleteLeadList(id);
        }}
        onSetDefault={async (id) => {
          await setDefaultLeadList(id);
        }}
        onReorderLists={async (listIds) => {
          await reorderLeadLists(listIds);
        }}
      />
    </div>
  );
}
