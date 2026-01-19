import { Elysia, t } from 'elysia';
import { db } from '../db';
import { nanoid } from 'nanoid';

const CreateFormSchema = t.Object({
  name: t.String({ minLength: 1 }),
  description: t.Optional(t.String()),
  stageId: t.String(),
  isActive: t.Optional(t.Boolean()),
  isPublic: t.Optional(t.Boolean()),
  submitButtonText: t.Optional(t.String()),
  successMessage: t.Optional(t.String()),
  successRedirectUrl: t.Optional(t.String()),
  defaultOwnerId: t.Optional(t.String()),
  defaultTeamId: t.Optional(t.String()),
  primaryColor: t.Optional(t.String()),
  backgroundColor: t.Optional(t.String()),
  logoUrl: t.Optional(t.String()),
  landingPageEnabled: t.Optional(t.Boolean()),
  landingPageTitle: t.Optional(t.String()),
  landingPageSubtitle: t.Optional(t.String()),
  landingPageContent: t.Optional(t.String()),
  embedEnabled: t.Optional(t.Boolean()),
  embedAllowedDomains: t.Optional(t.Array(t.String())),
  trackingEnabled: t.Optional(t.Boolean()),
  facebookPixelId: t.Optional(t.String()),
  googleAnalyticsId: t.Optional(t.String()),
  googleTagManagerId: t.Optional(t.String()),
  customTrackingCode: t.Optional(t.String()),
});

const UpdateFormSchema = t.Partial(CreateFormSchema);

const CreateFieldSchema = t.Object({
  key: t.String({ minLength: 1 }),
  label: t.String({ minLength: 1 }),
  type: t.Union([
    t.Literal('TEXT'),
    t.Literal('EMAIL'),
    t.Literal('PHONE'),
    t.Literal('NUMBER'),
    t.Literal('CURRENCY'),
    t.Literal('SELECT'),
    t.Literal('MULTI_SELECT'),
    t.Literal('CHECKBOX'),
    t.Literal('RADIO'),
    t.Literal('DATE'),
    t.Literal('DATETIME'),
    t.Literal('TEXTAREA'),
    t.Literal('FILE'),
    t.Literal('URL'),
    t.Literal('RATING'),
    t.Literal('HIDDEN'),
  ]),
  placeholder: t.Optional(t.String()),
  helpText: t.Optional(t.String()),
  defaultValue: t.Optional(t.String()),
  options: t.Optional(t.Any()),
  isRequired: t.Optional(t.Boolean()),
  minLength: t.Optional(t.Number()),
  maxLength: t.Optional(t.Number()),
  minValue: t.Optional(t.Number()),
  maxValue: t.Optional(t.Number()),
  pattern: t.Optional(t.String()),
  order: t.Optional(t.Number()),
  width: t.Optional(t.Number()),
  isHidden: t.Optional(t.Boolean()),
  conditions: t.Optional(t.Any()),
});

const UpdateFieldSchema = t.Partial(CreateFieldSchema);

const ReorderFieldsSchema = t.Object({
  fields: t.Array(t.Object({
    id: t.String(),
    order: t.Number(),
  })),
});

const SubmitFormSchema = t.Object({
  data: t.Any(),
  utmSource: t.Optional(t.String()),
  utmMedium: t.Optional(t.String()),
  utmCampaign: t.Optional(t.String()),
  utmContent: t.Optional(t.String()),
  utmTerm: t.Optional(t.String()),
});

interface AuthUser {
  id: string;
  organizationId: string;
  role: string;
}

function generateSlug(name: string): string {
  const baseSlug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `${baseSlug}-${nanoid(6)}`;
}

export const formRoutes = new Elysia({ prefix: '/forms' })

  .get('/', async ({ user, query }) => {
    const { page = 1, limit = 20, search, isActive } = query;

    const where: any = { organizationId: user.organizationId };

    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }

    if (isActive !== undefined) {
      where.isActive = isActive === 'true';
    }

    const [data, total] = await Promise.all([
      db.form.findMany({
        where,
        include: {
          stage: { select: { id: true, name: true, color: true } },
          defaultOwner: { select: { id: true, name: true } },
          _count: { select: { fields: true, submissions: true, leads: true } },
        },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { createdAt: 'desc' },
      }),
      db.form.count({ where }),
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
    const form = await db.form.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
      include: {
        stage: true,
        defaultOwner: { select: { id: true, name: true } },
        defaultTeam: { select: { id: true, name: true } },
        fields: { orderBy: { order: 'asc' } },
        _count: { select: { submissions: true, leads: true } },
      },
    });

    if (!form) {
      set.status = 404;
      throw new Error('Form not found');
    }

    return form;
  })

  .post('/', async ({ user, body }) => {
    const formData = body as any;

    const stage = await db.leadStage.findFirst({
      where: { id: formData.stageId, organizationId: user.organizationId },
    });

    if (!stage) {
      throw new Error('Invalid lead stage');
    }

    const slug = generateSlug(formData.name);

    const form = await db.form.create({
      data: {
        name: formData.name,
        description: formData.description,
        slug,
        stageId: formData.stageId,
        isActive: formData.isActive ?? true,
        isPublic: formData.isPublic ?? true,
        submitButtonText: formData.submitButtonText ?? 'Submit',
        successMessage: formData.successMessage,
        successRedirectUrl: formData.successRedirectUrl,
        defaultOwnerId: formData.defaultOwnerId,
        defaultTeamId: formData.defaultTeamId,
        primaryColor: formData.primaryColor ?? '#f97316',
        backgroundColor: formData.backgroundColor ?? '#ffffff',
        logoUrl: formData.logoUrl,
        landingPageEnabled: formData.landingPageEnabled ?? false,
        landingPageTitle: formData.landingPageTitle,
        landingPageSubtitle: formData.landingPageSubtitle,
        landingPageContent: formData.landingPageContent,
        embedEnabled: formData.embedEnabled ?? true,
        embedAllowedDomains: formData.embedAllowedDomains ?? [],
        trackingEnabled: formData.trackingEnabled ?? false,
        facebookPixelId: formData.facebookPixelId,
        googleAnalyticsId: formData.googleAnalyticsId,
        googleTagManagerId: formData.googleTagManagerId,
        customTrackingCode: formData.customTrackingCode,
        organizationId: user.organizationId,
      },
      include: {
        stage: { select: { id: true, name: true, color: true } },
      },
    });

    return form;
  }, { body: CreateFormSchema })

  .patch('/:id', async ({ user, params, body, set }) => {
    const existing = await db.form.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Form not found');
    }

    const form = await db.form.update({
      where: { id: params.id },
      data: body as any,
      include: {
        stage: { select: { id: true, name: true, color: true } },
        fields: { orderBy: { order: 'asc' } },
      },
    });

    return form;
  }, { body: UpdateFormSchema })

  .delete('/:id', async ({ user, params, set }) => {
    const existing = await db.form.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Form not found');
    }

    await db.form.delete({ where: { id: params.id } });

    return { message: 'Form deleted successfully' };
  })

  .post('/:id/duplicate', async ({ user, params, set }) => {
    const original = await db.form.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
      include: { fields: true },
    });

    if (!original) {
      set.status = 404;
      throw new Error('Form not found');
    }

    const newSlug = generateSlug(`${original.name} Copy`);

    const form = await db.form.create({
      data: {
        name: `${original.name} (Copy)`,
        description: original.description,
        slug: newSlug,
        stageId: original.stageId,
        isActive: false,
        isPublic: original.isPublic,
        submitButtonText: original.submitButtonText,
        successMessage: original.successMessage,
        successRedirectUrl: original.successRedirectUrl,
        defaultOwnerId: original.defaultOwnerId,
        defaultTeamId: original.defaultTeamId,
        primaryColor: original.primaryColor,
        backgroundColor: original.backgroundColor,
        logoUrl: original.logoUrl,
        landingPageEnabled: original.landingPageEnabled,
        landingPageTitle: original.landingPageTitle,
        landingPageSubtitle: original.landingPageSubtitle,
        landingPageContent: original.landingPageContent,
        embedEnabled: original.embedEnabled,
        embedAllowedDomains: original.embedAllowedDomains,
        trackingEnabled: original.trackingEnabled,
        facebookPixelId: original.facebookPixelId,
        googleAnalyticsId: original.googleAnalyticsId,
        googleTagManagerId: original.googleTagManagerId,
        customTrackingCode: original.customTrackingCode,
        organizationId: user.organizationId,
        fields: {
          create: original.fields.map((field) => ({
            key: field.key,
            label: field.label,
            type: field.type,
            placeholder: field.placeholder,
            helpText: field.helpText,
            defaultValue: field.defaultValue,
            options: field.options,
            isRequired: field.isRequired,
            minLength: field.minLength,
            maxLength: field.maxLength,
            minValue: field.minValue,
            maxValue: field.maxValue,
            pattern: field.pattern,
            order: field.order,
            width: field.width,
            isHidden: field.isHidden,
            conditions: field.conditions,
          })),
        },
      },
      include: {
        stage: { select: { id: true, name: true, color: true } },
        fields: { orderBy: { order: 'asc' } },
      },
    });

    return form;
  })

  .get('/:id/fields', async ({ user, params, set }) => {
    const form = await db.form.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!form) {
      set.status = 404;
      throw new Error('Form not found');
    }

    const fields = await db.formField.findMany({
      where: { formId: params.id },
      orderBy: { order: 'asc' },
    });

    return { data: fields };
  })

  .post('/:id/fields', async ({ user, params, body, set }) => {
    const form = await db.form.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!form) {
      set.status = 404;
      throw new Error('Form not found');
    }

    const fieldData = body as any;

    const lastField = await db.formField.findFirst({
      where: { formId: params.id },
      orderBy: { order: 'desc' },
    });

    const nextOrder = fieldData.order ?? (lastField ? lastField.order + 1 : 0);

    const field = await db.formField.create({
      data: {
        formId: params.id,
        key: fieldData.key,
        label: fieldData.label,
        type: fieldData.type,
        placeholder: fieldData.placeholder,
        helpText: fieldData.helpText,
        defaultValue: fieldData.defaultValue,
        options: fieldData.options,
        isRequired: fieldData.isRequired ?? false,
        minLength: fieldData.minLength,
        maxLength: fieldData.maxLength,
        minValue: fieldData.minValue,
        maxValue: fieldData.maxValue,
        pattern: fieldData.pattern,
        order: nextOrder,
        width: fieldData.width ?? 100,
        isHidden: fieldData.isHidden ?? false,
        conditions: fieldData.conditions,
      },
    });

    return field;
  }, { body: CreateFieldSchema })

  .patch('/:id/fields/:fieldId', async ({ user, params, body, set }) => {
    const form = await db.form.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!form) {
      set.status = 404;
      throw new Error('Form not found');
    }

    const existing = await db.formField.findFirst({
      where: { id: params.fieldId, formId: params.id },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Field not found');
    }

    const field = await db.formField.update({
      where: { id: params.fieldId },
      data: body as any,
    });

    return field;
  }, { body: UpdateFieldSchema })

  .delete('/:id/fields/:fieldId', async ({ user, params, set }) => {
    const form = await db.form.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!form) {
      set.status = 404;
      throw new Error('Form not found');
    }

    const existing = await db.formField.findFirst({
      where: { id: params.fieldId, formId: params.id },
    });

    if (!existing) {
      set.status = 404;
      throw new Error('Field not found');
    }

    await db.formField.delete({ where: { id: params.fieldId } });

    return { message: 'Field deleted successfully' };
  })

  .post('/:id/fields/reorder', async ({ user, params, body, set }) => {
    const form = await db.form.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!form) {
      set.status = 404;
      throw new Error('Form not found');
    }

    const { fields } = body as { fields: { id: string; order: number }[] };

    await Promise.all(
      fields.map((field) =>
        db.formField.update({
          where: { id: field.id },
          data: { order: field.order },
        })
      )
    );

    const updatedFields = await db.formField.findMany({
      where: { formId: params.id },
      orderBy: { order: 'asc' },
    });

    return { data: updatedFields };
  }, { body: ReorderFieldsSchema })

  .get('/:id/submissions', async ({ user, params, query, set }) => {
    const form = await db.form.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!form) {
      set.status = 404;
      throw new Error('Form not found');
    }

    const { page = 1, limit = 20 } = query;

    const [data, total] = await Promise.all([
      db.formSubmission.findMany({
        where: { formId: params.id },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
        orderBy: { submittedAt: 'desc' },
      }),
      db.formSubmission.count({ where: { formId: params.id } }),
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

  .get('/:id/analytics', async ({ user, params, set }) => {
    const form = await db.form.findFirst({
      where: { id: params.id, organizationId: user.organizationId },
    });

    if (!form) {
      set.status = 404;
      throw new Error('Form not found');
    }

    const [
      totalSubmissions,
      totalLeads,
      submissionsByDay,
      submissionsBySource,
    ] = await Promise.all([
      db.formSubmission.count({ where: { formId: params.id } }),
      db.lead.count({ where: { formId: params.id, deletedAt: null } }),
      db.formSubmission.groupBy({
        by: ['submittedAt'],
        where: { formId: params.id },
        _count: true,
      }),
      db.formSubmission.groupBy({
        by: ['utmSource'],
        where: { formId: params.id },
        _count: true,
      }),
    ]);

    return {
      views: form.viewCount,
      submissions: totalSubmissions,
      leads: totalLeads,
      conversionRate: form.viewCount > 0 ? (totalSubmissions / form.viewCount) * 100 : 0,
      bySource: submissionsBySource,
    };
  });

export const publicFormRoutes = new Elysia({ prefix: '/public/forms' })
  .get('/:slug', async ({ params, set }) => {
    const form = await db.form.findFirst({
      where: { slug: params.slug, isActive: true, isPublic: true },
      include: {
        fields: {
          where: { isHidden: false },
          orderBy: { order: 'asc' },
        },
        organization: { select: { name: true, logoUrl: true } },
      },
    });

    if (!form) {
      set.status = 404;
      throw new Error('Form not found');
    }

    await db.form.update({
      where: { id: form.id },
      data: { viewCount: { increment: 1 } },
    });

    return {
      id: form.id,
      name: form.name,
      description: form.description,
      submitButtonText: form.submitButtonText,
      successMessage: form.successMessage,
      successRedirectUrl: form.successRedirectUrl,
      primaryColor: form.primaryColor,
      backgroundColor: form.backgroundColor,
      logoUrl: form.logoUrl,
      landingPageEnabled: form.landingPageEnabled,
      landingPageTitle: form.landingPageTitle,
      landingPageSubtitle: form.landingPageSubtitle,
      landingPageContent: form.landingPageContent,
      trackingEnabled: form.trackingEnabled,
      facebookPixelId: form.facebookPixelId,
      googleAnalyticsId: form.googleAnalyticsId,
      googleTagManagerId: form.googleTagManagerId,
      customTrackingCode: form.customTrackingCode,
      fields: form.fields,
      organization: form.organization,
    };
  })

  .post('/:slug/submit', async ({ params, body, set, request }) => {
    const form = await db.form.findFirst({
      where: { slug: params.slug, isActive: true, isPublic: true },
      include: { fields: true },
    });

    if (!form) {
      set.status = 404;
      throw new Error('Form not found');
    }

    const submissionData = body as any;

    const requiredFields = form.fields.filter((f) => f.isRequired);
    for (const field of requiredFields) {
      if (!submissionData.data[field.key]) {
        set.status = 400;
        throw new Error(`${field.label} is required`);
      }
    }

    const userAgent = request.headers.get('user-agent') ?? undefined;
    const ipAddress = request.headers.get('x-forwarded-for')?.split(',')[0] ?? undefined;
    const referrer = request.headers.get('referer') ?? undefined;

    let deviceType = 'desktop';
    if (userAgent) {
      if (/mobile/i.test(userAgent)) deviceType = 'mobile';
      else if (/tablet/i.test(userAgent)) deviceType = 'tablet';
    }

    const submission = await db.formSubmission.create({
      data: {
        formId: form.id,
        data: submissionData.data,
        utmSource: submissionData.utmSource,
        utmMedium: submissionData.utmMedium,
        utmCampaign: submissionData.utmCampaign,
        utmContent: submissionData.utmContent,
        utmTerm: submissionData.utmTerm,
        ipAddress,
        userAgent,
        referrer,
        deviceType,
      },
    });

    const leadData: any = {
      organizationId: form.organizationId,
      stageId: form.stageId,
      formId: form.id,
      ownerId: form.defaultOwnerId,
      customFields: submissionData.data,
      utmSource: submissionData.utmSource,
      utmMedium: submissionData.utmMedium,
      utmCampaign: submissionData.utmCampaign,
      utmContent: submissionData.utmContent,
      utmTerm: submissionData.utmTerm,
      ipAddress,
      userAgent,
      referrer,
      status: 'NEW',
    };

    for (const field of form.fields) {
      const value = submissionData.data[field.key];
      if (!value) continue;

      switch (field.key.toLowerCase()) {
        case 'firstname':
        case 'first_name':
          leadData.firstName = value;
          break;
        case 'lastname':
        case 'last_name':
          leadData.lastName = value;
          break;
        case 'email':
          leadData.email = value;
          break;
        case 'phone':
          leadData.phone = value;
          break;
        case 'company':
          leadData.company = value;
          break;
        case 'jobtitle':
        case 'job_title':
        case 'title':
          leadData.jobTitle = value;
          break;
        case 'website':
          leadData.website = value;
          break;
      }
    }

    const lead = await db.lead.create({ data: leadData });

    await db.formSubmission.update({
      where: { id: submission.id },
      data: { leadId: lead.id },
    });

    await db.form.update({
      where: { id: form.id },
      data: { submissionCount: { increment: 1 } },
    });

    return {
      success: true,
      message: form.successMessage ?? 'Thank you for your submission!',
      redirectUrl: form.successRedirectUrl,
      leadId: lead.id,
    };
  }, { body: SubmitFormSchema });

export const formRoutesRaw = formRoutes;
