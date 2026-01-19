import { Elysia, t } from 'elysia';
import { db } from '../db';

const CreateTemplateSchema = t.Object({
  name: t.String({ minLength: 1 }),
  subject: t.String({ minLength: 1 }),
  body: t.String({ minLength: 1 }),
  category: t.Optional(t.String()),
  isSystem: t.Optional(t.Boolean()),
});

const UpdateTemplateSchema = t.Partial(CreateTemplateSchema);

interface AuthUser {
  id: string;
  organizationId: string;
  role: string;
}

export const emailTemplateRoutes = new Elysia({ prefix: '/email-templates' })

  .get('/', async ({ user, query }) => {
    const { page = 1, limit = 20, search, category } = query;

    const where: any = { organizationId: user.organizationId };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { subject: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (category) {
      where.category = category;
    }

    const [data, total] = await Promise.all([
      db.emailTemplate.findMany({
        where,
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { name: 'asc' },
      }),
      db.emailTemplate.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit)),
      },
    };
  })

  .get('/:id', async ({ user, params, set }) => {
    const template = await db.emailTemplate.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!template) {
      set.status = 404;
      throw new Error('Email template not found');
    }

    return template;
  })

  .post('/', async ({ user, body }) => {
    const templateData = body as any;

    const template = await db.emailTemplate.create({
      data: {
        name: templateData.name,
        subject: templateData.subject,
        body: templateData.body,
        category: templateData.category,
        isSystem: templateData.isSystem ?? false,
        organizationId: user.organizationId,
      },
    });

    return template;
  }, { body: CreateTemplateSchema })

  .patch('/:id', async ({ user, params, body, set }) => {
    const existing = await db.emailTemplate.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Email template not found');
    }

    const template = await db.emailTemplate.update({
      where: { id: params.id },
      data: body as any,
    });

    return template;
  }, { body: UpdateTemplateSchema })

  .delete('/:id', async ({ user, params, set }) => {
    const existing = await db.emailTemplate.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Email template not found');
    }

    if (existing.isSystem) {
      set.status = 400;
      throw new Error('Cannot delete system templates');
    }

    await db.emailTemplate.delete({ where: { id: params.id } });

    return { message: 'Email template deleted successfully' };
  })

  .post('/:id/preview', async ({ user, params, body: requestBody, set }) => {
    const template = await db.emailTemplate.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!template) {
      set.status = 404;
      throw new Error('Email template not found');
    }

    const variables = template.body.match(/\{\{(\w+)\}\}/g)?.map((match) => match.replace(/[{}]/g, '')) ?? [];

    const { data = {} } = requestBody as any;

    let renderedBody = template.body;
    for (const variable of variables) {
      renderedBody = renderedBody.replace(new RegExp(`\\{\\{${variable}\\}\\}`, 'g'), data[variable] || `{{${variable}}}`);
    }

    let renderedSubject = template.subject;
    for (const variable of variables) {
      renderedSubject = renderedSubject.replace(new RegExp(`\\{\\{${variable}\\}\\}`, 'g'), data[variable] || `{{${variable}}}`);
    }

    return {
      subject: renderedSubject,
      body: renderedBody,
      variables,
    };
  });

export const DEFAULT_EMAIL_TEMPLATES = [
  {
    name: 'Welcome Email',
    subject: 'Welcome, {{firstName}}!',
    body: 'Hi {{firstName}},\n\nThank you for your interest in our company. We are excited to connect with you!\n\nWe will reach out to you shortly to discuss how we can help you.\n\nBest regards,\n{{companyName}} Team',
    category: 'Welcome',
    isSystem: true,
  },
  {
    name: 'Follow Up',
    subject: 'Checking in regarding {{company}}',
    body: 'Hi {{firstName}},\n\nI hope you are doing well. I wanted to follow up on our previous conversation about {{company}}.\n\nWould you be available for a quick call this week to discuss potential collaboration?\n\nLooking forward to hearing from you.\n\nBest regards,\n{{ownerName}}',
    category: 'Follow-up',
    isSystem: true,
  },
  {
    name: 'Demo Request',
    subject: 'Demo Request: {{company}}',
    body: 'Hi {{firstName}},\n\nThanks for requesting a demo! We are excited to show you how our product can help {{company}}.\n\nPlease choose a time that works for you:\n\n[Book Demo Link]\n\nIf you have any questions beforehand, feel free to reach out.\n\nBest regards,\n{{ownerName}}',
    category: 'Demo',
    isSystem: true,
  },
  {
    name: 'Lead Qualification',
    subject: 'Understanding your needs',
    body: 'Hi {{firstName}},\n\nThank you for reaching out. I would love to learn more about {{company}} and how we can potentially support your goals.\n\nCould you help me understand a bit more about:\n\n1. What are your current challenges?\n2. What are you looking for in a solution?\n3. What is your timeline for making a decision?\n\nI look forward to hearing from you!\n\nBest regards,\n{{ownerName}}',
    category: 'Qualification',
    isSystem: true,
  },
];

export async function createDefaultEmailTemplates(organizationId: string) {
  return db.emailTemplate.createMany({
    data: DEFAULT_EMAIL_TEMPLATES.map((template) => ({
      ...template,
      organizationId,
    })),
  });
}

export const emailTemplateRoutesRaw = emailTemplateRoutes;
