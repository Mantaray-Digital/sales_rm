import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

// Always cache in serverless to reuse connections
globalForPrisma.prisma = db;

// Models that support soft delete (have deletedAt field)
const SOFT_DELETE_MODELS = ['User', 'Team', 'Contact', 'Activity', 'Task', 'Touchpoint', 'Feedback'];

// Soft delete middleware
db.$use(async (params, next) => {
  const hasSoftDelete = SOFT_DELETE_MODELS.includes(params.model || '');

  if (!hasSoftDelete) {
    return next(params);
  }

  // Soft delete: convert delete to update
  if (params.action === 'delete') {
    params.action = 'update';
    params.args.data = { deletedAt: new Date() };
  }
  if (params.action === 'deleteMany') {
    params.action = 'updateMany';
    params.args.data = { deletedAt: new Date() };
  }

  // Filter out soft-deleted records on find
  if (params.action === 'findUnique' || params.action === 'findFirst') {
    params.action = 'findFirst';
    params.args.where = { ...params.args.where, deletedAt: null };
  }
  if (params.action === 'findMany') {
    if (!params.args) params.args = {};
    if (!params.args.where) params.args.where = {};
    if (params.args.where.deletedAt === undefined) {
      params.args.where.deletedAt = null;
    }
  }

  return next(params);
});
