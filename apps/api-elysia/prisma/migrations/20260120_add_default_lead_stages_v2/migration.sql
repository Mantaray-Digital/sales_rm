INSERT INTO "lead_stages" (id, "organizationId", "name", "description", "order", "color", "isDefault", "isConvertible", "createdAt", "updatedAt")
SELECT
  gen_random_uuid() as id,
  o.id as "organizationId",
  stage.name,
  stage.description,
  stage."order",
  stage.color,
  stage."isDefault",
  stage."isConvertible",
  CURRENT_TIMESTAMP as "createdAt",
  CURRENT_TIMESTAMP as "updatedAt"
FROM "organizations" o
CROSS JOIN (VALUES
  ('New', 'Fresh leads that need initial contact', 0, '#6b7280', true, false),
  ('Contacted', 'Leads that have been reached out to', 1, '#3b82f6', false, false),
  ('Qualified', 'Leads that meet qualification criteria', 2, '#8b5cf6', false, false),
  ('Nurturing', 'Leads in nurturing sequences', 3, '#f59e0b', false, false),
  ('Opportunity', 'Ready to convert to deal', 4, '#10b981', false, true),
  ('Lost', 'Leads that did not convert', 5, '#ef4444', false, false)
) AS stage(name, description, "order", color, "isDefault", "isConvertible")
WHERE NOT EXISTS (
  SELECT 1 FROM "lead_stages" ls
  WHERE ls."organizationId" = o.id
);
