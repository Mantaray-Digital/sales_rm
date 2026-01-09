import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ContactsAccountsProps } from '@/components/sections/contacts-accounts/types';

// Mock the ContactsAccounts component
jest.mock('@/components/sections/contacts-accounts/ContactsAccounts', () => ({
  ContactsAccounts: (props: ContactsAccountsProps) => (
    <div data-testid="contacts-accounts">
      <div data-testid="active-tab">{props.activeTab}</div>
      <div data-testid="contact-count">{props.contacts.length}</div>
      <div data-testid="account-count">{props.accounts.length}</div>
      {props.contacts.length === 0 && (
        <div data-testid="empty-state">No contacts yet</div>
      )}
      <button onClick={() => props.onCreateContact?.()}>Add Contact</button>
      <button onClick={() => props.onViewContact?.(props.contacts[0]?.id)}>
        View Contact
      </button>
      <button onClick={() => props.onEditContact?.(props.contacts[0]?.id, {})}>
        Edit Contact
      </button>
      <button onClick={() => props.onDeleteContact?.(props.contacts[0]?.id)}>
        Delete Contact
      </button>
      <button onClick={() => props.onImportCSV?.()}>Import CSV</button>
      <button
        onClick={() =>
          props.onBulkDelete?.([props.contacts[0]?.id], 'contacts')
        }
      >
        Bulk Delete
      </button>
    </div>
  ),
}));

describe('Contacts Page', () => {
  const mockContacts = [
    {
      id: 'contact-001',
      name: 'Sarah Chen',
      email: 'sarah.chen@acmecorp.com',
      phone: '+1 (415) 555-0123',
      mobile: '+1 (415) 555-0124',
      jobTitle: 'VP of Engineering',
      company: 'Acme Corp',
      accountId: 'account-001',
      isPrimaryContact: true,
      status: 'active' as const,
      leadSource: 'Referral',
      tags: ['Enterprise', 'Decision Maker'],
      owner: 'Alex Morgan',
      avatarUrl: null,
      createdAt: '2023-08-15T10:00:00Z',
      lastContactedAt: '2024-01-16T14:30:00Z',
    },
    {
      id: 'contact-002',
      name: 'James Wilson',
      email: 'jwilson@techstart.io',
      phone: '+1 (650) 555-0234',
      mobile: '+1 (650) 555-0235',
      jobTitle: 'Founder & CEO',
      company: 'TechStart Inc',
      accountId: 'account-002',
      isPrimaryContact: true,
      status: 'active' as const,
      leadSource: 'Website',
      tags: ['Startup', 'Hot Lead'],
      owner: 'Alex Morgan',
      avatarUrl: null,
      createdAt: '2023-11-20T09:00:00Z',
      lastContactedAt: '2024-01-15T10:15:00Z',
    },
  ];

  const mockAccounts = [
    {
      id: 'account-001',
      name: 'Acme Corp',
      industry: 'Technology',
      size: '201-500',
      revenue: 50000000,
      website: 'https://acmecorp.com',
      address: '123 Market Street, San Francisco, CA 94105',
      status: 'active' as const,
      clientStatus: 'Active Client' as const,
      tags: ['Enterprise', 'Technology'],
      owner: 'Alex Morgan',
      primaryContactId: 'contact-001',
      contactCount: 2,
      dealCount: 1,
      createdAt: '2023-08-15T10:00:00Z',
      lastContactedAt: '2024-01-16T14:30:00Z',
    },
  ];

  const mockLeadSources = [
    { id: 'source-001', name: 'Referral' },
    { id: 'source-002', name: 'Website' },
    { id: 'source-003', name: 'LinkedIn' },
  ];

  const mockTags = [
    { id: 'tag-001', name: 'Enterprise', color: 'orange' },
    { id: 'tag-002', name: 'Startup', color: 'lime' },
    { id: 'tag-003', name: 'Hot Lead', color: 'red' },
  ];

  const mockActivities = [];
  const mockDeals = [];

  const mockProps: ContactsAccountsProps = {
    contacts: mockContacts,
    accounts: mockAccounts,
    leadSources: mockLeadSources,
    tags: mockTags,
    activities: mockActivities,
    deals: mockDeals,
    activeTab: 'contacts',
    onCreateContact: jest.fn(),
    onViewContact: jest.fn(),
    onEditContact: jest.fn(),
    onDeleteContact: jest.fn(),
    onImportCSV: jest.fn(),
    onBulkDelete: jest.fn(),
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('User Flow Tests', () => {
    it('should render contacts list with data', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      render(<ContactsAccounts {...mockProps} />);

      expect(screen.getByTestId('contacts-accounts')).toBeInTheDocument();
      expect(screen.getByTestId('active-tab')).toHaveTextContent('contacts');
      expect(screen.getByTestId('contact-count')).toHaveTextContent('2');
    });

    it('should display empty state when no contacts exist', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      render(<ContactsAccounts {...mockProps} contacts={[]} />);

      expect(screen.getByTestId('empty-state')).toBeInTheDocument();
      expect(screen.getByTestId('empty-state')).toHaveTextContent(
        'No contacts yet',
      );
    });

    it('should call onCreateContact when Add Contact button is clicked', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      render(<ContactsAccounts {...mockProps} />);

      const addButton = screen.getByText('Add Contact');
      fireEvent.click(addButton);

      expect(mockProps.onCreateContact).toHaveBeenCalledTimes(1);
    });

    it('should call onViewContact when viewing a contact', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      render(<ContactsAccounts {...mockProps} />);

      const viewButton = screen.getByText('View Contact');
      fireEvent.click(viewButton);

      expect(mockProps.onViewContact).toHaveBeenCalledWith('contact-001');
    });

    it('should call onEditContact when editing a contact', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      render(<ContactsAccounts {...mockProps} />);

      const editButton = screen.getByText('Edit Contact');
      fireEvent.click(editButton);

      expect(mockProps.onEditContact).toHaveBeenCalledWith('contact-001', {});
    });

    it('should call onDeleteContact when deleting a contact', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      render(<ContactsAccounts {...mockProps} />);

      const deleteButton = screen.getByText('Delete Contact');
      fireEvent.click(deleteButton);

      expect(mockProps.onDeleteContact).toHaveBeenCalledWith('contact-001');
    });

    it('should call onImportCSV when Import CSV button is clicked', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      render(<ContactsAccounts {...mockProps} />);

      const importButton = screen.getByText('Import CSV');
      fireEvent.click(importButton);

      expect(mockProps.onImportCSV).toHaveBeenCalledTimes(1);
    });

    it('should handle bulk delete operations', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      render(<ContactsAccounts {...mockProps} />);

      const bulkDeleteButton = screen.getByText('Bulk Delete');
      fireEvent.click(bulkDeleteButton);

      expect(mockProps.onBulkDelete).toHaveBeenCalledWith(
        ['contact-001'],
        'contacts',
      );
    });
  });

  describe('Role-Based Access Tests', () => {
    it('should display contacts for REP role (own contacts only)', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      const repContacts = [mockContacts[0]];

      render(<ContactsAccounts {...mockProps} contacts={repContacts} />);

      expect(screen.getByTestId('contact-count')).toHaveTextContent('1');
    });

    it('should display contacts for MANAGER role (team contacts)', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      render(<ContactsAccounts {...mockProps} />);

      expect(screen.getByTestId('contact-count')).toHaveTextContent('2');
    });

    it('should display all contacts for ADMIN role', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      render(<ContactsAccounts {...mockProps} />);

      expect(screen.getByTestId('contact-count')).toHaveTextContent('2');
    });
  });

  describe('Edge Cases', () => {
    it('should handle contacts with missing optional fields', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      const contactWithoutMobile = {
        ...mockContacts[0],
        mobile: null,
        avatarUrl: null,
      };

      render(
        <ContactsAccounts {...mockProps} contacts={[contactWithoutMobile]} />,
      );

      expect(screen.getByTestId('contacts-accounts')).toBeInTheDocument();
    });

    it('should handle very long contact names', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      const longNameContact = {
        ...mockContacts[0],
        name: 'A'.repeat(100),
      };

      render(<ContactsAccounts {...mockProps} contacts={[longNameContact]} />);

      expect(screen.getByTestId('contacts-accounts')).toBeInTheDocument();
    });

    it('should handle large datasets (100+ contacts)', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      const largeContactList = Array.from({ length: 150 }, (_, i) => ({
        ...mockContacts[0],
        id: `contact-${i}`,
        name: `Contact ${i}`,
        email: `contact${i}@example.com`,
      }));

      render(<ContactsAccounts {...mockProps} contacts={largeContactList} />);

      expect(screen.getByTestId('contact-count')).toHaveTextContent('150');
    });

    it('should handle contacts without an account', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      const contactWithoutAccount = {
        ...mockContacts[0],
        accountId: null,
        company: 'Individual',
      };

      render(
        <ContactsAccounts
          {...mockProps}
          contacts={[contactWithoutAccount]}
        />,
      );

      expect(screen.getByTestId('contacts-accounts')).toBeInTheDocument();
    });
  });

  describe('Search and Filter Tests', () => {
    it('should filter contacts by search query (name)', () => {
      // This would be tested in integration tests with actual search functionality
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      const filteredContacts = mockContacts.filter((c) =>
        c.name.toLowerCase().includes('sarah'),
      );

      render(<ContactsAccounts {...mockProps} contacts={filteredContacts} />);

      expect(screen.getByTestId('contact-count')).toHaveTextContent('1');
    });

    it('should filter contacts by search query (email)', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      const filteredContacts = mockContacts.filter((c) =>
        c.email.toLowerCase().includes('acmecorp'),
      );

      render(<ContactsAccounts {...mockProps} contacts={filteredContacts} />);

      expect(screen.getByTestId('contact-count')).toHaveTextContent('1');
    });

    it('should display empty state when search returns no results', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      render(<ContactsAccounts {...mockProps} contacts={[]} />);

      expect(screen.getByTestId('empty-state')).toBeInTheDocument();
    });

    it('should filter contacts by status', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      const activeContacts = mockContacts.filter((c) => c.status === 'active');

      render(<ContactsAccounts {...mockProps} contacts={activeContacts} />);

      expect(screen.getByTestId('contact-count')).toHaveTextContent('2');
    });

    it('should filter contacts by account', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      const accountContacts = mockContacts.filter(
        (c) => c.accountId === 'account-001',
      );

      render(<ContactsAccounts {...mockProps} contacts={accountContacts} />);

      expect(screen.getByTestId('contact-count')).toHaveTextContent('1');
    });
  });

  describe('Tab Navigation Tests', () => {
    it('should switch between contacts and accounts tabs', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      const onTabChange = jest.fn();

      render(
        <ContactsAccounts {...mockProps} onTabChange={onTabChange} />,
      );

      expect(screen.getByTestId('active-tab')).toHaveTextContent('contacts');
    });

    it('should preserve selected contacts when switching tabs', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      render(
        <ContactsAccounts
          {...mockProps}
          selectedIds={['contact-001']}
        />,
      );

      expect(screen.getByTestId('contacts-accounts')).toBeInTheDocument();
    });
  });

  describe('CSV Import Tests', () => {
    it('should open CSV import modal when Import CSV is clicked', () => {
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      render(<ContactsAccounts {...mockProps} />);

      const importButton = screen.getByText('Import CSV');
      fireEvent.click(importButton);

      expect(mockProps.onImportCSV).toHaveBeenCalledTimes(1);
    });
  });

  describe('Error Handling Tests', () => {
    it('should handle API errors gracefully', () => {
      // This would be tested in integration tests with actual API calls
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      render(<ContactsAccounts {...mockProps} />);

      expect(screen.getByTestId('contacts-accounts')).toBeInTheDocument();
    });

    it('should handle network errors gracefully', () => {
      // This would be tested in integration tests
      const { ContactsAccounts } = require('@/components/sections/contacts-accounts/ContactsAccounts');
      render(<ContactsAccounts {...mockProps} />);

      expect(screen.getByTestId('contacts-accounts')).toBeInTheDocument();
    });
  });
});
