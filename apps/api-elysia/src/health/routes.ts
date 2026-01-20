import { Elysia, t } from 'elysia';
import { db } from '../db';

export const healthRoutes = new Elysia({ prefix: '/health' })
  .get('/live', () => ({ status: 'ok' }))

  // Debug endpoint to test body parsing
  .post('/echo', ({ body }) => {
    console.log('Received body:', body);
    return { received: body };
  }, { body: t.Any() })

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
  })

  .post('/migrate-lead-stages', async () => {
    const DEFAULT_LEAD_STAGES = [
      { name: 'New', description: 'Fresh leads that need initial contact', order: 0, color: '#6b7280', isDefault: true, isConvertible: false },
      { name: 'Contacted', description: 'Leads that have been reached out to', order: 1, color: '#3b82f6', isDefault: false, isConvertible: false },
      { name: 'Qualified', description: 'Leads that meet qualification criteria', order: 2, color: '#8b5cf6', isDefault: false, isConvertible: false },
      { name: 'Nurturing', description: 'Leads in nurturing sequences', order: 3, color: '#f59e0b', isDefault: false, isConvertible: false },
      { name: 'Opportunity', description: 'Ready to convert to deal', order: 4, color: '#10b981', isDefault: false, isConvertible: true },
      { name: 'Lost', description: 'Leads that did not convert', order: 5, color: '#ef4444', isDefault: false, isConvertible: false },
    ];

    const organizationsWithoutStages = await db.$queryRaw`
      SELECT DISTINCT o.id
      FROM organizations o
      WHERE NOT EXISTS (
        SELECT 1 FROM lead_stages ls
        WHERE ls."organizationId" = o.id
      )
    ` as any[];

    for (const org of organizationsWithoutStages) {
      await db.leadStage.createMany({
        data: DEFAULT_LEAD_STAGES.map((stage) => ({
          ...stage,
          organizationId: (org as any).id,
        })),
      });
    }

    return {
      message: `Created lead stages for ${organizationsWithoutStages.length} organizations`,
      count: organizationsWithoutStages.length,
    };
  });
