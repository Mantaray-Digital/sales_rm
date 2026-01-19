'use client';

import { useEffect } from 'react';
import { PipelineLeads } from '@/components/sections/leads/Pipeline-leads';
import { useLeadData } from '@/hooks/useLeadData';

export default function LeadsPage() {
  const {
    leads,
    loading,
    error,
    fetchLeads,
    updateLead,
    moveLead,
    updateLeadScore,
    deleteLead,
    convertToContact,
    convertToDeal,
  } = useLeadData();

  useEffect(() => {
    fetchLeads();
  }, []);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <PipelineLeads
        leadStages={[
          { id: '1', name: 'New', order: 0, color: '#6b7280', isDefault: true, isConvertible: false },
          { id: '2', name: 'Contacted', order: 1, color: '#3b82f6', isDefault: false, isConvertible: false },
          { id: '3', name: 'Qualified', order: 2, color: '#8b5cf6', isDefault: false, isConvertible: false },
          { id: '4', name: 'Nurturing', order: 3, color: '#f59e0b', isDefault: false, isConvertible: false },
          { id: '5', name: 'Opportunity', order: 4, color: '#10b981', isDefault: false, isConvertible: true },
          { id: '6', name: 'Lost', order: 5, color: '#ef4444', isDefault: false, isConvertible: false },
        ]}
        leads={leads || []}
        activities={[]}
        tasks={[]}
        tags={[]}
        leadSources={[]}
        leadMetrics={{
          totalLeads: leads?.length || 0,
          byStatus: [
            { status: 'NEW', _count: leads?.filter(l => l.status === 'NEW')?.length || 0 },
            { status: 'CONTACTED', _count: leads?.filter(l => l.status === 'CONTACTED')?.length || 0 },
            { status: 'QUALIFIED', _count: leads?.filter(l => l.status === 'QUALIFIED')?.length || 0 },
            { status: 'CONVERTED', _count: leads?.filter(l => l.status === 'CONVERTED')?.length || 0 },
            { status: 'LOST', _count: leads?.filter(l => l.status === 'LOST')?.length || 0 },
          ],
          byStage: [
            { stageId: '1', _count: leads?.filter(l => l.stageId === '1')?.length || 0 },
            { stageId: '2', _count: leads?.filter(l => l.stageId === '2')?.length || 0 },
            { stageId: '3', _count: leads?.filter(l => l.stageId === '3')?.length || 0 },
            { stageId: '4', _count: leads?.filter(l => l.stageId === '4')?.length || 0 },
            { stageId: '5', _count: leads?.filter(l => l.stageId === '5')?.length || 0 },
            { stageId: '6', _count: leads?.filter(l => l.stageId === '6')?.length || 0 },
          ],
          byTemperature: [
            { temperature: 'HOT', _count: leads?.filter(l => l.temperature === 'HOT')?.length || 0 },
            { temperature: 'WARM', _count: leads?.filter(l => l.temperature === 'WARM')?.length || 0 },
            { temperature: 'COLD', _count: leads?.filter(l => l.temperature === 'COLD')?.length || 0 },
          ],
          avgScore: 0,
        }}
        onViewLead={(id) => console.log('Viewing lead:', id)}
        onCreateLead={() => console.log('Create lead')}
        onEditLead={(id, updates) => {
          console.log('Edit lead:', id, updates);
          updateLead(id, updates);
        }}
        onDeleteLead={(id) => {
          console.log('Delete lead:', id);
          deleteLead(id);
        }}
        onMoveLead={(id, newStageId) => {
          console.log('Move lead:', id, newStageId);
          moveLead(id, newStageId);
        }}
        onUpdateScore={(id, score) => {
          console.log('Update score:', id, score);
          updateLeadScore(id, score);
        }}
        onBulkDelete={(ids) => console.log('Bulk delete:', ids)}
        onBulkMove={(ids, stageId) => console.log('Bulk move:', ids, stageId)}
        onBulkAssignOwner={(ids, ownerId) => console.log('Bulk assign:', ids, ownerId)}
        onLogActivity={async (data) => {
          console.log('Log activity:', data);
          return { success: true };
        }}
        onConvertToContact={(id, options) => console.log('Convert to contact:', id, options)}
        onConvertToDeal={(id, options) => console.log('Convert to deal:', id, options)}
        isAdmin={false}
        onManageStages={() => console.log('Manage stages')}
      />
    </div>
  );
}
