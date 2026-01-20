import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { swagger } from '@elysiajs/swagger';
import { jwt } from '@elysiajs/jwt';

import { db } from './db';
import { healthRoutes } from './health/routes';
import { authRoutes } from './auth/routes';
import { passwordResetRoutes } from './auth/password-reset-routes';
import { contactRoutesRaw } from './contacts/routes';
import { dealRoutesRaw } from './deals/routes';
import { dealStageRoutesRaw } from './deal-stages/routes';
import { accountRoutesRaw } from './accounts/routes';
import { activityRoutesRaw } from './activities/routes';
import { taskRoutesRaw } from './tasks/routes';
import { teamRoutesRaw } from './teams/routes';
import { tagRoutesRaw } from './tags/routes';
import { roleRoutesRaw } from './roles/routes';
import { dashboardRoutesRaw } from './dashboard/routes';
import { notificationRoutesRaw } from './notifications/routes';
import { teamActivityRoutesRaw } from './team-activity/routes';
import { invitationRoutesRaw, publicInvitationRoutes } from './invitations/routes';
import { startScheduler } from './jobs/scheduler';
import { leadStageRoutesRaw } from './lead-stages/routes';
import { leadRoutesRaw } from './leads/routes';
import { formRoutesRaw, publicFormRoutes } from './forms/routes';
import { emailTemplateRoutesRaw } from './email-templates/routes';
import { emailSequenceRoutesRaw } from './email-sequences/routes';

interface JwtPayload {
  sub: string;
  organizationId: string;
  role: string;
  customRoleId?: string | null;
  isOwner?: boolean;
}

const allowedOrigins = [
  'http://localhost:3000',
  'https://salesrm.mantaray.digital',
  'https://salesrm-mantaraydigitals-projects.vercel.app',
  process.env.CORS_ORIGIN,
].filter(Boolean) as string[];

const app = new Elysia()
  .use(cors({
    origin: allowedOrigins,
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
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
  .use(jwt({
    name: 'jwt',
    secret: process.env.JWT_SECRET || 'default-secret',
  }))
  .use(jwt({
    name: 'jwtRefresh',
    secret: process.env.JWT_REFRESH_SECRET || 'default-refresh-secret',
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
      .use(passwordResetRoutes)
      .use(publicFormRoutes)
      .use(publicInvitationRoutes)
  )
  .group('/api/v1', (app) =>
    app
      .derive(async ({ jwt, headers, set }): Promise<{ user: any }> => {
        const authHeader = headers.authorization;

        if (!authHeader?.startsWith('Bearer ')) {
          set.status = 401;
          throw new Error('Unauthorized');
        }

        const token = authHeader.slice(7);
        const payload = await (jwt as any).verify(token) as JwtPayload | false;

        if (!payload) {
          set.status = 401;
          throw new Error('Invalid token');
        }

        const user = await db.user.findFirst({
          where: {
            id: payload.sub,
            deletedAt: null,
          },
          include: {
            organization: true,
            customRole: {
              include: {
                permissions: true,
              },
            },
            team: true,
          },
        });

        if (!user) {
          set.status = 401;
          throw new Error('User not found');
        }

        return { user };
      })
      .get('/auth/me', ({ user }: any) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId,
        teamId: user.teamId,
        avatarUrl: user.avatarUrl,
        customRoleId: user.customRoleId,
        isOwner: user.isOwner,
        organization: user.organization,
        permissions: user.customRole?.permissions || [],
      }))
      .use(contactRoutesRaw)
      .use(dealRoutesRaw)
      .use(dealStageRoutesRaw)
      .use(accountRoutesRaw)
      .use(activityRoutesRaw)
      .use(taskRoutesRaw)
      .use(teamRoutesRaw)
      .use(tagRoutesRaw)
      .use(roleRoutesRaw)
      .use(dashboardRoutesRaw)
      .use(notificationRoutesRaw)
      .use(teamActivityRoutesRaw)
      .use(invitationRoutesRaw)
      .use(leadStageRoutesRaw)
      .use(leadRoutesRaw)
      .use(formRoutesRaw)
      .use(emailTemplateRoutesRaw)
      .use(emailSequenceRoutesRaw)
  );

// Only start server in non-Vercel environment
if (!process.env.VERCEL) {
  app.listen(process.env.PORT || 3001);
  startScheduler();
  console.log(`🚀 SalesRM API running on ${app.server?.url}`);
  console.log(`📚 Swagger docs at ${app.server?.url}swagger`);
}

export type App = typeof app;
export default app;
