import { Module, forwardRef } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { ActivitiesController } from './activities.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { ApprovalRulesModule } from '../approval-rules/approval-rules.module';
import { PendingApprovalsModule } from '../pending-approvals/pending-approvals.module';

@Module({
  imports: [
    PrismaModule,
    forwardRef(() => ApprovalRulesModule),
    forwardRef(() => PendingApprovalsModule),
  ],
  controllers: [ActivitiesController],
  providers: [ActivitiesService],
  exports: [ActivitiesService],
})
export class ActivitiesModule {}
