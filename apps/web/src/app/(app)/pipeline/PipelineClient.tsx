'use client';

import { PipelineDeals } from '@/components/sections/pipeline-deals/PipelineDeals';
import { CreateDealModal } from '@/components/sections/pipeline-deals/CreateDealModal';
import { StageManagementModal } from '@/components/sections/pipeline-deals/StageManagementModal';
import { CloseDealModal } from '@/components/sections/pipeline-deals/CloseDealModal';
import { ReasonsManagementModal } from '@/components/sections/pipeline-deals/ReasonsManagementModal';
import { useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import {
  createDeal,
  updateDeal,
  deleteDeal,
  moveDeal,
  closeDeal,
  reopenDeal,
  bulkDeleteDeals,
  createStage,
  updateStage,
  deleteStage,
  setDefaultStage,
  reorderStages,
  createWonReason,
  updateWonReason,
  deleteWonReason,
  createLostReason,
  updateLostReason,
  deleteLostReason,
  getActivitiesForDeal,
} from '@/hooks/usePipeline';
import { createActivity } from '@/hooks/useActivities';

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
  const router = useRouter();
  const [selectedDealId, setSelectedDealId] = useState<string | null>(props.initialDealId || null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isStageModalOpen, setIsStageModalOpen] = useState(false);
  const [isReasonsModalOpen, setIsReasonsModalOpen] = useState(false);
  const [closingDealId, setClosingDealId] = useState<string | null>(null);
  const [dealActivities, setDealActivities] = useState<any[]>([]);

  // Note: Auto-refresh removed - SWR handles cache invalidation via onDataChange callback

  // Fetch activities when a deal is selected
  useEffect(() => {
    if (selectedDealId) {
      getActivitiesForDeal(selectedDealId).then((result) => {
        if (result.success && result.data) {
          setDealActivities(result.data);
        } else {
          setDealActivities([]);
        }
      });
    } else {
      setDealActivities([]);
    }
  }, [selectedDealId]);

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
      const result = await createDeal(data);
      if (result.success) {
              }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to create deal' };
    }
  };

  const handleEditDeal = async (id: string, updates: any) => {
    setIsLoading(true);
    try {
      const result = await updateDeal(id, updates);
      if (result.success) {
        setSelectedDealId(null); // Close drawer on success
              } else {
        console.error('Failed to update deal:', result.error);
        alert('Failed to update deal: ' + result.error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteDeal = async (id: string) => {
    if (!confirm('Are you sure you want to delete this deal?')) {
      return;
    }

    setIsLoading(true);
    try {
      const result = await deleteDeal(id);
      if (result.success) {
        setSelectedDealId(null);
              } else {
        console.error('Failed to delete deal:', result.error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleMoveDeal = async (dealId: string, newStageId: string) => {
    setIsLoading(true);
    try {
      const result = await moveDeal(dealId, newStageId);
      if (result.success) {
              } else {
        console.error('Failed to move deal:', result.error);
      }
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
      const result = await bulkDeleteDeals(ids);
      if (result.success) {
        setSelectedIds([]);
              } else {
        console.error('Failed to bulk delete:', result.error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkTag = (ids: string[], tagId: string) => {
    // TODO: Implement bulk tag
    console.log('Bulk tag:', ids, tagId);
  };

  const handleBulkAssignOwner = (ids: string[], owner: string) => {
    // TODO: Implement bulk assign owner
    console.log('Bulk assign owner:', ids, owner);
  };

  const handleCompleteTask = (taskId: string) => {
    // TODO: Implement task completion
    console.log('Complete task:', taskId);
  };

  const handleLogActivity = async (data: {
    type: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE';
    subject: string;
    description?: string;
    outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
    duration?: number;
    occurredAt?: string;
    dealId?: string;
    contactId?: string;
  }) => {
    const result = await createActivity(data);
    if (result.success && selectedDealId) {
      // Refresh activities for the deal
      const activitiesResult = await getActivitiesForDeal(selectedDealId);
      if (activitiesResult.success && activitiesResult.data) {
        setDealActivities(activitiesResult.data);
      }
    }
    return result;
  };

  const handleOpenCloseDeal = (id: string) => {
    setClosingDealId(id);
  };

  const handleReopenDeal = async (id: string, stageId?: string) => {
    if (!stageId) {
      alert('Please select a stage to reopen the deal');
      return;
    }
    setIsLoading(true);
    try {
      const result = await reopenDeal(id, stageId);
      if (result.success) {
        setSelectedDealId(null); // Close drawer on success
      } else {
        console.error('Failed to reopen deal:', result.error);
        alert('Failed to reopen deal: ' + result.error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCloseDealSubmit = async (data: {
    status: 'WON' | 'LOST';
    value?: number;
    reasonId?: string;
    notes?: string;
    closeDate?: string;
  }) => {
    if (!closingDealId) {
      return { success: false, error: 'No deal selected' };
    }
    try {
      const result = await closeDeal(closingDealId, data);
      if (result.success) {
        setClosingDealId(null);
        setSelectedDealId(null); // Close drawer too
              }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to close deal' };
    }
  };

  // Stage management handlers
  const handleManageStages = () => {
    setIsStageModalOpen(true);
  };

  const handleCreateStage = async (data: {
    name: string;
    probability: number;
    color: string;
  }) => {
    try {
      const result = await createStage(data);
      if (result.success) {
              }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to create stage' };
    }
  };

  const handleUpdateStage = async (
    id: string,
    data: { name?: string; probability?: number; color?: string; order?: number }
  ) => {
    try {
      const result = await updateStage(id, data);
      if (result.success) {
              }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to update stage' };
    }
  };

  const handleDeleteStage = async (id: string) => {
    try {
      const result = await deleteStage(id);
      if (result.success) {
              }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to delete stage' };
    }
  };

  const handleSetDefaultStage = async (id: string) => {
    try {
      const result = await setDefaultStage(id);
      if (result.success) {
              }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to set default stage' };
    }
  };

  const handleReorderStages = async (stages: { id: string; order: number }[]) => {
    try {
      const result = await reorderStages(stages);
      if (result.success) {
              }
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to reorder stages' };
    }
  };

  // Reasons management handlers
  const handleManageReasons = () => {
    setIsReasonsModalOpen(true);
  };

  const handleCreateWonReason = async (data: { name: string; category?: string }) => {
    try {
      const result = await createWonReason(data);
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to create won reason' };
    }
  };

  const handleUpdateWonReason = async (id: string, data: { name?: string; category?: string }) => {
    try {
      const result = await updateWonReason(id, data);
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to update won reason' };
    }
  };

  const handleDeleteWonReason = async (id: string) => {
    try {
      const result = await deleteWonReason(id);
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to delete won reason' };
    }
  };

  const handleCreateLostReason = async (data: { name: string; category?: string }) => {
    try {
      const result = await createLostReason(data);
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to create lost reason' };
    }
  };

  const handleUpdateLostReason = async (id: string, data: { name?: string; category?: string }) => {
    try {
      const result = await updateLostReason(id, data);
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to update lost reason' };
    }
  };

  const handleDeleteLostReason = async (id: string) => {
    try {
      const result = await deleteLostReason(id);
      return result;
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to delete lost reason' };
    }
  };

  // Get closing deal data for the modal
  const closingDeal = closingDealId
    ? props.deals.find((d) => d.id === closingDealId)
    : null;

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

      {/* Create Deal Modal */}
      <CreateDealModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateDealSubmit}
        stages={props.dealStages}
        contacts={props.contacts}
        accounts={props.accounts}
        tags={props.tags}
      />

      {/* Stage Management Modal (Admin Only) */}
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

      {/* Close Deal Modal */}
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
        onCreateWonReason={handleCreateWonReason}
        onCreateLostReason={handleCreateLostReason}
      />

      {/* Reasons Management Modal (Admin Only) */}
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
