'use client';

import { ContactsAccounts } from '@/components/sections/contacts-accounts/ContactsAccounts';
import { ImportCSVModal } from '@/components/sections/contacts-accounts/ImportCSVModal';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import {
  createContact,
  updateContact,
  deleteContact,
  createAccount,
  updateAccount,
  deleteAccount,
  bulkDeleteContacts,
  bulkDeleteAccounts,
  bulkUpdateContactTags,
  bulkUpdateAccountTags,
  bulkUpdateContactOwner,
  bulkUpdateAccountOwner,
  importContactsCSV,
} from './actions';

interface ContactsAccountsClientProps {
  contacts: any[];
  accounts: any[];
  tags: any[];
  leadSources: any[];
  activities: any[];
  deals: any[];
  activeTab?: 'contacts' | 'accounts';
  viewMode?: 'table' | 'grid';
}

export function ContactsAccountsClient(props: ContactsAccountsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isCreateContactModalOpen, setIsCreateContactModalOpen] = useState(false);
  const [isCreateAccountModalOpen, setIsCreateAccountModalOpen] = useState(false);

  const handleCreateContact = async () => {
    setIsCreateContactModalOpen(true);
    // Modal will be added in next step
  };

  const handleEditContact = async (id: string, updates: any) => {
    setIsLoading(true);
    try {
      const result = await updateContact(id, updates);
      if (!result.success) {
        console.error('Failed to update contact:', result.error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteContact = async (id: string) => {
    if (!confirm('Are you sure you want to delete this contact?')) {
      return;
    }

    setIsLoading(true);
    try {
      const result = await deleteContact(id);
      if (!result.success) {
        console.error('Failed to delete contact:', result.error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAccount = async () => {
    setIsCreateAccountModalOpen(true);
    // Modal will be added in next step
  };

  const handleSearch = (query: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (query) {
      params.set('search', query);
    } else {
      params.delete('search');
    }
    router.push(`/contacts?${params.toString()}`);
  };

  const handleFilterChange = (filters: any) => {
    const params = new URLSearchParams(searchParams.toString());

    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        params.set(key, String(value));
      } else {
        params.delete(key);
      }
    });

    router.push(`/contacts?${params.toString()}`);
  };

  const handleViewModeChange = (mode: 'table' | 'grid') => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('view', mode);
    router.push(`/contacts?${params.toString()}`);
  };

  const handleEditAccount = async (id: string, updates: any) => {
    setIsLoading(true);
    try {
      const result = await updateAccount(id, updates);
      if (!result.success) {
        console.error('Failed to update account:', result.error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAccount = async (id: string) => {
    if (!confirm('Are you sure you want to delete this account?')) {
      return;
    }

    setIsLoading(true);
    try {
      const result = await deleteAccount(id);
      if (!result.success) {
        console.error('Failed to delete account:', result.error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkDelete = async (ids: string[], type: 'contacts' | 'accounts') => {
    if (!confirm(`Are you sure you want to delete ${ids.length} ${type}?`)) {
      return;
    }

    setIsLoading(true);
    try {
      const result =
        type === 'contacts'
          ? await bulkDeleteContacts(ids)
          : await bulkDeleteAccounts(ids);

      if (!result.success) {
        console.error(`Failed to bulk delete ${type}:`, result.error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkTag = async (
    ids: string[],
    tagId: string,
    type: 'contacts' | 'accounts',
  ) => {
    setIsLoading(true);
    try {
      const result =
        type === 'contacts'
          ? await bulkUpdateContactTags(ids, [tagId])
          : await bulkUpdateAccountTags(ids, [tagId]);

      if (!result.success) {
        console.error(`Failed to bulk update tags for ${type}:`, result.error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkAssignOwner = async (
    ids: string[],
    ownerId: string,
    type: 'contacts' | 'accounts',
  ) => {
    setIsLoading(true);
    try {
      const result =
        type === 'contacts'
          ? await bulkUpdateContactOwner(ids, ownerId)
          : await bulkUpdateAccountOwner(ids, ownerId);

      if (!result.success) {
        console.error(`Failed to bulk assign owner for ${type}:`, result.error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleTabChange = (tab: 'contacts' | 'accounts') => {
    router.push(`/contacts?tab=${tab}`);
  };

  const handleViewContact = (id: string) => {
    console.log('View contact detail:', id);
    // TODO: Open detail drawer or navigate to detail page
  };

  const handleViewAccount = (id: string) => {
    console.log('View account detail:', id);
    // TODO: Open detail drawer or navigate to detail page
  };

  const handleImportCSV = () => {
    setIsImportModalOpen(true);
  };

  return (
    <>
      <ContactsAccounts
        {...props}
        onTabChange={handleTabChange}
        onViewModeChange={handleViewModeChange}
        onViewContact={handleViewContact}
        onViewAccount={handleViewAccount}
        onEditContact={handleEditContact}
        onEditAccount={handleEditAccount}
        onDeleteContact={handleDeleteContact}
        onDeleteAccount={handleDeleteAccount}
        onCreateContact={handleCreateContact}
        onCreateAccount={handleCreateAccount}
        onBulkDelete={handleBulkDelete}
        onBulkTag={handleBulkTag}
        onBulkAssignOwner={handleBulkAssignOwner}
        onImportCSV={handleImportCSV}
        onSearch={handleSearch}
        onFilterChange={handleFilterChange}
        onUploadPhoto={(contactId: string, file: File) => {
          console.log('Upload photo:', contactId, file);
          // TODO: Implement photo upload
        }}
        onLinkContactToAccount={(contactId: string, accountId: string) => {
          console.log('Link contact to account:', contactId, accountId);
          // TODO: Implement linking
        }}
        onSetPrimaryContact={(contactId: string, accountId: string) => {
          console.log('Set primary contact:', contactId, accountId);
          // TODO: Implement setting primary contact
        }}
      />

      <ImportCSVModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={importContactsCSV}
      />
    </>
  );
}
