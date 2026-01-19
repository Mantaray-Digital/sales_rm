'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { FormsList } from '@/components/sections/forms/Forms-list';
import type { Form } from '@/components/sections/forms/types';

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

export default function FormsPage() {
  const router = useRouter();
  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const apiUrl = getApiBaseUrl();

  const fetchForms = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`${apiUrl}/forms`, { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to fetch forms');
      const data = await response.json();
      setForms(data.data || []);
    } catch (err) {
      console.error('Error fetching forms:', err);
      setError(err instanceof Error ? err.message : 'Failed to load forms');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForms();
  }, []);

  const handleCreateForm = async () => {
    try {
      const response = await fetch(`${apiUrl}/lead-stages`, { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to fetch lead stages');
      const stagesData = await response.json();
      const stages = stagesData.data || [];
      
      if (stages.length === 0) {
        setError('Please create at least one lead stage first');
        return;
      }

      const createResponse = await fetch(`${apiUrl}/forms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: 'New Form',
          stageId: stages[0].id,
        }),
      });

      if (!createResponse.ok) throw new Error('Failed to create form');
      
      const newForm = await createResponse.json();
      router.push(`/forms/${newForm.id}/edit`);
    } catch (err) {
      console.error('Error creating form:', err);
      setError(err instanceof Error ? err.message : 'Failed to create form');
    }
  };

  const handleEditForm = (id: string) => {
    router.push(`/forms/${id}/edit`);
  };

  const handleDeleteForm = async (id: string) => {
    if (!confirm('Are you sure you want to delete this form?')) return;
    
    try {
      const response = await fetch(`${apiUrl}/forms/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to delete form');
      await fetchForms();
    } catch (err) {
      console.error('Error deleting form:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete form');
    }
  };

  const handleDuplicateForm = async (id: string) => {
    try {
      const response = await fetch(`${apiUrl}/forms/${id}/duplicate`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to duplicate form');
      await fetchForms();
    } catch (err) {
      console.error('Error duplicating form:', err);
      setError(err instanceof Error ? err.message : 'Failed to duplicate form');
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      <FormsList
        forms={forms}
        loading={loading}
        error={error}
        onCreateForm={handleCreateForm}
        onEditForm={handleEditForm}
        onDeleteForm={handleDeleteForm}
        onDuplicateForm={handleDuplicateForm}
      />
    </div>
  );
}
