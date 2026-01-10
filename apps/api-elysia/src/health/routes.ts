import { Elysia } from 'elysia';
import { db } from '../db';

export const healthRoutes = new Elysia({ prefix: '/health' })
  .get('/live', () => ({ status: 'ok' }))

  .get('/ready', async ({ set }) => {
    try {
      await db.$queryRaw`SELECT 1`;
      return { status: 'ok', database: 'connected' };
    } catch {
      set.status = 503;
      return { status: 'degraded', database: 'disconnected' };
    }
  })

  .get('/', async () => {
    let dbConnected = false;
    let dbWarm = false;

    try {
      await db.$queryRaw`SELECT 1`;
      dbConnected = true;

      await Promise.all([
        db.$queryRaw`SELECT NOW()`,
        db.deal.count(),
        db.contact.count(),
      ]);
      dbWarm = true;
    } catch {
      // DB not connected or not warm
    }

    return {
      status: dbConnected && dbWarm ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      runtime: 'bun',
      dbConnected,
      dbWarm,
    };
  });
