'use server';

import { revalidatePath } from 'next/cache';
import { api } from '@/lib/api-client';

export interface ImportResult {
  total: number;
  success: number;
  failed: number;
  errors: Array<{ row: number; error: string; data: any }>;
}

export async function createContact(data: any) {
  try {
    await api.post('/contacts', data);
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Create contact error:', error);
    return { success: false, error: error.message || 'Failed to create contact' };
  }
}

export async function updateContact(id: string, data: any) {
  try {
    await api.patch(`/contacts/${id}`, data);
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Update contact error:', error);
    return { success: false, error: error.message || 'Failed to update contact' };
  }
}

export async function deleteContact(id: string) {
  try {
    await api.delete(`/contacts/${id}`);
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Delete contact error:', error);
    return { success: false, error: error.message || 'Failed to delete contact' };
  }
}

export async function createAccount(data: any) {
  try {
    await api.post('/accounts', data);
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Create account error:', error);
    return { success: false, error: error.message || 'Failed to create account' };
  }
}

export async function updateAccount(id: string, data: any) {
  try {
    await api.patch(`/accounts/${id}`, data);
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Update account error:', error);
    return { success: false, error: error.message || 'Failed to update account' };
  }
}

export async function deleteAccount(id: string) {
  try {
    await api.delete(`/accounts/${id}`);
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Delete account error:', error);
    return { success: false, error: error.message || 'Failed to delete account' };
  }
}

export async function bulkDeleteContacts(ids: string[]) {
  try {
    await api.post('/contacts/bulk/delete', { ids });
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Bulk delete contacts error:', error);
    return { success: false, error: error.message || 'Failed to delete contacts' };
  }
}

export async function bulkDeleteAccounts(ids: string[]) {
  try {
    await api.post('/accounts/bulk/delete', { ids });
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Bulk delete accounts error:', error);
    return { success: false, error: error.message || 'Failed to delete accounts' };
  }
}

export async function bulkUpdateContactTags(ids: string[], tagIds: string[]) {
  try {
    await api.post('/contacts/bulk/tags', { ids, tagIds });
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Bulk update contact tags error:', error);
    return { success: false, error: error.message || 'Failed to update tags' };
  }
}

export async function bulkUpdateAccountTags(ids: string[], tagIds: string[]) {
  try {
    await api.post('/accounts/bulk/tags', { ids, tagIds });
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Bulk update account tags error:', error);
    return { success: false, error: error.message || 'Failed to update tags' };
  }
}

export async function bulkUpdateContactOwner(ids: string[], ownerId: string) {
  try {
    await api.post('/contacts/bulk/owner', { ids, ownerId });
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Bulk update contact owner error:', error);
    return { success: false, error: error.message || 'Failed to update owner' };
  }
}

export async function bulkUpdateAccountOwner(ids: string[], ownerId: string) {
  try {
    await api.post('/accounts/bulk/owner', { ids, ownerId });
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Bulk update account owner error:', error);
    return { success: false, error: error.message || 'Failed to update owner' };
  }
}

export async function importContactsCSV(
  formData: FormData,
): Promise<{ success: boolean; data?: ImportResult; error?: string }> {
  try {
    const response = await api.upload<ImportResult>('/contacts/import', formData);
    revalidatePath('/contacts');
    return { success: true, data: response };
  } catch (error: any) {
    console.error('Import contacts CSV error:', error);
    return { success: false, error: error.message || 'Failed to import contacts' };
  }
}

// Tag management actions
export async function createTag(data: { name: string; color: string }) {
  console.log('createTag called with:', data);
  try {
    const result = await api.post('/tags', data);
    console.log('createTag result:', result);
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Create tag error:', error);
    return { success: false, error: error.message || 'Failed to create tag' };
  }
}

export async function updateTag(id: string, data: { name: string; color: string }) {
  try {
    await api.patch(`/tags/${id}`, data);
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Update tag error:', error);
    return { success: false, error: error.message || 'Failed to update tag' };
  }
}

export async function deleteTag(id: string) {
  try {
    await api.delete(`/tags/${id}`);
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Delete tag error:', error);
    return { success: false, error: error.message || 'Failed to delete tag' };
  }
}

// Quick status update action
export async function updateContactStatus(id: string, status: string) {
  try {
    await api.patch(`/contacts/${id}`, { status });
    revalidatePath('/contacts');
    return { success: true };
  } catch (error: any) {
    console.error('Update contact status error:', error);
    return { success: false, error: error.message || 'Failed to update status' };
  }
}
