import { ContactsAccountsClient } from './ContactsAccountsClient';
import { api } from '@/lib/api-client';

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; search?: string; status?: string; view?: string }>;
}) {
  try {
    // Await searchParams in Next.js 15
    const params = await searchParams;

    // Fetch all required data in parallel
    const [contactsResponse, accountsResponse, tagsResponse, leadSourcesResponse] =
      await Promise.all([
        api.get<{ data: any[] }>('/contacts', {
          search: params.search,
          status: params.status,
        }),
        api.get<{ data: any[] }>('/accounts'),
        api.get<{ data: any[] }>('/tags').catch(() => ({ data: [] })), // Graceful fallback
        api.get<{ data: any[] }>('/lead-sources').catch(() => ({ data: [] })), // Graceful fallback
      ]);

    // Transform backend data to match component props
    const contacts = (contactsResponse.data || []).map((contact: any) => ({
      ...contact,
      owner: contact.owner?.name || 'Unassigned',
    }));
    const accounts = (accountsResponse.data || []).map((account: any) => ({
      ...account,
      owner: account.owner?.name || 'Unassigned',
    }));
    const tags = tagsResponse.data || [];
    const leadSources = leadSourcesResponse.data || [];

    // Check for empty state
    const isEmpty = contacts.length === 0 && accounts.length === 0;

    if (isEmpty && !params.search) {
      return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
          <div className="max-w-2xl mx-auto px-6 py-12 text-center">
            <div className="mb-8">
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-orange-100 dark:bg-orange-950/30 flex items-center justify-center">
                <svg
                  className="w-10 h-10 text-orange-600 dark:text-orange-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
              </div>
              <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 mb-3">
                No Contacts Yet
              </h2>
              <p className="text-lg text-zinc-600 dark:text-zinc-400 mb-8">
                Get started by adding your first contact or account to begin
                managing your relationships.
              </p>
            </div>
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
        activities={[]} // Will be loaded when viewing detail
        deals={[]} // Will be loaded when viewing detail
        activeTab={(params.tab as 'contacts' | 'accounts') || 'contacts'}
        viewMode={(params.view as 'table' | 'grid') || 'table'}
      />
    );
  } catch (error) {
    console.error('Failed to load contacts page:', error);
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
}
