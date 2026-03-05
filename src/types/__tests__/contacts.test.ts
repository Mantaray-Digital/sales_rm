import { describe, it, expect } from 'vitest';
import type {
  Contact,
  ContactStatus,
  Account,
  Tag,
  DealSummary,
  PaginationMeta,
  ContactFilters,
  CreateContactData,
  OperationResult,
} from '../contacts';

describe('Contact Types', () => {
  describe('ContactStatus', () => {
    it('should accept valid status values', () => {
      const validStatuses: ContactStatus[] = ['LEAD', 'PROSPECT', 'CLIENT', 'INACTIVE'];
      expect(validStatuses).toHaveLength(4);
    });
  });

  describe('Contact', () => {
    it('should have required fields', () => {
      const contact: Contact = {
        _id: 'test-id' as any,
        id: 'test-id',
        organizationId: 'org-id' as any,
        ownerId: 'owner-id' as any,
        name: 'John Doe',
        status: 'LEAD',
        isPrimary: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      expect(contact.name).toBe('John Doe');
      expect(contact.status).toBe('LEAD');
      expect(contact.isPrimary).toBe(false);
    });

    it('should allow optional fields', () => {
      const contact: Contact = {
        _id: 'test-id' as any,
        id: 'test-id',
        organizationId: 'org-id' as any,
        ownerId: 'owner-id' as any,
        name: 'Jane Doe',
        email: 'jane@example.com',
        phone: '+1234567890',
        title: 'Manager',
        status: 'CLIENT',
        isPrimary: true,
        linkedinUrl: 'https://linkedin.com/in/janedoe',
        notes: 'Important client',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        owner: { _id: 'owner-id' as any, name: 'Sales Rep' },
        account: { _id: 'account-id' as any, name: 'Acme Inc' },
        tags: [{ _id: 'tag-id' as any, name: 'VIP', color: '#ff0000' }],
      };

      expect(contact.email).toBe('jane@example.com');
      expect(contact.owner?.name).toBe('Sales Rep');
      expect(contact.tags).toHaveLength(1);
    });
  });

  describe('Account', () => {
    it('should have required fields', () => {
      const account: Account = {
        _id: 'account-id' as any,
        id: 'account-id',
        organizationId: 'org-id' as any,
        ownerId: 'owner-id' as any,
        name: 'Acme Corporation',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      expect(account.name).toBe('Acme Corporation');
    });

    it('should allow business fields', () => {
      const account: Account = {
        _id: 'account-id' as any,
        id: 'account-id',
        organizationId: 'org-id' as any,
        ownerId: 'owner-id' as any,
        name: 'Enterprise Corp',
        industry: 'Technology',
        website: 'https://enterprise.com',
        employeeCount: 500,
        annualRevenue: 10000000,
        healthScore: 85,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      expect(account.industry).toBe('Technology');
      expect(account.healthScore).toBe(85);
    });
  });

  describe('Tag', () => {
    it('should have required fields', () => {
      const tag: Tag = {
        _id: 'tag-id' as any,
        id: 'tag-id',
        organizationId: 'org-id' as any,
        name: 'Priority',
        color: '#ff6600',
        createdAt: Date.now(),
      };

      expect(tag.name).toBe('Priority');
      expect(tag.color).toBe('#ff6600');
    });
  });

  describe('DealSummary', () => {
    it('should represent deal data correctly', () => {
      const deal: DealSummary = {
        _id: 'deal-id' as any,
        id: 'deal-id',
        name: 'Enterprise Deal',
        value: 50000,
        status: 'OPEN',
        stage: { _id: 'stage-id' as any, name: 'Negotiation' },
      };

      expect(deal.value).toBe(50000);
      expect(deal.status).toBe('OPEN');
      expect(deal.stage?.name).toBe('Negotiation');
    });
  });

  describe('PaginationMeta', () => {
    it('should calculate pagination correctly', () => {
      const meta: PaginationMeta = {
        total: 100,
        page: 2,
        limit: 20,
        totalPages: 5,
      };

      expect(meta.total).toBe(100);
      expect(meta.totalPages).toBe(5);
      expect(meta.page).toBe(2);
    });
  });

  describe('ContactFilters', () => {
    it('should allow partial filters', () => {
      const filters: ContactFilters = {
        search: 'john',
        status: 'LEAD',
      };

      expect(filters.search).toBe('john');
      expect(filters.status).toBe('LEAD');
      expect(filters.accountId).toBeUndefined();
    });

    it('should allow empty filters', () => {
      const filters: ContactFilters = {};
      expect(Object.keys(filters)).toHaveLength(0);
    });
  });

  describe('CreateContactData', () => {
    it('should require only name', () => {
      const data: CreateContactData = {
        name: 'New Contact',
      };

      expect(data.name).toBe('New Contact');
    });

    it('should allow all optional fields', () => {
      const data: CreateContactData = {
        name: 'Full Contact',
        email: 'full@example.com',
        phone: '+1234567890',
        title: 'CEO',
        status: 'PROSPECT',
        notes: 'Important lead',
        linkedinUrl: 'https://linkedin.com/in/fullcontact',
        isPrimary: true,
        tagIds: ['tag1' as any, 'tag2' as any],
      };

      expect(data.email).toBe('full@example.com');
      expect(data.tagIds).toHaveLength(2);
    });
  });

  describe('OperationResult', () => {
    it('should represent success', () => {
      const result: OperationResult = { success: true };
      expect(result.success).toBe(true);
      expect(result.error).toBeUndefined();
    });

    it('should represent failure with error', () => {
      const result: OperationResult = {
        success: false,
        error: 'Contact not found',
      };
      expect(result.success).toBe(false);
      expect(result.error).toBe('Contact not found');
    });
  });
});
