export const OPERATING_LAYER_SOURCE_REVISION = "2026-08-01.v1";
export const OPERATING_LAYER_ENVELOPE_VERSION = "2026-08-01";
export const OPERATING_LAYER_MAX_PAGE_SIZE = 100;
export const OPERATING_LAYER_MAX_PAYLOAD_BYTES = 256 * 1024;
export const OPERATING_LAYER_MAX_DELIVERY_ATTEMPTS = 8;

export type OperatingLayerObjectType =
  | "deals"
  | "dealStages"
  | "leads"
  | "accounts";

export type OperatingLayerEventType =
  | "deal.upserted"
  | "deal.deleted"
  | "pipeline.stage.updated"
  | "lead.upserted"
  | "lead.converted"
  | "account.updated";

export interface OperatingLayerEnvelope {
  version: typeof OPERATING_LAYER_ENVELOPE_VERSION;
  eventId: string;
  source: "platoSalesTracker";
  type: OperatingLayerEventType;
  occurredAt: string;
  tenant: { organizationId: string };
  object: {
    type: OperatingLayerObjectType;
    id: string;
    updatedAt: number;
  };
  data: Record<string, unknown>;
}

export interface OperatingLayerSourceObject {
  eventType: OperatingLayerEventType;
  objectType: OperatingLayerObjectType;
  objectId: string;
  organizationId: string;
  updatedAt: number;
  data: Record<string, unknown>;
}

interface DealSourceRow {
  _id: string;
  organizationId: string;
  stageId: string;
  accountId?: string;
  contactId?: string;
  leadSourceId?: string;
  reasonId?: string;
  ownerId: string;
  name: string;
  value: number;
  currency: string;
  probability: number;
  weightedValue: number;
  expectedCloseDate?: number;
  actualCloseDate?: number;
  closedAt?: number;
  status: string;
  temperature: string;
  priority: string;
  lastActivityAt?: number;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

interface DealStageSourceRow {
  _id: string;
  organizationId: string;
  name: string;
  probability: number;
  order: number;
  color: string;
  isDefault: boolean;
  createdAt: number;
  updatedAt: number;
}

interface LeadSourceRow {
  _id: string;
  organizationId: string;
  listId?: string;
  stageId: string;
  ownerId?: string;
  leadSourceId?: string;
  score: number;
  status: string;
  temperature: string;
  priority: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmContent?: string;
  utmTerm?: string;
  referrer?: string;
  convertedAt?: number;
  convertedToContactId?: string;
  convertedToDealId?: string;
  lostReason?: string;
  lostAt?: number;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

interface AccountSourceRow {
  _id: string;
  organizationId: string;
  ownerId: string;
  name: string;
  industry?: string;
  addressCountry?: string;
  employeeCount?: number;
  annualRevenue?: number;
  healthScore?: number;
  healthScoreUpdatedAt?: number;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
}

export function clampExportLimit(requested: number): number {
  if (!Number.isFinite(requested)) return 50;
  return Math.max(1, Math.min(OPERATING_LAYER_MAX_PAGE_SIZE, Math.floor(requested)));
}

export function retryDelayMs(attempt: number): number {
  const normalizedAttempt = Math.max(1, Math.floor(attempt));
  return Math.min(60 * 60 * 1000, 15_000 * 2 ** (normalizedAttempt - 1));
}

export function classifyDeliveryFailure(status?: number): "retry" | "dead" {
  return status === undefined || status >= 500 ? "retry" : "dead";
}

export async function signOperatingLayerPayload(args: {
  secret: string;
  timestamp: string;
  body: string;
}): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(args.secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`${args.timestamp}.${args.body}`),
  );
  return Array.from(new Uint8Array(signature), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export function buildOperatingLayerEnvelope(
  source: OperatingLayerSourceObject,
): OperatingLayerEnvelope {
  return {
    version: OPERATING_LAYER_ENVELOPE_VERSION,
    eventId: `platoSalesTracker:${source.objectType}:${source.objectId}:${source.updatedAt}`,
    source: "platoSalesTracker",
    type: source.eventType,
    occurredAt: new Date(source.updatedAt).toISOString(),
    tenant: { organizationId: source.organizationId },
    object: {
      type: source.objectType,
      id: source.objectId,
      updatedAt: source.updatedAt,
    },
    data: source.data,
  };
}

export function serializeDeal(row: DealSourceRow): OperatingLayerSourceObject {
  return {
    eventType: row.deletedAt ? "deal.deleted" : "deal.upserted",
    objectType: "deals",
    objectId: String(row._id),
    organizationId: String(row.organizationId),
    updatedAt: row.updatedAt,
    data: {
      dealId: String(row._id),
      stageId: String(row.stageId),
      accountId: row.accountId ? String(row.accountId) : undefined,
      contactId: row.contactId ? String(row.contactId) : undefined,
      leadSourceId: row.leadSourceId ? String(row.leadSourceId) : undefined,
      reasonId: row.reasonId ? String(row.reasonId) : undefined,
      ownerId: String(row.ownerId),
      name: row.name,
      value: row.value,
      currency: row.currency,
      probability: row.probability,
      weightedValue: row.weightedValue,
      expectedCloseDate: row.expectedCloseDate,
      actualCloseDate: row.actualCloseDate,
      closedAt: row.closedAt,
      status: row.status,
      temperature: row.temperature,
      priority: row.priority,
      lastActivityAt: row.lastActivityAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt,
    },
  };
}

export function serializeDealStage(
  row: DealStageSourceRow,
): OperatingLayerSourceObject {
  return {
    eventType: "pipeline.stage.updated",
    objectType: "dealStages",
    objectId: String(row._id),
    organizationId: String(row.organizationId),
    updatedAt: row.updatedAt,
    data: {
      stageId: String(row._id),
      name: row.name,
      probability: row.probability,
      order: row.order,
      color: row.color,
      isDefault: row.isDefault,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    },
  };
}

export function serializeLead(row: LeadSourceRow): OperatingLayerSourceObject {
  return {
    eventType: row.status === "CONVERTED" ? "lead.converted" : "lead.upserted",
    objectType: "leads",
    objectId: String(row._id),
    organizationId: String(row.organizationId),
    updatedAt: row.updatedAt,
    data: {
      leadId: String(row._id),
      listId: row.listId ? String(row.listId) : undefined,
      stageId: String(row.stageId),
      ownerId: row.ownerId ? String(row.ownerId) : undefined,
      leadSourceId: row.leadSourceId ? String(row.leadSourceId) : undefined,
      score: row.score,
      status: row.status,
      temperature: row.temperature,
      priority: row.priority,
      utmSource: row.utmSource,
      utmMedium: row.utmMedium,
      utmCampaign: row.utmCampaign,
      utmContent: row.utmContent,
      utmTerm: row.utmTerm,
      referrer: row.referrer,
      convertedAt: row.convertedAt,
      convertedToContactId: row.convertedToContactId
        ? String(row.convertedToContactId)
        : undefined,
      convertedToDealId: row.convertedToDealId
        ? String(row.convertedToDealId)
        : undefined,
      lostReason: row.lostReason,
      lostAt: row.lostAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt,
    },
  };
}

export function serializeAccount(
  row: AccountSourceRow,
): OperatingLayerSourceObject {
  return {
    eventType: "account.updated",
    objectType: "accounts",
    objectId: String(row._id),
    organizationId: String(row.organizationId),
    updatedAt: row.updatedAt,
    data: {
      accountId: String(row._id),
      ownerId: String(row.ownerId),
      name: row.name,
      industry: row.industry,
      country: row.addressCountry,
      employeeCount: row.employeeCount,
      annualRevenue: row.annualRevenue,
      healthScore: row.healthScore,
      healthScoreUpdatedAt: row.healthScoreUpdatedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt,
    },
  };
}
