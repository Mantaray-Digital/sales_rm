import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  buildOperatingLayerEnvelope,
  clampExportLimit,
  classifyDeliveryFailure,
  serializeAccount,
  serializeDeal,
  serializeLead,
  signOperatingLayerPayload,
} from "../operatingLayerShared";

describe("Operating Layer connector contract", () => {
  it("clamps export pages and retries only transport or server failures", () => {
    expect(clampExportLimit(Number.NaN)).toBe(50);
    expect(clampExportLimit(0)).toBe(1);
    expect(clampExportLimit(500)).toBe(100);
    expect(classifyDeliveryFailure()).toBe("retry");
    expect(classifyDeliveryFailure(503)).toBe("retry");
    expect(classifyDeliveryFailure(422)).toBe("dead");
  });

  it("signs the timestamp and raw body with SHA-256 HMAC", async () => {
    const secret = "test-secret";
    const timestamp = "1785542400";
    const body = '{"eventId":"evt_1"}';
    const expected = createHmac("sha256", secret)
      .update(`${timestamp}.${body}`)
      .digest("hex");

    await expect(
      signOperatingLayerPayload({ secret, timestamp, body }),
    ).resolves.toBe(expected);
  });

  it("redacts personal lead fields from event payloads", () => {
    const privateLead = {
      _id: "lead_1",
      organizationId: "org_1",
      stageId: "lead_stage_1",
      ownerId: "user_1",
      score: 72,
      status: "ACTIVE",
      temperature: "WARM",
      priority: "HIGH",
      utmSource: "search",
      createdAt: 100,
      updatedAt: 200,
      firstName: "Private",
      lastName: "Person",
      email: "private@example.com",
      phone: "+201000000000",
      ipAddress: "127.0.0.1",
      userAgent: "private-agent",
      notes: "private notes",
    };
    const source = serializeLead(privateLead);

    expect(source.eventType).toBe("lead.upserted");
    expect(source.data).toMatchObject({
      leadId: "lead_1",
      stageId: "lead_stage_1",
      score: 72,
      utmSource: "search",
    });
    for (const forbidden of [
      "firstName",
      "lastName",
      "email",
      "phone",
      "ipAddress",
      "userAgent",
      "notes",
    ]) {
      expect(source.data).not.toHaveProperty(forbidden);
    }
  });

  it("redacts account contact details and deal notes", () => {
    const privateAccount = {
      _id: "account_1",
      organizationId: "org_1",
      ownerId: "user_1",
      name: "Acme",
      industry: "Hospitality",
      addressCountry: "AE",
      annualRevenue: 1_000_000,
      createdAt: 100,
      updatedAt: 200,
      phone: "+971500000000",
      website: "https://private.example",
      addressStreet: "Private street",
      notes: "private notes",
    };
    const privateDeal = {
      _id: "deal_1",
      organizationId: "org_1",
      stageId: "stage_1",
      ownerId: "user_1",
      name: "Expansion",
      value: 20_000,
      currency: "AED",
      probability: 50,
      weightedValue: 10_000,
      status: "OPEN",
      temperature: "HOT",
      priority: "HIGH",
      createdAt: 100,
      updatedAt: 200,
      description: "private description",
      notes: "private notes",
    };
    const account = serializeAccount(privateAccount);
    const deal = serializeDeal(privateDeal);

    expect(account.data).toMatchObject({ name: "Acme", country: "AE" });
    expect(account.data).not.toHaveProperty("phone");
    expect(account.data).not.toHaveProperty("website");
    expect(account.data).not.toHaveProperty("addressStreet");
    expect(account.data).not.toHaveProperty("notes");
    expect(deal.data).not.toHaveProperty("description");
    expect(deal.data).not.toHaveProperty("notes");
  });

  it("builds the shared Sales Tracker envelope", () => {
    const envelope = buildOperatingLayerEnvelope({
      eventType: "deal.upserted",
      objectType: "deals",
      objectId: "deal_1",
      organizationId: "org_1",
      updatedAt: 200,
      data: { value: 100 },
    });

    expect(envelope).toMatchObject({
      version: "2026-08-01",
      source: "platoSalesTracker",
      type: "deal.upserted",
      eventId: "platoSalesTracker:deals:deal_1:200",
      tenant: { organizationId: "org_1" },
      object: { type: "deals", id: "deal_1", updatedAt: 200 },
    });
  });
});
