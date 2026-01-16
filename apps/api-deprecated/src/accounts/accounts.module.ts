import { Module } from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { AccountsController } from './accounts.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { ApprovalRulesModule } from '../approval-rules/approval-rules.module';
import { PendingApprovalsModule } from '../pending-approvals/pending-approvals.module';

@Module({
  imports: [PrismaModule, ApprovalRulesModule, PendingApprovalsModule],
  controllers: [AccountsController],
  providers: [AccountsService],
  exports: [AccountsService],
})
export class AccountsModule {}
