'use client';

import { ContactsAccounts } from '@/components/sections/contacts-accounts/ContactsAccounts';
import { ImportCSVModal } from '@/components/sections/contacts-accounts/ImportCSVModal';
import { CreateContactModal } from '@/components/sections/contacts-accounts/CreateContactModal';
import { EditContactModal } from '@/components/sections/contacts-accounts/EditContactModal';
import { ContactDetailsDrawer } from '@/components/sections/contacts-accounts/ContactDetailsDrawer';
import { CreateAccountModal } from '@/components/sections/contacts-accounts/CreateAccountModal';
import { EditAccountModal } from '@/components/sections/contacts-accounts/EditAccountModal';
import { AccountDetailsDrawer } from '@/components/sections/contacts-accounts/AccountDetailsDrawer';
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

  const handleCreateContact = async () => {
    setIsCreateContactModalOpen(true);
  };

  const handleOpenEditContact = (contact: any) => {
    setSelectedContactForEdit(contact);
    setIsEditContactModalOpen(true);
  };

  const handleSaveContact = async (id: string, updates: any) => {
    const result = await updateContact(id, updates);
    return result;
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
    const result = await updateAccount(id, updates);
    return result;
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

  // Get contacts for the selected account (for Account Details Drawer)
  const getContactsForAccount = (accountId: string) => {
    return props.contacts.filter((c) => c.accountId === accountId);
  };

  // Get deals for a contact or account (mock for now - would come from API)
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

      {/* Import CSV Modal */}
      <ImportCSVModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onImport={importContactsCSV}
      />

      {/* Create Contact Modal */}
      <CreateContactModal
        isOpen={isCreateContactModalOpen}
        onClose={() => setIsCreateContactModalOpen(false)}
        onCreate={createContact}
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
      />

      {/* Create Account Modal */}
      <CreateAccountModal
        isOpen={isCreateAccountModalOpen}
        onClose={() => setIsCreateAccountModalOpen(false)}
        onCreate={createAccount}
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
    </>
  );
}
