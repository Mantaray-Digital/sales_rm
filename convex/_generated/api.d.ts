/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as accounts_mutations from "../accounts/mutations.js";
import type * as accounts_queries from "../accounts/queries.js";
import type * as actions_email from "../actions/email.js";
import type * as activities_mutations from "../activities/mutations.js";
import type * as activities_queries from "../activities/queries.js";
import type * as analytics_queries from "../analytics/queries.js";
import type * as auth from "../auth.js";
import type * as auth_mutations from "../auth/mutations.js";
import type * as auth_queries from "../auth/queries.js";
import type * as billing_checkout from "../billing/checkout.js";
import type * as billing_features from "../billing/features.js";
import type * as billing_helpers from "../billing/helpers.js";
import type * as billing_limits from "../billing/limits.js";
import type * as billing_planLimits from "../billing/planLimits.js";
import type * as billing_subscriptions from "../billing/subscriptions.js";
import type * as billing_webhookHandler from "../billing/webhookHandler.js";
import type * as billing_webhooks from "../billing/webhooks.js";
import type * as contacts_mutations from "../contacts/mutations.js";
import type * as contacts_queries from "../contacts/queries.js";
import type * as dashboard_queries from "../dashboard/queries.js";
import type * as dealReasons_mutations from "../dealReasons/mutations.js";
import type * as dealReasons_queries from "../dealReasons/queries.js";
import type * as dealStages_mutations from "../dealStages/mutations.js";
import type * as dealStages_queries from "../dealStages/queries.js";
import type * as deals_mutations from "../deals/mutations.js";
import type * as deals_queries from "../deals/queries.js";
import type * as emailSequences_mutations from "../emailSequences/mutations.js";
import type * as emailSequences_queries from "../emailSequences/queries.js";
import type * as emailTemplates_mutations from "../emailTemplates/mutations.js";
import type * as emailTemplates_queries from "../emailTemplates/queries.js";
import type * as forms_mutations from "../forms/mutations.js";
import type * as forms_queries from "../forms/queries.js";
import type * as http from "../http.js";
import type * as integrations_operatingLayer from "../integrations/operatingLayer.js";
import type * as integrations_operatingLayerAdmin from "../integrations/operatingLayerAdmin.js";
import type * as integrations_operatingLayerDelivery from "../integrations/operatingLayerDelivery.js";
import type * as integrations_operatingLayerHttp from "../integrations/operatingLayerHttp.js";
import type * as integrations_operatingLayerShared from "../integrations/operatingLayerShared.js";
import type * as invitations_mutations from "../invitations/mutations.js";
import type * as jobs_cleanup from "../jobs/cleanup.js";
import type * as jobs_crons from "../jobs/crons.js";
import type * as jobs_sequences from "../jobs/sequences.js";
import type * as jobs_tasks from "../jobs/tasks.js";
import type * as leadLists_mutations from "../leadLists/mutations.js";
import type * as leadLists_queries from "../leadLists/queries.js";
import type * as leadStages_mutations from "../leadStages/mutations.js";
import type * as leadStages_queries from "../leadStages/queries.js";
import type * as leads_mutations from "../leads/mutations.js";
import type * as leads_queries from "../leads/queries.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_permissions from "../lib/permissions.js";
import type * as lib_rateLimiter from "../lib/rateLimiter.js";
import type * as lib_rbac from "../lib/rbac.js";
import type * as lib_utils from "../lib/utils.js";
import type * as migrations_addIsLockedToOrg from "../migrations/addIsLockedToOrg.js";
import type * as notifications_mutations from "../notifications/mutations.js";
import type * as notifications_queries from "../notifications/queries.js";
import type * as organization_mutations from "../organization/mutations.js";
import type * as organization_queries from "../organization/queries.js";
import type * as roles_mutations from "../roles/mutations.js";
import type * as roles_queries from "../roles/queries.js";
import type * as seed from "../seed.js";
import type * as tags_mutations from "../tags/mutations.js";
import type * as tags_queries from "../tags/queries.js";
import type * as tasks_mutations from "../tasks/mutations.js";
import type * as tasks_queries from "../tasks/queries.js";
import type * as teams_mutations from "../teams/mutations.js";
import type * as teams_queries from "../teams/queries.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "accounts/mutations": typeof accounts_mutations;
  "accounts/queries": typeof accounts_queries;
  "actions/email": typeof actions_email;
  "activities/mutations": typeof activities_mutations;
  "activities/queries": typeof activities_queries;
  "analytics/queries": typeof analytics_queries;
  auth: typeof auth;
  "auth/mutations": typeof auth_mutations;
  "auth/queries": typeof auth_queries;
  "billing/checkout": typeof billing_checkout;
  "billing/features": typeof billing_features;
  "billing/helpers": typeof billing_helpers;
  "billing/limits": typeof billing_limits;
  "billing/planLimits": typeof billing_planLimits;
  "billing/subscriptions": typeof billing_subscriptions;
  "billing/webhookHandler": typeof billing_webhookHandler;
  "billing/webhooks": typeof billing_webhooks;
  "contacts/mutations": typeof contacts_mutations;
  "contacts/queries": typeof contacts_queries;
  "dashboard/queries": typeof dashboard_queries;
  "dealReasons/mutations": typeof dealReasons_mutations;
  "dealReasons/queries": typeof dealReasons_queries;
  "dealStages/mutations": typeof dealStages_mutations;
  "dealStages/queries": typeof dealStages_queries;
  "deals/mutations": typeof deals_mutations;
  "deals/queries": typeof deals_queries;
  "emailSequences/mutations": typeof emailSequences_mutations;
  "emailSequences/queries": typeof emailSequences_queries;
  "emailTemplates/mutations": typeof emailTemplates_mutations;
  "emailTemplates/queries": typeof emailTemplates_queries;
  "forms/mutations": typeof forms_mutations;
  "forms/queries": typeof forms_queries;
  http: typeof http;
  "integrations/operatingLayer": typeof integrations_operatingLayer;
  "integrations/operatingLayerAdmin": typeof integrations_operatingLayerAdmin;
  "integrations/operatingLayerDelivery": typeof integrations_operatingLayerDelivery;
  "integrations/operatingLayerHttp": typeof integrations_operatingLayerHttp;
  "integrations/operatingLayerShared": typeof integrations_operatingLayerShared;
  "invitations/mutations": typeof invitations_mutations;
  "jobs/cleanup": typeof jobs_cleanup;
  "jobs/crons": typeof jobs_crons;
  "jobs/sequences": typeof jobs_sequences;
  "jobs/tasks": typeof jobs_tasks;
  "leadLists/mutations": typeof leadLists_mutations;
  "leadLists/queries": typeof leadLists_queries;
  "leadStages/mutations": typeof leadStages_mutations;
  "leadStages/queries": typeof leadStages_queries;
  "leads/mutations": typeof leads_mutations;
  "leads/queries": typeof leads_queries;
  "lib/auth": typeof lib_auth;
  "lib/permissions": typeof lib_permissions;
  "lib/rateLimiter": typeof lib_rateLimiter;
  "lib/rbac": typeof lib_rbac;
  "lib/utils": typeof lib_utils;
  "migrations/addIsLockedToOrg": typeof migrations_addIsLockedToOrg;
  "notifications/mutations": typeof notifications_mutations;
  "notifications/queries": typeof notifications_queries;
  "organization/mutations": typeof organization_mutations;
  "organization/queries": typeof organization_queries;
  "roles/mutations": typeof roles_mutations;
  "roles/queries": typeof roles_queries;
  seed: typeof seed;
  "tags/mutations": typeof tags_mutations;
  "tags/queries": typeof tags_queries;
  "tasks/mutations": typeof tasks_mutations;
  "tasks/queries": typeof tasks_queries;
  "teams/mutations": typeof teams_mutations;
  "teams/queries": typeof teams_queries;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: {
    lib: {
      checkRateLimit: FunctionReference<
        "query",
        "internal",
        {
          config:
            | {
                capacity?: number;
                kind: "token bucket";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: null;
              }
            | {
                capacity?: number;
                kind: "fixed window";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: number;
              };
          count?: number;
          key?: string;
          name: string;
          reserve?: boolean;
          throws?: boolean;
        },
        { ok: true; retryAfter?: number } | { ok: false; retryAfter: number }
      >;
      clearAll: FunctionReference<
        "mutation",
        "internal",
        { before?: number },
        null
      >;
      getServerTime: FunctionReference<"mutation", "internal", {}, number>;
      getValue: FunctionReference<
        "query",
        "internal",
        {
          config:
            | {
                capacity?: number;
                kind: "token bucket";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: null;
              }
            | {
                capacity?: number;
                kind: "fixed window";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: number;
              };
          key?: string;
          name: string;
          sampleShards?: number;
        },
        {
          config:
            | {
                capacity?: number;
                kind: "token bucket";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: null;
              }
            | {
                capacity?: number;
                kind: "fixed window";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: number;
              };
          shard: number;
          ts: number;
          value: number;
        }
      >;
      rateLimit: FunctionReference<
        "mutation",
        "internal",
        {
          config:
            | {
                capacity?: number;
                kind: "token bucket";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: null;
              }
            | {
                capacity?: number;
                kind: "fixed window";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: number;
              };
          count?: number;
          key?: string;
          name: string;
          reserve?: boolean;
          throws?: boolean;
        },
        { ok: true; retryAfter?: number } | { ok: false; retryAfter: number }
      >;
      resetRateLimit: FunctionReference<
        "mutation",
        "internal",
        { key?: string; name: string },
        null
      >;
    };
    time: {
      getServerTime: FunctionReference<"mutation", "internal", {}, number>;
    };
  };
};
