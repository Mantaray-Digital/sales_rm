import { ContactsAccountsClient } from './ContactsAccountsClient';
import { api } from '@/lib/api-client';

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; search?: string; status?: string; view?: string; tagId?: string; source?: string; contact?: string }>;
}) {
  try {
    // Await searchParams in Next.js 15
    const params = await searchParams;
    const initialContactId = params.contact || null;

    // Fetch all required data in parallel
    const [contactsResponse, accountsResponse, tagsResponse, leadSourcesResponse] =
      await Promise.all([
        api.get<{ data: any[] }>('/contacts', {
          search: params.search,
          status: params.status,
          tagId: params.tagId,
          leadSourceId: params.source,
        }),
        api.get<{ data: any[] }>('/accounts', {
          tagId: params.tagId,
        }),
        api.get<any[]>('/tags').catch(() => []), // Tags returns plain array
        api.get<any[]>('/lead-sources').catch(() => []), // Lead sources returns plain array
      ]);

    // Transform backend data to match component props
    const contacts = (contactsResponse.data || []).map((contact: any) => ({
      ...contact,
      // Flatten tags from junction table format { contactId, tagId, tag } to just { id, name, color }
      tags: (contact.tags || []).map((t: any) => t.tag),
      owner: contact.owner?.name || 'Unassigned',
    }));
    const accounts = (accountsResponse.data || []).map((account: any) => ({
      ...account,
      // Flatten tags from junction table format { accountId, tagId, tag } to just { id, name, color }
      tags: (account.tags || []).map((t: any) => t.tag),
      owner: account.owner?.name || 'Unassigned',
    }));
    // Tags and lead sources return plain arrays (no { data: [...] } wrapper)
    const tags = Array.isArray(tagsResponse) ? tagsResponse : [];
    const leadSources = Array.isArray(leadSourcesResponse) ? leadSourcesResponse : [];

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
        initialContactId={initialContactId}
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
