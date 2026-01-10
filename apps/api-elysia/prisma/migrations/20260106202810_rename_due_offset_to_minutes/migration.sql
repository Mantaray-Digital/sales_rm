-- Rename dueDaysOffset to dueOffsetMinutes and convert days to minutes

-- PlaybookStep: Add new column, copy data (converting days to minutes), drop old column
ALTER TABLE "playbook_steps" ADD COLUMN "dueOffsetMinutes" INTEGER;
UPDATE "playbook_steps" SET "dueOffsetMinutes" = "dueDaysOffset" * 60;
ALTER TABLE "playbook_steps" ALTER COLUMN "dueOffsetMinutes" SET NOT NULL;
ALTER TABLE "playbook_steps" DROP COLUMN "dueDaysOffset";

-- TriggerRule: Add new column, copy data (converting days to minutes), drop old column
ALTER TABLE "trigger_rules" ADD COLUMN "dueOffsetMinutes" INTEGER;
UPDATE "trigger_rules" SET "dueOffsetMinutes" = "dueDaysOffset" * 60;
ALTER TABLE "trigger_rules" ALTER COLUMN "dueOffsetMinutes" SET NOT NULL;
ALTER TABLE "trigger_rules" ALTER COLUMN "dueOffsetMinutes" SET DEFAULT 60;
ALTER TABLE "trigger_rules" DROP COLUMN "dueDaysOffset";
