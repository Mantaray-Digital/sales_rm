import { useState, useEffect } from 'react';

function getApiBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== 'undefined') {
    if (window.location.hostname.includes('vercel.app') || window.location.hostname.includes('mantaray.digital')) {
      return 'https://api-elysia-black.vercel.app/api/v1';
    }
  }
  return 'http://localhost:3001/api/v1';
}

interface LeadStage {
  id: string;
  name: string;
  order: number;
  color?: string;
  isDefault?: boolean;
  isConvertible: boolean;
}

interface Lead {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  company: string | null;
  jobTitle: string | null;
  website: string | null;
  stageId: string;
  ownerId: string | null;
  leadSourceId: string | null;
  formId: string | null;
  score: number;
  status: 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'CONVERTED' | 'LOST';
  temperature: 'HOT' | 'WARM' | 'COLD';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  notes: string | null;
  customFields: any;
  tags: { id: string; name: string; color: string }[];
  owner?: { id: string; name: string; avatarUrl?: string };
  leadSource?: { id: string; name: string };
  form?: { id: string; name: string };
  stage?: LeadStage;
  createdAt: string;
  updatedAt: string;
  convertedAt: string | null;
  convertedToContactId: string | null;
  convertedToDealId: string | null;
  daysInStage?: number;
}

export function useLeadData() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const apiUrl = getApiBaseUrl();

  const fetchLeads = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`${apiUrl}/leads`, { credentials: 'include' });
      
      if (!response.ok) {
        throw new Error('Failed to fetch leads');
      }

      const data = await response.json();
      
      setLeads(data.data || []);
      setLoading(false);
      
      return { data: data.data, error: null };
    } catch (err) {
      console.error('Error fetching leads:', err);
      setLoading(false);
      setError(err instanceof Error ? err.message : 'Failed to fetch leads');
      return { data: [], error: err instanceof Error ? err.message : 'Failed to fetch leads' };
    }
  };

  const updateLead = async (id: string, updates: Partial<Lead>) => {
    try {
      const response = await fetch(`${apiUrl}/leads/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        throw new Error('Failed to update lead');
      }

      await fetchLeads();
      
      return { success: true };
    } catch (err) {
      console.error('Error updating lead:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Failed to update lead' };
    }
  };

  const moveLead = async (leadId: string, newStageId: string) => {
    try {
      const response = await fetch(`${apiUrl}/leads/${leadId}/stage`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ stageId: newStageId }),
      });

      if (!response.ok) {
        throw new Error('Failed to move lead');
      }

      await fetchLeads();
      
      return { success: true };
    } catch (err) {
      console.error('Error moving lead:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Failed to move lead' };
    }
  };

  const updateLeadScore = async (leadId: string, score: number) => {
    try {
      const response = await fetch(`${apiUrl}/leads/${leadId}/score`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ score }),
      });

      if (!response.ok) {
        throw new Error('Failed to update lead score');
      }

      await fetchLeads();
      
      return { success: true };
    } catch (err) {
      console.error('Error updating lead score:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Failed to update lead score' };
    }
  };

  const deleteLead = async (leadId: string) => {
    try {
      const response = await fetch(`${apiUrl}/leads/${leadId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to delete lead');
      }

      await fetchLeads();
      
      return { success: true };
    } catch (err) {
      console.error('Error deleting lead:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Failed to delete lead' };
    }
  };

  const convertToContact = async (leadId: string, options: {
    accountId?: string;
    createNewAccount?: boolean;
    accountName?: string;
  }) => {
    try {
      const response = await fetch(`${apiUrl}/leads/${leadId}/convert/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(options),
      });

      if (!response.ok) {
        throw new Error('Failed to convert lead to contact');
      }

      await fetchLeads();
      
      return { success: true };
    } catch (err) {
      console.error('Error converting lead:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Failed to convert lead' };
    }
  };

  const convertToDeal = async (leadId: string, options: {
    accountId?: string;
    createNewAccount?: boolean;
    accountName?: string;
    dealName: string;
    dealValue?: number;
    dealStageId?: string;
    expectedCloseDate?: string;
  }) => {
    try {
      const response = await fetch(`${apiUrl}/leads/${leadId}/convert/deal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(options),
      });

      if (!response.ok) {
        throw new Error('Failed to convert lead to deal');
      }

      await fetchLeads();
      
      return { success: true };
    } catch (err) {
      console.error('Error converting lead to deal:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Failed to convert lead' };
    }
  };

  return {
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
  };
};
