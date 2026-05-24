'use client';

import { ContactsAccounts } from '@/components/sections/contacts-accounts/ContactsAccounts';
import { ImportCSVModal } from '@/components/sections/contacts-accounts/ImportCSVModal';
import { CreateContactModal } from '@/components/sections/contacts-accounts/CreateContactModal';
import { EditContactModal } from '@/components/sections/contacts-accounts/EditContactModal';
import { ContactDetailsDrawer } from '@/components/sections/contacts-accounts/ContactDetailsDrawer';
import { CreateAccountModal } from '@/components/sections/contacts-accounts/CreateAccountModal';
import { EditAccountModal } from '@/components/sections/contacts-accounts/EditAccountModal';
import { AccountDetailsDrawer } from '@/components/sections/contacts-accounts/AccountDetailsDrawer';
import { TagManagementModal } from '@/components/sections/contacts-accounts/TagManagementModal';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  useCreateContact,
  useUpdateContact,
  useDeleteContact,
  useBulkDeleteContacts,
  useBulkUpdateContactTags,
  useBulkUpdateContactOwner,
} from '@/hooks/convex/useContacts';
import {
  useCreateAccount,
  useUpdateAccount,
  useDeleteAccount,
} from '@/hooks/convex/useAccounts';
import {
  useCreateTag,
  useUpdateTag,
  useDeleteTag,
} from '@/hooks/convex/useTags';
import type { Id } from '@/convex/_generated/dataModel';

interface ContactsAccountsClientProps {
  contacts: any[];
  accounts: any[];
  tags: any[];
  leadSources: any[];
  activities: any[];
  deals: any[];
  activeTab?: 'contacts' | 'accounts';
  viewMode?: 'table' | 'grid';
  initialContactId?: string | null;
  onDataChange?: () => void;
}

export function ContactsAccountsClient(props: ContactsAccountsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);

  // Convex hooks
  const { createContact } = useCreateContact();
  const { updateContact } = useUpdateContact();
  const { deleteContact } = useDeleteContact();
  const { bulkDeleteContacts } = useBulkDeleteContacts();
  const { bulkUpdateContactTags } = useBulkUpdateContactTags();
  const { bulkUpdateContactOwner } = useBulkUpdateContactOwner();
  const { createAccount } = useCreateAccount();
  const { updateAccount } = useUpdateAccount();
  const { deleteAccount } = useDeleteAccount();
  const { createTag } = useCreateTag();
  const { updateTag } = useUpdateTag();
  const { deleteTag } = useDeleteTag();

  // Local tab state for instant switching
  const [localActiveTab, setLocalActiveTab] = useState<'contacts' | 'accounts'>(props.activeTab || 'contacts');

  // Modal states
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isCreateContactModalOpen, setIsCreateContactModalOpen] = useState(false);
  const [isCreateAccountModalOpen, setIsCreateAccountModalOpen] = useState(false);

  // Edit modal states
  const [isEditContactModalOpen, setIsEditContactModalOpen] = useState(false);
  const [isEditAccountModalOpen, setIsEditAccountModalOpen] = useState(false);
  const [selectedContactForEdit, setSelectedContactForEdit] = useState<any>(null);
  const [selectedAccountForEdit, setSelectedAccountForEdit] = useState<any>(null);

  // Detail drawer states
  const [isContactDrawerOpen, setIsContactDrawerOpen] = useState(false);
  const [isAccountDrawerOpen, setIsAccountDrawerOpen] = useState(false);
  const [selectedContactForView, setSelectedContactForView] = useState<any>(null);
  const [selectedAccountForView, setSelectedAccountForView] = useState<any>(null);

  // Tag management modal state
  const [isTagManagementModalOpen, setIsTagManagementModalOpen] = useState(false);
  const [localTags, setLocalTags] = useState(props.tags);

  // Sync localTags when props.tags changes (after revalidation)
  useEffect(() => {
    setLocalTags(props.tags);
  }, [props.tags]);

  // Open contact drawer if initialContactId is provided
  useEffect(() => {
    if (props.initialContactId) {
      const contact = props.contacts.find((c) => c.id === props.initialContactId);
      if (contact) {
        setSelectedContactForView(contact);
        setIsContactDrawerOpen(true);
      }
    }
  }, [props.initialContactId, props.contacts]);

  const handleCreateContact = async () => {
    setIsCreateContactModalOpen(true);
  };

  const handleOpenEditContact = (contact: any) => {
    setSelectedContactForEdit(contact);
    setIsEditContactModalOpen(true);
  };

  const handleSaveContact = async (id: string, updates: any) => {
    try {
      await updateContact(id as Id<"contacts">, updates);
      props.onDataChange?.();
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const handleDeleteContact = async (id: string) => {
    if (!confirm('Are you sure you want to delete this contact?')) {
      return;
    }

    setIsLoading(true);
    try {
      await deleteContact(id as Id<"contacts">);
      props.onDataChange?.();
    } catch (error: any) {
      console.error('Failed to delete contact:', error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateAccount = async () => {
    setIsCreateAccountModalOpen(true);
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

  const handleOpenEditAccount = (account: any) => {
    setSelectedAccountForEdit(account);
    setIsEditAccountModalOpen(true);
  };

  const handleSaveAccount = async (id: string, updates: any) => {
    try {
      await updateAccount(id as Id<"accounts">, updates);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const handleDeleteAccount = async (id: string) => {
    if (!confirm('Are you sure you want to delete this account?')) {
      return;
    }

    setIsLoading(true);
    try {
      await deleteAccount(id as Id<"accounts">);
    } catch (error: any) {
      console.error('Failed to delete account:', error.message);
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
      if (type === 'contacts') {
        await bulkDeleteContacts(ids as Id<"contacts">[]);
      } else {
        // For accounts, delete one by one since bulk isn't implemented
        for (const id of ids) {
          await deleteAccount(id as Id<"accounts">);
        }
      }
    } catch (error: any) {
      console.error(`Failed to bulk delete ${type}:`, error.message);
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
      if (type === 'contacts') {
        await bulkUpdateContactTags(ids as Id<"contacts">[], [tagId as Id<"tags">]);
      } else {
        // For accounts, update one by one since bulk isn't implemented
        for (const id of ids) {
          await updateAccount(id as Id<"accounts">, { tagIds: [tagId as Id<"tags">] });
        }
      }
    } catch (error: any) {
      console.error(`Failed to bulk update tags for ${type}:`, error.message);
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
      if (type === 'contacts') {
        await bulkUpdateContactOwner(ids as Id<"contacts">[], ownerId as Id<"users">);
      } else {
        // For accounts, update one by one
        for (const id of ids) {
          await updateAccount(id as Id<"accounts">, { ownerId: ownerId as Id<"users"> } as any);
        }
      }
    } catch (error: any) {
      console.error(`Failed to bulk assign owner for ${type}:`, error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTabChange = (tab: 'contacts' | 'accounts') => {
    setLocalActiveTab(tab);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tab', tab);
    window.history.replaceState(null, '', `/contacts?${params.toString()}`);
  };

  const handleViewContact = (id: string) => {
    const contact = props.contacts.find((c) => c.id === id);
    if (contact) {
      setSelectedContactForView(contact);
      setIsContactDrawerOpen(true);
    }
  };

  const handleViewAccount = (id: string) => {
    const account = props.accounts.find((a) => a.id === id);
    if (account) {
      setSelectedAccountForView(account);
      setIsAccountDrawerOpen(true);
    }
  };

  const handleEditContactFromDrawer = (contact: any) => {
    setIsContactDrawerOpen(false);
    setSelectedContactForEdit(contact);
    setIsEditContactModalOpen(true);
  };

  const handleEditAccountFromDrawer = (account: any) => {
    setIsAccountDrawerOpen(false);
    setSelectedAccountForEdit(account);
    setIsEditAccountModalOpen(true);
  };

  const handleDeleteContactFromDrawer = async (id: string) => {
    if (!confirm('Are you sure you want to delete this contact?')) {
      return;
    }
    setIsContactDrawerOpen(false);
    await handleDeleteContact(id);
  };

  const handleDeleteAccountFromDrawer = async (id: string) => {
    if (!confirm('Are you sure you want to delete this account?')) {
      return;
    }
    setIsAccountDrawerOpen(false);
    await handleDeleteAccount(id);
  };

  const handleImportCSV = () => {
    setIsImportModalOpen(true);
  };

  // Tag management handlers
  const handleCreateTag = async (data: { name: string; color: string }) => {
    try {
      const result = await createTag(data);
      if (result) {
        const newTag = {
          id: result,
          name: data.name,
          color: data.color,
        };
        setLocalTags((prev) => [...prev, newTag]);
      }
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to create tag' };
    }
  };

  const handleUpdateTag = async (id: string, data: { name: string; color: string }) => {
    try {
      await updateTag(id as Id<"tags">, data);
      setLocalTags((prev) =>
        prev.map((tag) => (tag.id === id ? { ...tag, ...data } : tag))
      );
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to update tag' };
    }
  };

  const handleDeleteTag = async (id: string) => {
    try {
      await deleteTag(id as Id<"tags">);
      setLocalTags((prev) => prev.filter((tag) => tag.id !== id));
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message || 'Failed to delete tag' };
    }
  };

  // Get contacts for the selected account
  const getContactsForAccount = (accountId: string) => {
    return props.contacts.filter((c) => c.accountId === accountId);
  };

  // Get deals for a contact or account
  const getDealsForContact = (contactId: string) => {
    return props.deals.filter((d: any) => d.contactId === contactId);
  };

  const getDealsForAccount = (accountId: string) => {
    return props.deals.filter((d: any) => d.accountId === accountId);
  };

  return (
    <>
      <ContactsAccounts
        {...props}
        activeTab={localActiveTab}
        onTabChange={handleTabChange}
        onViewModeChange={handleViewModeChange}
        onViewContact={handleViewContact}
        onViewAccount={handleViewAccount}
        onEditContact={(id: string) => {
          const contact = props.contacts.find((c) => c.id === id);
          if (contact) handleOpenEditContact(contact);
        }}
        onEditAccount={(id: string) => {
          const account = props.accounts.find((a) => a.id === id);
          if (account) handleOpenEditAccount(account);
        }}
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
        }}
        onLinkContactToAccount={(contactId: string, accountId: string) => {
          console.log('Link contact to account:', contactId, accountId);
        }}
        onSetPrimaryContact={(contactId: string, accountId: string) => {
          console.log('Set primary contact:', contactId, accountId);
        }}
        onManageTags={() => setIsTagManagementModalOpen(true)}
      />

      {/* Import CSV Modal */}
      <ImportCSVModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={async (data) => {
          console.log('Import CSV:', data);
          return { success: false, error: 'CSV import not yet implemented in Convex' };
        }}
      />

      {/* Create Contact Modal */}
      <CreateContactModal
        isOpen={isCreateContactModalOpen}
        onClose={() => setIsCreateContactModalOpen(false)}
        onCreate={async (data) => {
          try {
            await createContact({
              name: data.name,
              email: data.email,
              phone: data.phone,
              title: data.jobTitle,
              status: data.status as any,
              accountId: data.accountId as Id<"accounts"> | undefined,
              leadSourceId: data.leadSourceId as Id<"leadSources"> | undefined,
              linkedinUrl: data.linkedinUrl,
              twitterUrl: data.twitterUrl,
              tagIds: data.tagIds as Id<"tags">[] | undefined,
            });
            props.onDataChange?.();
            return { success: true };
          } catch (error: any) {
            return { success: false, error: error.message };
          }
        }}
        accounts={props.accounts}
        tags={props.tags}
        leadSources={props.leadSources}
      />

      {/* Edit Contact Modal */}
      <EditContactModal
        isOpen={isEditContactModalOpen}
        contact={selectedContactForEdit}
        onClose={() => {
          setIsEditContactModalOpen(false);
          setSelectedContactForEdit(null);
        }}
        onSave={handleSaveContact}
        accounts={props.accounts}
        tags={props.tags}
        leadSources={props.leadSources}
      />

      {/* Contact Details Drawer */}
      <ContactDetailsDrawer
        isOpen={isContactDrawerOpen}
        contact={selectedContactForView}
        activities={props.activities.filter((a: any) => a.contactId === selectedContactForView?.id)}
        deals={getDealsForContact(selectedContactForView?.id || '')}
        onClose={() => {
          setIsContactDrawerOpen(false);
          setSelectedContactForView(null);
        }}
        onEdit={handleEditContactFromDrawer}
        onDelete={handleDeleteContactFromDrawer}
        onStatusChange={async (id, status) => {
          try {
            await updateContact(id as Id<"contacts">, { status: status as any });
            if (selectedContactForView) {
              setSelectedContactForView({ ...selectedContactForView, status });
            }
            return { success: true };
          } catch (error: any) {
            return { success: false, error: error.message };
          }
        }}
      />

      {/* Create Account Modal */}
      <CreateAccountModal
        isOpen={isCreateAccountModalOpen}
        onClose={() => setIsCreateAccountModalOpen(false)}
        onCreate={async (data) => {
          try {
            await createAccount({
              name: data.name,
              website: data.website,
              industry: data.industry,
              phone: data.phone,
              addressStreet: data.addressStreet,
              addressCity: data.addressCity,
              addressState: data.addressState,
              addressZip: data.addressZip,
              addressCountry: data.addressCountry,
              employeeCount: data.employeeCount,
              annualRevenue: data.annualRevenue,
              tagIds: data.tagIds as Id<"tags">[] | undefined,
            });
            props.onDataChange?.();
            return { success: true };
          } catch (error: any) {
            return { success: false, error: error.message };
          }
        }}
        tags={props.tags}
      />

      {/* Edit Account Modal */}
      <EditAccountModal
        isOpen={isEditAccountModalOpen}
        account={selectedAccountForEdit}
        onClose={() => {
          setIsEditAccountModalOpen(false);
          setSelectedAccountForEdit(null);
        }}
        onSave={handleSaveAccount}
        tags={props.tags}
      />

      {/* Account Details Drawer */}
      <AccountDetailsDrawer
        isOpen={isAccountDrawerOpen}
        account={selectedAccountForView}
        contacts={getContactsForAccount(selectedAccountForView?.id || '')}
        deals={getDealsForAccount(selectedAccountForView?.id || '')}
        onClose={() => {
          setIsAccountDrawerOpen(false);
          setSelectedAccountForView(null);
        }}
        onEdit={handleEditAccountFromDrawer}
        onDelete={handleDeleteAccountFromDrawer}
        onViewContact={handleViewContact}
      />

      {/* Tag Management Modal */}
      <TagManagementModal
        isOpen={isTagManagementModalOpen}
        tags={localTags}
        onClose={() => setIsTagManagementModalOpen(false)}
        onCreate={handleCreateTag}
        onUpdate={handleUpdateTag}
        onDelete={handleDeleteTag}
      />
    </>
  );
}
