# Operating Layer connector

Contract revision: `2026-08-01.v1`

SalesRM remains the system of record for deals, deal stages, leads, and
accounts. The connector is outbound-only in V1 and is scoped to the single
organization configured by `OPERATING_LAYER_ORGANIZATION_ID`.

## Delivery

Domain mutations insert a redacted event envelope into
`operatingLayerOutbox` in the same transaction as the source write. A scheduled
action signs and posts the committed envelope. Network failures and HTTP 5xx
responses retry with exponential backoff; HTTP 4xx responses become dead
letters immediately. Admins can inspect and retry dead letters through
`integrations/operatingLayerAdmin`.

The webhook request includes:

- `x-operating-layer-timestamp`: Unix seconds
- `x-operating-layer-signature`: lowercase SHA-256 HMAC of
  `<timestamp>.<raw-body>`

Supported events are `deal.upserted`, `deal.deleted`,
`pipeline.stage.updated`, `lead.upserted`, `lead.converted`, and
`account.updated`. Personal lead contact fields, account contact details,
notes, street addresses, IP addresses, and user agents are never included.

## Bounded exports

Authenticated GET routes expose a maximum of 100 objects per cursor page:

- `/integrations/operating-layer/export/deals`
- `/integrations/operating-layer/export/dealStages`
- `/integrations/operating-layer/export/leads`
- `/integrations/operating-layer/export/accounts`

Each request requires `Authorization: Bearer <OPERATING_LAYER_EXPORT_SECRET>`,
the configured `organizationId`, and optional `limit` and `cursor` query
parameters. Pages are ordered by `organizationId`, `updatedAt`, and Convex's
stable creation-time tie-breaker. The opaque cursor is persisted by Operating
Layer only after the complete page normalizes successfully.

The similarly authenticated `/integrations/operating-layer/health` route
reports source revision, newest available timestamps, connector configuration,
and bounded delivery counts.

## Reconciliation

Operating Layer compares open-deal counts, pipeline value, and won value per
currency. It does not coerce currencies or overwrite manually managed targets.
Unknown stages, duplicate source IDs, and invalid objects remain inspectable
reconciliation failures.
