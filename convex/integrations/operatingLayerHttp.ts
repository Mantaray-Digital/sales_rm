import { makeFunctionReference, type PaginationOptions } from "convex/server";
import type { Id } from "../_generated/dataModel";
import type { ActionCtx } from "../_generated/server";
import {
  clampExportLimit,
  type OperatingLayerObjectType,
  type OperatingLayerSourceObject,
} from "./operatingLayerShared";

interface ExportResult {
  items: OperatingLayerSourceObject[];
  nextCursor: string | null;
  hasMore: boolean;
  sourceRevision: string;
}

interface HealthSnapshot {
  enabled: boolean;
  sourceRevision: string;
  organizationId: string;
  newestAvailable: Record<string, { updatedAt: number } | null>;
  delivery: {
    lastDeliveredAt: number | null;
    pending: number;
    delivering: number;
    failed: number;
    dead: number;
    sampleWindow: number;
  };
}

const exportPageRef = makeFunctionReference<
  "query",
  {
    objectType: OperatingLayerObjectType;
    organizationId: Id<"organizations">;
    paginationOpts: PaginationOptions;
  },
  ExportResult
>("integrations/operatingLayer:exportPage");

const healthSnapshotRef = makeFunctionReference<
  "query",
  { organizationId: Id<"organizations"> },
  HealthSnapshot
>("integrations/operatingLayer:healthSnapshot");

const EXPORT_OBJECT_TYPES = new Set<OperatingLayerObjectType>([
  "deals",
  "dealStages",
  "leads",
  "accounts",
]);

function json(body: object, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function timingSafeEqual(left: string, right: string): boolean {
  let mismatch = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    mismatch |= (left.charCodeAt(index) || 0) ^ (right.charCodeAt(index) || 0);
  }
  return mismatch === 0;
}

function isAuthorized(request: Request): boolean {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return false;
  const supplied = header.slice("Bearer ".length).trim();
  if (!supplied) return false;
  const accepted = [
    process.env.OPERATING_LAYER_EXPORT_SECRET,
    process.env.OPERATING_LAYER_EXPORT_SECRET_PREVIOUS,
  ].flatMap((secret) => (secret?.trim() ? [secret.trim()] : []));
  return accepted.some((secret) => timingSafeEqual(supplied, secret));
}

function requestOrganizationId(url: URL): Id<"organizations"> | null {
  const organizationId = url.searchParams.get("organizationId")?.trim();
  const configured = process.env.OPERATING_LAYER_ORGANIZATION_ID?.trim();
  if (!organizationId || !configured || organizationId !== configured) return null;
  return organizationId as Id<"organizations">;
}

function isExportObjectType(value: string | undefined): value is OperatingLayerObjectType {
  return Boolean(value && EXPORT_OBJECT_TYPES.has(value as OperatingLayerObjectType));
}

export async function handleOperatingLayerExport(
  ctx: ActionCtx,
  request: Request,
): Promise<Response> {
  if (!isAuthorized(request)) {
    return json({ error: "Export authorization failed" }, 401);
  }
  const url = new URL(request.url);
  const objectType = url.pathname.split("/").filter(Boolean).at(-1);
  if (!isExportObjectType(objectType)) {
    return json({ error: "Unsupported export object type" }, 404);
  }
  const organizationId = requestOrganizationId(url);
  if (!organizationId) return json({ error: "Export tenant is not configured" }, 401);

  const limit = clampExportLimit(Number(url.searchParams.get("limit") ?? 50));
  const cursor = url.searchParams.get("cursor");
  try {
    const result = await ctx.runQuery(exportPageRef, {
      objectType,
      organizationId,
      paginationOpts: { numItems: limit, cursor },
    });
    return json(result);
  } catch (error) {
    console.error("[Operating Layer export] rejected", String(error));
    return json({ error: "Export request is invalid" }, 400);
  }
}

export async function handleOperatingLayerHealth(
  ctx: ActionCtx,
  request: Request,
): Promise<Response> {
  if (!isAuthorized(request)) {
    return json({ error: "Health authorization failed" }, 401);
  }
  const url = new URL(request.url);
  const organizationId = requestOrganizationId(url);
  if (!organizationId) return json({ error: "Health tenant is not configured" }, 401);

  try {
    const result = await ctx.runQuery(healthSnapshotRef, { organizationId });
    return json({
      ...result,
      configuration: {
        webhookConfigured: Boolean(
          process.env.OPERATING_LAYER_WEBHOOK_URL?.trim() &&
            process.env.OPERATING_LAYER_WEBHOOK_SECRET?.trim(),
        ),
        exportSecretRotationReady: Boolean(
          process.env.OPERATING_LAYER_EXPORT_SECRET_PREVIOUS?.trim(),
        ),
      },
    });
  } catch (error) {
    console.error("[Operating Layer health] rejected", String(error));
    return json({ error: "Health request is invalid" }, 400);
  }
}
