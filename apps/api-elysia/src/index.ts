import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';

import { healthRoutes } from './health/routes';
import { authRoutes, authMeRoutes } from './auth/routes';
import { passwordResetRoutes } from './auth/password-reset-routes';
import { contactRoutes } from './contacts/routes';
import { dealRoutes } from './deals/routes';
import { dealStageRoutes } from './deal-stages/routes';
import { accountRoutes } from './accounts/routes';
import { activityRoutes } from './activities/routes';
import { taskRoutes } from './tasks/routes';
import { teamRoutes } from './teams/routes';
import { tagRoutes } from './tags/routes';
import { roleRoutes } from './roles/routes';
import { dashboardRoutes } from './dashboard/routes';
import { notificationRoutes } from './notifications/routes';
import { teamActivityRoutes } from './team-activity/routes';
import { invitationRoutes } from './invitations/routes';
import { startScheduler } from './jobs/scheduler';

const app = new Elysia()
  .use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  }))
  .use(swagger({
    documentation: {
      info: {
        title: 'SalesRM API',
        version: '1.0.0',
        description: 'SalesRM CRM API - Powered by Elysia & Bun',
      },
    },
  }))
  .onError(({ code, error, set }) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[${code}]`, message);

    if (code === 'VALIDATION') {
      set.status = 400;
      return { error: 'Validation error', message };
    }

    if (message === 'Unauthorized' || message === 'Invalid token') {
      set.status = 401;
      return { error: 'Unauthorized', message };
    }

    if (message.includes('not found')) {
      set.status = 404;
      return { error: 'Not found', message };
    }

    return { error: 'Internal server error', message };
  })
  .group('/api/v1', (app) =>
    app
      .use(healthRoutes)
      .use(authRoutes)
      .use(authMeRoutes)
      .use(passwordResetRoutes)
      .use(contactRoutes)
      .use(dealRoutes)
      .use(dealStageRoutes)
      .use(accountRoutes)
      .use(activityRoutes)
      .use(taskRoutes)
      .use(teamRoutes)
      .use(tagRoutes)
      .use(roleRoutes)
      .use(dashboardRoutes)
      .use(notificationRoutes)
      .use(teamActivityRoutes)
      .use(invitationRoutes)
  )
  .listen(process.env.PORT || 3001);

// Start scheduler
startScheduler();

console.log(`🚀 SalesRM API running on ${app.server?.url}`);
console.log(`📚 Swagger docs at ${app.server?.url}swagger`);

export type App = typeof app;
