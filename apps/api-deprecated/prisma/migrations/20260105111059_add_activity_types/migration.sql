-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ActivityType" ADD VALUE 'STAGE_CHANGE';
ALTER TYPE "ActivityType" ADD VALUE 'VALUE_CHANGE';
ALTER TYPE "ActivityType" ADD VALUE 'DEAL_WON';
ALTER TYPE "ActivityType" ADD VALUE 'DEAL_LOST';
ALTER TYPE "ActivityType" ADD VALUE 'DEAL_CREATED';
ALTER TYPE "ActivityType" ADD VALUE 'STATUS_CHANGE';
