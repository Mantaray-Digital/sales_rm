'use client';

import { useEffect, useState } from 'react';
import { PipelineLeads } from '@/components/sections/leads/Pipeline-leads';
import { useLeadData } from '@/hooks/useLeadData';
import { X } from 'lucide-react';

interface CreateLeadFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  jobTitle: string;
  temperature: 'HOT' | 'WARM' | 'COLD';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
}

export default function LeadsPage() {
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
  } = useLeadData();

  const [initialized, setInitialized] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [detailDrawerId, setDetailDrawerId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [availableTags, setAvailableTags] = useState<{ id: string; name: string; color: string }[]>([]);
  const [formData, setFormData] = useState<CreateLeadFormData>({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    company: '',
    jobTitle: '',
    temperature: 'WARM',
    priority: 'MEDIUM',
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

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form submitted, stages:', stages);

    if (!stages[0]) {
      alert('No stages available. Please contact support to set up lead stages.');
      return;
    }

    setCreating(true);
    console.log('Creating lead with data:', formData);

    const result = await createLead({
      ...formData,
      stageId: stages[0].id,
      status: 'NEW',
      score: 0,
    });

    console.log('Create result:', result);

    if (result.success) {
      setShowCreateModal(false);
      setFormData({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        company: '',
        jobTitle: '',
        temperature: 'WARM',
        priority: 'MEDIUM',
      });
      await fetchLeads();
    } else {
      alert(`Failed to create lead: ${result.error || 'Unknown error'}`);
    }
    setCreating(false);
  };

  if (!initialized) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-xl w-full max-w-lg">
            <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-700">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Add New Lead</h2>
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
                  Email *
                </label>
                <input
                  type="email"
                  required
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
                    onChange={(e) => setFormData({ ...formData, temperature: e.target.value as 'HOT' | 'WARM' | 'COLD' })}
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  >
                    <option value="HOT">🔥 Hot</option>
                    <option value="WARM">☀️ Warm</option>
                    <option value="COLD">❄️ Cold</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value as 'HIGH' | 'MEDIUM' | 'LOW' })}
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
                  disabled={creating || !formData.email}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white rounded-lg font-medium transition-colors"
                >
                  {creating ? 'Creating...' : 'Create Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PipelineLeads
        leadStages={stages.length > 0 ? stages : [
          { id: 'temp-1', name: 'New', order: 0, color: '#6b7280', isDefault: true, isConvertible: false },
          { id: 'temp-2', name: 'Contacted', order: 1, color: '#3b82f6', isDefault: false, isConvertible: false },
          { id: 'temp-3', name: 'Qualified', order: 2, color: '#8b5cf6', isDefault: false, isConvertible: false },
          { id: 'temp-4', name: 'Opportunity', order: 3, color: '#10b981', isDefault: false, isConvertible: true },
        ]}
        leads={leads || []}
        activities={[]}
        tasks={[]}
        tags={availableTags}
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
          byStage: stages.map(s => ({ stageId: s.id, _count: leads?.filter(l => l.stageId === s.id)?.length || 0 })),
          byTemperature: [
            { temperature: 'HOT', _count: leads?.filter(l => l.temperature === 'HOT')?.length || 0 },
            { temperature: 'WARM', _count: leads?.filter(l => l.temperature === 'WARM')?.length || 0 },
            { temperature: 'COLD', _count: leads?.filter(l => l.temperature === 'COLD')?.length || 0 },
          ],
          avgScore: 0,
        }}
        detailDrawerId={detailDrawerId}
         onCloseDrawer={() => setDetailDrawerId(null)}
        onViewLead={(id) => setDetailDrawerId(id)}
        onCreateLead={() => setShowCreateModal(true)}
        onEditLead={async (id, updates) => {
          console.log('Edit lead:', id, updates);
          await updateLead(id, updates);
          await fetchLeads();
        }}
        onDeleteLead={async (id) => {
          console.log('Delete lead:', id);
          await deleteLead(id);
          await fetchLeads();
        }}
        onUpdateScore={async (id, score) => {
          console.log('Update score:', id, score);
          await updateLeadScore(id, score);
          await fetchLeads();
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
    </div>
  );
}
