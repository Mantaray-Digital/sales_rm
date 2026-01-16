-- CreateEnum
CREATE TYPE "TriggerType" AS ENUM ('TIME_BASED', 'EVENT_BASED', 'KEYWORD');

-- AlterEnum
ALTER TYPE "ActivityType" ADD VALUE 'DEAL_REOPENED';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationType" ADD VALUE 'TASK_CREATED';
ALTER TYPE "NotificationType" ADD VALUE 'TASK_DUE_SOON';
ALTER TYPE "NotificationType" ADD VALUE 'TASK_ESCALATED';
ALTER TYPE "NotificationType" ADD VALUE 'MANAGER_ALERT';
ALTER TYPE "NotificationType" ADD VALUE 'DEAL_AT_RISK';

-- AlterTable
ALTER TABLE "activities" ADD COLUMN     "editedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "escalationLevel" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lastEscalatedAt" TIMESTAMP(3),
ADD COLUMN     "skippedReason" TEXT,
ADD COLUMN     "snoozedUntil" TIMESTAMP(3),
ADD COLUMN     "sourceId" TEXT,
ADD COLUMN     "sourceType" TEXT;

-- CreateTable
CREATE TABLE "task_templates" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "defaultPriority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "defaultDuration" INTEGER,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "task_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "playbooks" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "playbooks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "playbook_stage_configs" (
    "id" TEXT NOT NULL,
    "playbookId" TEXT NOT NULL,
    "dealStageId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,

    CONSTRAINT "playbook_stage_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "playbook_steps" (
    "id" TEXT NOT NULL,
    "stageConfigId" TEXT NOT NULL,
    "taskTemplateId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "dueDaysOffset" INTEGER NOT NULL,
    "relativeTo" TEXT NOT NULL DEFAULT 'STAGE_ENTRY',

    CONSTRAINT "playbook_steps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trigger_rules" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "triggerType" "TriggerType" NOT NULL,
    "conditions" JSONB NOT NULL,
    "taskTemplateId" TEXT NOT NULL,
    "priorityOverride" "Priority",
    "dueDaysOffset" INTEGER NOT NULL DEFAULT 1,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trigger_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "escalation_policies" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "thresholds" JSONB NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "escalation_policies_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "task_templates_organizationId_idx" ON "task_templates"("organizationId");

-- CreateIndex
CREATE INDEX "playbooks_organizationId_isActive_idx" ON "playbooks"("organizationId", "isActive");

-- CreateIndex
CREATE INDEX "playbook_stage_configs_playbookId_order_idx" ON "playbook_stage_configs"("playbookId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "playbook_stage_configs_playbookId_dealStageId_key" ON "playbook_stage_configs"("playbookId", "dealStageId");

-- CreateIndex
CREATE INDEX "playbook_steps_stageConfigId_order_idx" ON "playbook_steps"("stageConfigId", "order");

-- CreateIndex
CREATE INDEX "trigger_rules_organizationId_isEnabled_triggerType_idx" ON "trigger_rules"("organizationId", "isEnabled", "triggerType");

-- CreateIndex
CREATE INDEX "escalation_policies_organizationId_idx" ON "escalation_policies"("organizationId");

-- CreateIndex
CREATE UNIQUE INDEX "escalation_policies_organizationId_isDefault_key" ON "escalation_policies"("organizationId", "isDefault");

-- CreateIndex
CREATE INDEX "tasks_organizationId_sourceType_sourceId_idx" ON "tasks"("organizationId", "sourceType", "sourceId");

-- AddForeignKey
ALTER TABLE "task_templates" ADD CONSTRAINT "task_templates_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playbooks" ADD CONSTRAINT "playbooks_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playbook_stage_configs" ADD CONSTRAINT "playbook_stage_configs_playbookId_fkey" FOREIGN KEY ("playbookId") REFERENCES "playbooks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playbook_stage_configs" ADD CONSTRAINT "playbook_stage_configs_dealStageId_fkey" FOREIGN KEY ("dealStageId") REFERENCES "deal_stages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playbook_steps" ADD CONSTRAINT "playbook_steps_stageConfigId_fkey" FOREIGN KEY ("stageConfigId") REFERENCES "playbook_stage_configs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "playbook_steps" ADD CONSTRAINT "playbook_steps_taskTemplateId_fkey" FOREIGN KEY ("taskTemplateId") REFERENCES "task_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trigger_rules" ADD CONSTRAINT "trigger_rules_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trigger_rules" ADD CONSTRAINT "trigger_rules_taskTemplateId_fkey" FOREIGN KEY ("taskTemplateId") REFERENCES "task_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "escalation_policies" ADD CONSTRAINT "escalation_policies_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
