import { Module, forwardRef } from '@nestjs/common';
import { PendingApprovalsService } from './pending-approvals.service';
import { PendingApprovalsController } from './pending-approvals.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ApprovalRulesModule } from '../approval-rules/approval-rules.module';

@Module({
  imports: [
    PrismaModule,
    NotificationsModule,
    forwardRef(() => ApprovalRulesModule),
  ],
  controllers: [PendingApprovalsController],
  providers: [PendingApprovalsService],
  exports: [PendingApprovalsService],
})
export class PendingApprovalsModule {}
