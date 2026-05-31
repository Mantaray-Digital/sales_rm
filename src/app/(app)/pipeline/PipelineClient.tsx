"use client";

import { PipelineDeals } from "@/components/sections/pipeline-deals/PipelineDeals";
import { CreateDealModal } from "@/components/sections/pipeline-deals/CreateDealModal";
import { StageManagementModal } from "@/components/sections/pipeline-deals/StageManagementModal";
import { CloseDealModal } from "@/components/sections/pipeline-deals/CloseDealModal";
import { ReasonsManagementModal } from "@/components/sections/pipeline-deals/ReasonsManagementModal";
import { useState, useEffect } from "react";
import {
  useCreateDeal,
  useUpdateDeal,
  useDeleteDeal,
  useMoveDealStage,
  useCloseDeal,
  useReopenDeal,
  useCreateDealStage,
  useUpdateDealStage,
  useDeleteDealStage,
  useReorderDealStages,
} from "@/hooks/convex/useDeals";
import {
  useCreateActivity,
  useDealActivities,
  type ActivityType,
} from "@/hooks/convex/useActivities";
import type { Id } from "@/convex/_generated/dataModel";

interface Reason {
  id: string;
  name: string;
  category?: string;
}

interface PipelineClientProps {
  dealStages: any[];
  deals: any[];
  closedDeals: any[];
  contacts: any[];
  accounts: any[];
  tags: any[];
  wonReasons: Reason[];
  lostReasons: Reason[];
  pipelineMetrics: {
    totalValue: number;
    weightedValue: number;
    dealCount: number;
    activeDeals: number;
    wonDeals: number;
    lostDeals: number;
    winRate: number;
  };
  isAdmin?: boolean;
  initialDealId?: string | null;
}

export function PipelineClient(props: PipelineClientProps) {
  const [selectedDealId, setSelectedDealId] = useState<string | null>(props.initialDealId || null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isStageModalOpen, setIsStageModalOpen] = useState(false);
  const [isReasonsModalOpen, setIsReasonsModalOpen] = useState(false);
  const [closingDealId, setClosingDealId] = useState<string | null>(null);

  const { createDeal } = useCreateDeal();
  const { updateDeal } = useUpdateDeal();
  const { deleteDeal } = useDeleteDeal();
  const { moveDealStage } = useMoveDealStage();
  const { closeDeal } = useCloseDeal();
  const { reopenDeal } = useReopenDeal();
  const { createDealStage } = useCreateDealStage();
  const { updateDealStage } = useUpdateDealStage();
  const { deleteDealStage } = useDeleteDealStage();
  const { reorderDealStages } = useReorderDealStages();
  const { createActivity } = useCreateActivity();

  const dealActivitiesResult = useDealActivities(selectedDealId as Id<"deals"> | null);
  const dealActivities = (dealActivitiesResult?.data ?? [])
    .filter((a) => a.user !== null)
    .map((a) => ({
      id: String(a._id),
      type: a.type,
      subject: a.subject,
      description: a.description ?? "",
      outcome: a.outcome,
      duration: a.duration,
      occurredAt: new Date(a.occurredAt).toISOString(),
      editedAt: a.editedAt ? new Date(a.editedAt).toISOString() : undefined,
      deletedAt: a.deletedAt ? new Date(a.deletedAt).toISOString() : undefined,
      user: {
        id: String(a.user!.id),
        name: a.user!.name,
        avatarUrl: a.user!.avatarUrl,
      },
      dealId: selectedDealId ?? undefined,
      deal: selectedDealId ? { id: selectedDealId, name: "" } : undefined,
      contact: a.contact ? { id: String(a.contact.id), name: a.contact.name } : undefined,
      account: undefined,
    }));

  const handleViewDeal = (id: string) => {
    setSelectedDealId(id);
  };

  const handleCloseDrawer = () => {
    setSelectedDealId(null);
  };

  const handleCreateDeal = () => {
    setIsCreateModalOpen(true);
  };

  const handleCreateDealSubmit = async (data: any) => {
    try {
      const stageId = data.stageId as Id<"dealStages">;
      await createDeal({
        name: data.name,
        value: data.value,
        stageId,
        contactId: data.contactId as Id<"contacts"> | undefined,
        accountId: data.accountId as Id<"accounts"> | undefined,
        temperature: data.temperature,
        priority: data.priority,
        expectedCloseDate: data.expectedCloseDate
          ? new Date(data.expectedCloseDate).getTime()
          : undefined,
        description: data.description,
      });
      setIsCreateModalOpen(false);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || "Failed to create deal" };
    }
  };

  const handleEditDeal = async (id: string, updates: any) => {
    setIsLoading(true);
    try {
      await updateDeal(id as Id<"deals">, updates);
      setSelectedDealId(null);
    } catch (error: any) {
      console.error("Failed to update deal:", error.message);
      alert("Failed to update deal: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteDeal = async (id: string) => {
    if (!confirm("Are you sure you want to delete this deal?")) {
      return;
    }

    setIsLoading(true);
    try {
      await deleteDeal(id as Id<"deals">);
      setSelectedDealId(null);
    } catch (error: any) {
      console.error("Failed to delete deal:", error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMoveDeal = async (dealId: string, newStageId: string) => {
    setIsLoading(true);
    try {
      await moveDealStage(dealId as Id<"deals">, newStageId as Id<"dealStages">);
    } catch (error: any) {
      console.error("Failed to move deal:", error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkDelete = async (ids: string[]) => {
    if (!confirm(`Are you sure you want to delete ${ids.length} deals?`)) {
      return;
    }

    setIsLoading(true);
    try {
      for (const id of ids) {
        await deleteDeal(id as Id<"deals">);
      }
      setSelectedIds([]);
    } catch (error: any) {
      console.error("Failed to bulk delete:", error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkTag = (ids: string[], tagId: string) => {
    console.log("Bulk tag not implemented:", ids, tagId);
  };

  const handleBulkAssignOwner = (ids: string[], owner: string) => {
    console.log("Bulk assign owner not implemented:", ids, owner);
  };

  const handleCompleteTask = (taskId: string) => {
    console.log("Complete task not implemented:", taskId);
  };

  const handleLogActivity = async (data: {
    type: "CALL" | "EMAIL" | "MEETING" | "NOTE";
    subject: string;
    description?: string;
    outcome?: "POSITIVE" | "NEUTRAL" | "NEGATIVE";
    duration?: number;
    occurredAt?: string;
    dealId?: string;
    contactId?: string;
  }) => {
    try {
      await createActivity({
        type: data.type,
        subject: data.subject,
        description: data.description,
        outcome: data.outcome,
        duration: data.duration,
        dealId: data.dealId as Id<"deals"> | undefined,
        contactId: data.contactId as Id<"contacts"> | undefined,
      });
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const handleOpenCloseDeal = (id: string) => {
    setClosingDealId(id);
  };

  const handleReopenDeal = async (id: string, stageId?: string) => {
    if (!stageId) {
      alert("Please select a stage to reopen the deal");
      return;
    }
    setIsLoading(true);
    try {
      await reopenDeal(id as Id<"deals">);
      await moveDealStage(id as Id<"deals">, stageId as Id<"dealStages">);
      setSelectedDealId(null);
    } catch (error: any) {
      console.error("Failed to reopen deal:", error.message);
      alert("Failed to reopen deal: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCloseDealSubmit = async (data: {
    status: "WON" | "LOST";
    value?: number;
    reasonId?: string;
    notes?: string;
    closeDate?: string;
  }) => {
    if (!closingDealId) {
      return { success: false, error: "No deal selected" };
    }
    try {
      await closeDeal(
        closingDealId as Id<"deals">,
        data.status,
        data.reasonId as Id<"dealReasons"> | undefined,
        data.notes,
        data.value,
        data.closeDate ? new Date(data.closeDate).getTime() : undefined,
      );
      setClosingDealId(null);
      setSelectedDealId(null);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || "Failed to close deal" };
    }
  };

  const handleManageStages = () => {
    setIsStageModalOpen(true);
  };

  const handleCreateStage = async (data: { name: string; probability: number; color: string }) => {
    try {
      const stages = props.dealStages;
      const maxOrder = stages.reduce((max, s) => Math.max(max, s.order || 0), 0);
      await createDealStage({
        name: data.name,
        probability: data.probability,
        color: data.color,
        order: maxOrder + 1,
      });
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || "Failed to create stage" };
    }
  };

  const handleUpdateStage = async (
    id: string,
    data: { name?: string; probability?: number; color?: string; order?: number },
  ) => {
    try {
      await updateDealStage(id as Id<"dealStages">, data);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || "Failed to update stage" };
    }
  };

  const handleDeleteStage = async (id: string) => {
    try {
      await deleteDealStage(id as Id<"dealStages">);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || "Failed to delete stage" };
    }
  };

  const handleSetDefaultStage = async (id: string) => {
    console.log("Set default stage not implemented:", id);
    return { success: false, error: "Not implemented" };
  };

  const handleReorderStages = async (stages: { id: string; order: number }[]) => {
    try {
      await reorderDealStages(
        stages.map((s) => ({
          id: s.id as Id<"dealStages">,
          order: s.order,
        })),
      );
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || "Failed to reorder stages" };
    }
  };

  const handleManageReasons = () => {
    setIsReasonsModalOpen(true);
  };

  const handleCreateWonReason = async (data: { name: string; category?: string }) => {
    console.log("Create won reason not implemented:", data);
    return { success: false, error: "Not implemented" };
  };

  const handleUpdateWonReason = async (id: string, data: { name?: string; category?: string }) => {
    console.log("Update won reason not implemented:", id, data);
    return { success: false, error: "Not implemented" };
  };

  const handleDeleteWonReason = async (id: string) => {
    console.log("Delete won reason not implemented:", id);
    return { success: false, error: "Not implemented" };
  };

  const handleCreateLostReason = async (data: { name: string; category?: string }) => {
    console.log("Create lost reason not implemented:", data);
    return { success: false, error: "Not implemented" };
  };

  const handleUpdateLostReason = async (id: string, data: { name?: string; category?: string }) => {
    console.log("Update lost reason not implemented:", id, data);
    return { success: false, error: "Not implemented" };
  };

  const handleDeleteLostReason = async (id: string) => {
    console.log("Delete lost reason not implemented:", id);
    return { success: false, error: "Not implemented" };
  };

  const closingDeal = closingDealId ? props.deals.find((d) => d.id === closingDealId) : null;

  return (
    <>
      <PipelineDeals
        {...props}
        activities={dealActivities}
        tasks={[]}
        detailDrawerId={selectedDealId}
        selectedIds={selectedIds}
        onViewDeal={handleViewDeal}
        onCloseDrawer={handleCloseDrawer}
        onCreateDeal={handleCreateDeal}
        onEditDeal={handleEditDeal}
        onDeleteDeal={handleDeleteDeal}
        onMoveDeal={handleMoveDeal}
        onCloseDeal={handleOpenCloseDeal}
        onBulkDelete={handleBulkDelete}
        onBulkTag={handleBulkTag}
        onBulkAssignOwner={handleBulkAssignOwner}
        onCompleteTask={handleCompleteTask}
        onLogActivity={handleLogActivity}
        onReopenDeal={handleReopenDeal}
        isAdmin={props.isAdmin}
        onManageStages={handleManageStages}
        onManageReasons={handleManageReasons}
      />

      <CreateDealModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateDealSubmit}
        stages={props.dealStages}
        contacts={props.contacts}
        accounts={props.accounts}
        tags={props.tags}
      />

      {props.isAdmin && (
        <StageManagementModal
          isOpen={isStageModalOpen}
          onClose={() => setIsStageModalOpen(false)}
          stages={props.dealStages}
          onCreateStage={handleCreateStage}
          onUpdateStage={handleUpdateStage}
          onDeleteStage={handleDeleteStage}
          onSetDefaultStage={handleSetDefaultStage}
          onReorderStages={handleReorderStages}
        />
      )}

      <CloseDealModal
        isOpen={!!closingDealId}
        onClose={() => setClosingDealId(null)}
        deal={
          closingDeal
            ? {
                id: closingDeal.id,
                title: closingDeal.title,
                value: closingDeal.value,
                contactName: closingDeal.contactName,
                accountName: closingDeal.accountName,
              }
            : null
        }
        wonReasons={props.wonReasons}
        lostReasons={props.lostReasons}
        onCloseDeal={handleCloseDealSubmit}
        // Inline reason creation isn't persisted yet — omit so CloseDealModal
        // hides the create affordance (it gates on this prop) and users pick from
        // existing reasons. Won/lost reason management lives in the admin modal.
      />

      {props.isAdmin && (
        <ReasonsManagementModal
          isOpen={isReasonsModalOpen}
          onClose={() => setIsReasonsModalOpen(false)}
          wonReasons={props.wonReasons}
          lostReasons={props.lostReasons}
          onCreateWonReason={handleCreateWonReason}
          onUpdateWonReason={handleUpdateWonReason}
          onDeleteWonReason={handleDeleteWonReason}
          onCreateLostReason={handleCreateLostReason}
          onUpdateLostReason={handleUpdateLostReason}
          onDeleteLostReason={handleDeleteLostReason}
        />
      )}
    </>
  );
}
