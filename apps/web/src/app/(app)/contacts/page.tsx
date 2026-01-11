'use client';

import { useSearchParams } from 'next/navigation';
import { ContactsAccountsClient } from './ContactsAccountsClient';
import { useContactsPage } from '@/hooks/useContactsPage';
import { ContactsSkeleton } from '@/components/sections/contacts-accounts/ContactsSkeleton';

export default function ContactsPage() {
  const searchParams = useSearchParams();

  const tab = searchParams.get('tab') as 'contacts' | 'accounts' | null;
  const search = searchParams.get('search') || undefined;
  const status = searchParams.get('status') || undefined;
  const view = searchParams.get('view') as 'table' | 'grid' | null;
  const tagId = searchParams.get('tagId') || undefined;
  const source = searchParams.get('source') || undefined;
  const initialContactId = searchParams.get('contact') || null;

  const { contacts, accounts, tags, leadSources, isLoading, error, mutateContacts, mutateAccounts } = useContactsPage({
    search,
    status,
    tagId,
    source,
  });

  if (isLoading) {
    return <ContactsSkeleton />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="max-w-md mx-auto px-6 py-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 dark:bg-red-950/30 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-red-600 dark:text-red-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">
            Failed to Load Contacts
          </h2>
          <p className="text-zinc-600 dark:text-zinc-400 mb-6">
            {error instanceof Error ? error.message : 'An error occurred'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <ContactsAccountsClient
      contacts={contacts}
      accounts={accounts}
      tags={tags}
      leadSources={leadSources}
      activities={[]}
      deals={[]}
      activeTab={tab || 'contacts'}
      viewMode={view || 'table'}
      initialContactId={initialContactId}
      onDataChange={() => {
        mutateContacts();
        mutateAccounts();
      }}
    />
  );
}
