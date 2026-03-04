/// <reference types="vite/client" />
import { describe, it, expect } from 'vitest';
import { convexTest } from 'convex-test';
import schema from '../../schema';
import { api } from '../../_generated/api';
import { modules } from '../../test.setup';

describe('Contacts Queries', () => {
  describe('listLegacy', () => {
    it('should return empty list when no contacts exist', async () => {
      const t = convexTest(schema, modules);

      const orgId = await t.run(async (ctx) => {
        return await ctx.db.insert('organizations', {
          name: 'Test Org',
          status: 'ACTIVE',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert('users', {
          organizationId: orgId,
          email: 'admin@test.com',
          name: 'Admin User',
          role: 'ADMIN',
          isOwner: true,
          tokenVersion: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const sessionId = await t.run(async (ctx) => {
        return await ctx.db.insert('sessions', {
          userId,
          refreshToken: 'test-token',
          expiresAt: Date.now() + 1000 * 60 * 60,
          createdAt: Date.now(),
        });
      });

      const result = await t.query(api.contacts.queries.listLegacy, {
        sessionId,
      });

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
      expect(result.meta.page).toBe(1);
    });

    it('should return contacts for the organization', async () => {
      const t = convexTest(schema, modules);

      const orgId = await t.run(async (ctx) => {
        return await ctx.db.insert('organizations', {
          name: 'Test Org',
          status: 'ACTIVE',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert('users', {
          organizationId: orgId,
          email: 'admin@test.com',
          name: 'Admin User',
          role: 'ADMIN',
          isOwner: true,
          tokenVersion: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const sessionId = await t.run(async (ctx) => {
        return await ctx.db.insert('sessions', {
          userId,
          refreshToken: 'test-token',
          expiresAt: Date.now() + 1000 * 60 * 60,
          createdAt: Date.now(),
        });
      });

      await t.run(async (ctx) => {
        await ctx.db.insert('contacts', {
          organizationId: orgId,
          ownerId: userId,
          name: 'John Doe',
          email: 'john@test.com',
          status: 'LEAD',
          isPrimary: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          createdBy: userId,
          updatedBy: userId,
        });
        await ctx.db.insert('contacts', {
          organizationId: orgId,
          ownerId: userId,
          name: 'Jane Smith',
          email: 'jane@test.com',
          status: 'CLIENT',
          isPrimary: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          createdBy: userId,
          updatedBy: userId,
        });
      });

      const result = await t.query(api.contacts.queries.listLegacy, {
        sessionId,
      });

      expect(result.data).toHaveLength(2);
      expect(result.meta.total).toBe(2);
    });

    it('should filter contacts by status', async () => {
      const t = convexTest(schema, modules);

      const orgId = await t.run(async (ctx) => {
        return await ctx.db.insert('organizations', {
          name: 'Test Org',
          status: 'ACTIVE',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert('users', {
          organizationId: orgId,
          email: 'admin@test.com',
          name: 'Admin User',
          role: 'ADMIN',
          isOwner: true,
          tokenVersion: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const sessionId = await t.run(async (ctx) => {
        return await ctx.db.insert('sessions', {
          userId,
          refreshToken: 'test-token',
          expiresAt: Date.now() + 1000 * 60 * 60,
          createdAt: Date.now(),
        });
      });

      await t.run(async (ctx) => {
        await ctx.db.insert('contacts', {
          organizationId: orgId,
          ownerId: userId,
          name: 'Lead 1',
          status: 'LEAD',
          isPrimary: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          createdBy: userId,
          updatedBy: userId,
        });
        await ctx.db.insert('contacts', {
          organizationId: orgId,
          ownerId: userId,
          name: 'Client 1',
          status: 'CLIENT',
          isPrimary: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          createdBy: userId,
          updatedBy: userId,
        });
        await ctx.db.insert('contacts', {
          organizationId: orgId,
          ownerId: userId,
          name: 'Lead 2',
          status: 'LEAD',
          isPrimary: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          createdBy: userId,
          updatedBy: userId,
        });
      });

      const result = await t.query(api.contacts.queries.listLegacy, {
        sessionId,
        status: 'LEAD',
      });

      expect(result.data).toHaveLength(2);
      expect(result.data.every((c: { status: string }) => c.status === 'LEAD')).toBe(true);
    });

    it('should filter contacts by search term (name)', async () => {
      const t = convexTest(schema, modules);

      const orgId = await t.run(async (ctx) => {
        return await ctx.db.insert('organizations', {
          name: 'Test Org',
          status: 'ACTIVE',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert('users', {
          organizationId: orgId,
          email: 'admin@test.com',
          name: 'Admin User',
          role: 'ADMIN',
          isOwner: true,
          tokenVersion: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const sessionId = await t.run(async (ctx) => {
        return await ctx.db.insert('sessions', {
          userId,
          refreshToken: 'test-token',
          expiresAt: Date.now() + 1000 * 60 * 60,
          createdAt: Date.now(),
        });
      });

      await t.run(async (ctx) => {
        await ctx.db.insert('contacts', {
          organizationId: orgId,
          ownerId: userId,
          name: 'John Doe',
          email: 'john@example.com',
          status: 'LEAD',
          isPrimary: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          createdBy: userId,
          updatedBy: userId,
        });
        await ctx.db.insert('contacts', {
          organizationId: orgId,
          ownerId: userId,
          name: 'Jane Smith',
          email: 'jane@example.com',
          status: 'LEAD',
          isPrimary: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          createdBy: userId,
          updatedBy: userId,
        });
      });

      const result = await t.query(api.contacts.queries.listLegacy, {
        sessionId,
        search: 'john',
      });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].name).toBe('John Doe');
    });

    it('should throw error for expired session', async () => {
      const t = convexTest(schema, modules);

      const orgId = await t.run(async (ctx) => {
        return await ctx.db.insert('organizations', {
          name: 'Test Org',
          status: 'ACTIVE',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert('users', {
          organizationId: orgId,
          email: 'admin@test.com',
          name: 'Admin User',
          role: 'ADMIN',
          isOwner: true,
          tokenVersion: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const expiredSessionId = await t.run(async (ctx) => {
        return await ctx.db.insert('sessions', {
          userId,
          refreshToken: 'expired-token',
          expiresAt: Date.now() - 1000,
          createdAt: Date.now() - 2000,
        });
      });

      await expect(
        t.query(api.contacts.queries.listLegacy, { sessionId: expiredSessionId })
      ).rejects.toThrow('Unauthorized');
    });

    it('should respect RBAC for REP role (only own contacts)', async () => {
      const t = convexTest(schema, modules);

      const orgId = await t.run(async (ctx) => {
        return await ctx.db.insert('organizations', {
          name: 'Test Org',
          status: 'ACTIVE',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const adminId = await t.run(async (ctx) => {
        return await ctx.db.insert('users', {
          organizationId: orgId,
          email: 'admin@test.com',
          name: 'Admin User',
          role: 'ADMIN',
          isOwner: true,
          tokenVersion: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const repId = await t.run(async (ctx) => {
        return await ctx.db.insert('users', {
          organizationId: orgId,
          email: 'rep@test.com',
          name: 'Rep User',
          role: 'REP',
          isOwner: false,
          tokenVersion: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const repSessionId = await t.run(async (ctx) => {
        return await ctx.db.insert('sessions', {
          userId: repId,
          refreshToken: 'rep-token',
          expiresAt: Date.now() + 1000 * 60 * 60,
          createdAt: Date.now(),
        });
      });

      await t.run(async (ctx) => {
        await ctx.db.insert('contacts', {
          organizationId: orgId,
          ownerId: adminId,
          name: 'Admin Contact',
          status: 'LEAD',
          isPrimary: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          createdBy: adminId,
          updatedBy: adminId,
        });
        await ctx.db.insert('contacts', {
          organizationId: orgId,
          ownerId: repId,
          name: 'Rep Contact',
          status: 'LEAD',
          isPrimary: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          createdBy: repId,
          updatedBy: repId,
        });
      });

      const result = await t.query(api.contacts.queries.listLegacy, {
        sessionId: repSessionId,
      });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].name).toBe('Rep Contact');
    });
  });

  describe('getById', () => {
    it('should return contact by id with enriched data', async () => {
      const t = convexTest(schema, modules);

      const orgId = await t.run(async (ctx) => {
        return await ctx.db.insert('organizations', {
          name: 'Test Org',
          status: 'ACTIVE',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert('users', {
          organizationId: orgId,
          email: 'admin@test.com',
          name: 'Admin User',
          role: 'ADMIN',
          isOwner: true,
          tokenVersion: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const sessionId = await t.run(async (ctx) => {
        return await ctx.db.insert('sessions', {
          userId,
          refreshToken: 'test-token',
          expiresAt: Date.now() + 1000 * 60 * 60,
          createdAt: Date.now(),
        });
      });

      const contactId = await t.run(async (ctx) => {
        return await ctx.db.insert('contacts', {
          organizationId: orgId,
          ownerId: userId,
          name: 'Test Contact',
          email: 'test@example.com',
          status: 'CLIENT',
          isPrimary: false,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          createdBy: userId,
          updatedBy: userId,
        });
      });

      const result = await t.query(api.contacts.queries.getById, {
        sessionId,
        id: contactId,
      });

      expect(result.name).toBe('Test Contact');
      expect(result.email).toBe('test@example.com');
      expect(result.owner).toBeDefined();
      expect(result.owner?.name).toBe('Admin User');
    });

    it('should throw error for deleted contact', async () => {
      const t = convexTest(schema, modules);

      const orgId = await t.run(async (ctx) => {
        return await ctx.db.insert('organizations', {
          name: 'Test Org',
          status: 'ACTIVE',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const userId = await t.run(async (ctx) => {
        return await ctx.db.insert('users', {
          organizationId: orgId,
          email: 'admin@test.com',
          name: 'Admin User',
          role: 'ADMIN',
          isOwner: true,
          tokenVersion: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      });

      const sessionId = await t.run(async (ctx) => {
        return await ctx.db.insert('sessions', {
          userId,
          refreshToken: 'test-token',
          expiresAt: Date.now() + 1000 * 60 * 60,
          createdAt: Date.now(),
        });
      });

      const contactId = await t.run(async (ctx) => {
        return await ctx.db.insert('contacts', {
          organizationId: orgId,
          ownerId: userId,
          name: 'Deleted Contact',
          status: 'LEAD',
          isPrimary: false,
          deletedAt: Date.now(),
          createdAt: Date.now(),
          updatedAt: Date.now(),
          createdBy: userId,
          updatedBy: userId,
        });
      });

      await expect(
        t.query(api.contacts.queries.getById, { sessionId, id: contactId })
      ).rejects.toThrow('Contact not found');
    });
  });
});
