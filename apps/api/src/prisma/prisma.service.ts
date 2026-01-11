import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({
      log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    });
  }

  async onModuleInit() {
    try {
      await this.$connect();
      console.log('Database connected successfully');
    } catch (error) {
      console.error('Database connection failed:', error);
      // Don't crash the app - let healthcheck report degraded status
    }

    // Models that support soft delete
    const modelsWithSoftDelete = [
      'User',
      'Team',
      'Contact',
      'Account',
      'Deal',
      'Activity',
      'Task',
      'Touchpoint',
      'Feedback',
      'EmailThread',
      'Attachment',
      'Webhook',
      'AuditLog',
      'CustomFieldDefinition',
    ];

    // Soft delete middleware - auto-exclude soft-deleted records
    this.$use(async (params, next) => {
      // Skip for raw queries or models without soft delete
      if (
        params.action === 'executeRaw' ||
        params.action === 'queryRaw' ||
        !params.model ||
        !modelsWithSoftDelete.includes(params.model)
      ) {
        return next(params);
      }

      // For findUnique and findFirst, add deletedAt: null check
      if (params.action === 'findUnique' || params.action === 'findFirst') {
        params.args = params.args || {};
        params.args.where = params.args.where || {};

        if (params.args.where.deletedAt === undefined) {
          params.args.where.deletedAt = null;
        }
      }

      // For findMany, add deletedAt: null to where clause
      if (params.action === 'findMany') {
        params.args = params.args || {};
        params.args.where = params.args.where || {};

        if (params.args.where.deletedAt === undefined) {
          params.args.where.deletedAt = null;
        }
      }

      // For count, add deletedAt: null
      if (params.action === 'count') {
        params.args = params.args || {};
        params.args.where = params.args.where || {};

        if (params.args.where.deletedAt === undefined) {
          params.args.where.deletedAt = null;
        }
      }

      // For update and updateMany, don't actually delete, just set deletedAt
      if (params.action === 'delete') {
        params.action = 'update';
        params.args.data = { deletedAt: new Date() };
      }

      if (params.action === 'deleteMany') {
        params.action = 'updateMany';
        params.args.data = { deletedAt: new Date() };
      }

      return next(params);
    });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
