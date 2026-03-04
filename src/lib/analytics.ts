import posthog from 'posthog-js';

type EventProperties = Record<string, string | number | boolean | null | undefined>;

export const analytics = {
  identify: (userId: string, properties?: EventProperties) => {
    if (typeof window === 'undefined') return;
    posthog.identify(userId, properties);
  },

  reset: () => {
    if (typeof window === 'undefined') return;
    posthog.reset();
  },

  track: (event: string, properties?: EventProperties) => {
    if (typeof window === 'undefined') return;
    posthog.capture(event, properties);
  },

  trackError: (error: Error | string, context?: EventProperties) => {
    if (typeof window === 'undefined') return;
    const errorMessage = error instanceof Error ? error.message : error;
    const errorStack = error instanceof Error ? error.stack : undefined;
    posthog.capture('error_occurred', {
      error_message: errorMessage,
      error_stack: errorStack,
      ...context,
    });
  },

  auth: {
    signupStarted: () => analytics.track('signup_started'),
    signupCompleted: (userId: string, orgName?: string) => {
      analytics.identify(userId);
      analytics.track('signup_completed', { organization_name: orgName });
    },
    signupFailed: (error: string) => analytics.trackError(error, { action: 'signup' }),

    loginStarted: () => analytics.track('login_started'),
    loginCompleted: (userId: string) => {
      analytics.identify(userId);
      analytics.track('login_completed');
    },
    loginFailed: (error: string) => analytics.trackError(error, { action: 'login' }),

    logout: () => {
      analytics.track('logout');
      analytics.reset();
    },

    passwordResetRequested: () => analytics.track('password_reset_requested'),
    passwordResetCompleted: () => analytics.track('password_reset_completed'),
    passwordResetFailed: (error: string) => analytics.trackError(error, { action: 'password_reset' }),
  },

  contacts: {
    viewed: (contactId: string) => analytics.track('contact_viewed', { contact_id: contactId }),
    created: (contactId: string, status?: string) => analytics.track('contact_created', { contact_id: contactId, status }),
    updated: (contactId: string) => analytics.track('contact_updated', { contact_id: contactId }),
    deleted: (contactId: string) => analytics.track('contact_deleted', { contact_id: contactId }),
    bulkDeleted: (count: number) => analytics.track('contacts_bulk_deleted', { count }),
    imported: (total: number, success: number, failed: number) => 
      analytics.track('contacts_imported', { total, success, failed }),
    importFailed: (error: string) => analytics.trackError(error, { action: 'contact_import' }),
    createFailed: (error: string) => analytics.trackError(error, { action: 'contact_create' }),
    updateFailed: (error: string) => analytics.trackError(error, { action: 'contact_update' }),
  },

  deals: {
    viewed: (dealId: string) => analytics.track('deal_viewed', { deal_id: dealId }),
    created: (dealId: string, value: number, stageName?: string) => 
      analytics.track('deal_created', { deal_id: dealId, value, stage: stageName }),
    updated: (dealId: string) => analytics.track('deal_updated', { deal_id: dealId }),
    deleted: (dealId: string) => analytics.track('deal_deleted', { deal_id: dealId }),
    stageMoved: (dealId: string, fromStage: string, toStage: string) => 
      analytics.track('deal_stage_moved', { deal_id: dealId, from_stage: fromStage, to_stage: toStage }),
    won: (dealId: string, value: number) => analytics.track('deal_won', { deal_id: dealId, value }),
    lost: (dealId: string, value: number, reason?: string) => 
      analytics.track('deal_lost', { deal_id: dealId, value, reason }),
    reopened: (dealId: string) => analytics.track('deal_reopened', { deal_id: dealId }),
    createFailed: (error: string) => analytics.trackError(error, { action: 'deal_create' }),
    updateFailed: (error: string) => analytics.trackError(error, { action: 'deal_update' }),
  },

  accounts: {
    viewed: (accountId: string) => analytics.track('account_viewed', { account_id: accountId }),
    created: (accountId: string, industry?: string) => 
      analytics.track('account_created', { account_id: accountId, industry }),
    updated: (accountId: string) => analytics.track('account_updated', { account_id: accountId }),
    deleted: (accountId: string) => analytics.track('account_deleted', { account_id: accountId }),
    createFailed: (error: string) => analytics.trackError(error, { action: 'account_create' }),
  },

  tasks: {
    created: (taskId: string, priority?: string) => 
      analytics.track('task_created', { task_id: taskId, priority }),
    completed: (taskId: string) => analytics.track('task_completed', { task_id: taskId }),
    deleted: (taskId: string) => analytics.track('task_deleted', { task_id: taskId }),
    createFailed: (error: string) => analytics.trackError(error, { action: 'task_create' }),
  },

  activities: {
    logged: (activityId: string, type: string) => 
      analytics.track('activity_logged', { activity_id: activityId, type }),
    logFailed: (error: string, type: string) => 
      analytics.trackError(error, { action: 'activity_log', activity_type: type }),
  },

  leads: {
    created: (leadId: string, source?: string) => 
      analytics.track('lead_created', { lead_id: leadId, source }),
    converted: (leadId: string, convertedTo: 'contact' | 'deal') => 
      analytics.track('lead_converted', { lead_id: leadId, converted_to: convertedTo }),
    snoozed: (leadId: string) => analytics.track('lead_snoozed', { lead_id: leadId }),
    lost: (leadId: string) => analytics.track('lead_lost', { lead_id: leadId }),
    createFailed: (error: string) => analytics.trackError(error, { action: 'lead_create' }),
  },

  forms: {
    created: (formId: string) => analytics.track('form_created', { form_id: formId }),
    published: (formId: string) => analytics.track('form_published', { form_id: formId }),
    submitted: (formId: string) => analytics.track('form_submitted', { form_id: formId }),
  },

  pipeline: {
    stageCreated: (stageId: string) => analytics.track('pipeline_stage_created', { stage_id: stageId }),
    stageUpdated: (stageId: string) => analytics.track('pipeline_stage_updated', { stage_id: stageId }),
    stageDeleted: (stageId: string) => analytics.track('pipeline_stage_deleted', { stage_id: stageId }),
    stagesReordered: () => analytics.track('pipeline_stages_reordered'),
  },

  search: {
    performed: (query: string, resultCount: number, entity: string) => 
      analytics.track('search_performed', { query_length: query.length, result_count: resultCount, entity }),
  },

  filters: {
    applied: (entity: string, filterType: string) => 
      analytics.track('filter_applied', { entity, filter_type: filterType }),
  },

  export: {
    started: (entity: string, format: string) => 
      analytics.track('export_started', { entity, format }),
    completed: (entity: string, format: string, count: number) => 
      analytics.track('export_completed', { entity, format, count }),
    failed: (entity: string, error: string) => 
      analytics.trackError(error, { action: 'export', entity }),
  },
};
