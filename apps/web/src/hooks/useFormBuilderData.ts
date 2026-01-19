import { useState, useEffect } from 'react';
import type { Form, FormField } from '@/components/sections/forms/types';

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

export function useFormBuilderData(formId: string) {
  const [form, setForm] = useState<Form | null>(null);
  const [fields, setFields] = useState<FormField[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const apiUrl = getApiBaseUrl();

  const fetchForm = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${apiUrl}/forms/${formId}`, { credentials: 'include' });

      if (!response.ok) {
        throw new Error('Failed to fetch form');
      }

      const data = await response.json();
      setForm(data);
      setFields(data.fields || []);
    } catch (err) {
      console.error('Error fetching form:', err);
      setError(err instanceof Error ? err.message : 'Failed to load form');
    } finally {
      setLoading(false);
    }
  };

  const saveForm = async (formData: Partial<Form>) => {
    try {
      const response = await fetch(`${apiUrl}/forms/${formId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error('Failed to save form');
      }

      const data = await response.json();
      setForm(data);
    } catch (err) {
      console.error('Error saving form:', err);
      throw err;
    }
  };

  const addField = async (field: Omit<FormField, 'id' | 'formId' | 'createdAt' | 'updatedAt'>) => {
    try {
      const response = await fetch(`${apiUrl}/forms/${formId}/fields`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(field),
      });

      if (!response.ok) {
        throw new Error('Failed to add field');
      }

      const newField = await response.json();
      setFields([...fields, newField]);
    } catch (err) {
      console.error('Error adding field:', err);
      throw err;
    }
  };

  const updateField = async (fieldId: string, updates: Partial<FormField>) => {
    try {
      const response = await fetch(`${apiUrl}/forms/${formId}/fields/${fieldId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        throw new Error('Failed to update field');
      }

      const updatedField = await response.json();
      setFields(fields.map(f => f.id === fieldId ? { ...f, ...updatedField } : f));
    } catch (err) {
      console.error('Error updating field:', err);
      throw err;
    }
  };

  const deleteField = async (fieldId: string) => {
    try {
      const response = await fetch(`${apiUrl}/forms/${formId}/fields/${fieldId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to delete field');
      }

      setFields(fields.filter(f => f.id !== fieldId));
    } catch (err) {
      console.error('Error deleting field:', err);
      throw err;
    }
  };

  const reorderFields = async (reorderData: { id: string; order: number }[]) => {
    try {
      const response = await fetch(`${apiUrl}/forms/${formId}/fields/reorder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ fields: reorderData }),
      });

      if (!response.ok) {
        throw new Error('Failed to reorder fields');
      }

      const updatedFields = await response.json();
      setFields(updatedFields);
    } catch (err) {
      console.error('Error reordering fields:', err);
      throw err;
    }
  };

  return {
    form,
    fields,
    loading,
    error,
    fetchForm,
    saveForm,
    addField,
    updateField,
    deleteField,
    reorderFields,
  };
}
