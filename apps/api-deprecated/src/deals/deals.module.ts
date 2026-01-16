import { Module } from '@nestjs/common';
import { DealsService } from './deals.service';
import { DealsController } from './deals.controller';
import { DealStagesService } from './deal-stages.service';
import { DealStagesController } from './deal-stages.controller';
import { ReasonsService } from './reasons.service';
import { ReasonsController } from './reasons.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { ActivitiesModule } from '../activities/activities.module';
import { ApprovalRulesModule } from '../approval-rules/approval-rules.module';
import { PendingApprovalsModule } from '../pending-approvals/pending-approvals.module';

@Module({
  imports: [PrismaModule, ActivitiesModule, ApprovalRulesModule, PendingApprovalsModule],
  controllers: [DealsController, DealStagesController, ReasonsController],
  providers: [DealsService, DealStagesService, ReasonsService],
  exports: [DealsService, DealStagesService, ReasonsService],
})
export class DealsModule {}
