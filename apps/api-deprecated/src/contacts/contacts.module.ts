import { Module } from '@nestjs/common';
import { ContactsService } from './contacts.service';
import { ContactsImportService } from './contacts-import.service';
import { ContactsController } from './contacts.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { ApprovalRulesModule } from '../approval-rules/approval-rules.module';
import { PendingApprovalsModule } from '../pending-approvals/pending-approvals.module';

@Module({
  imports: [PrismaModule, ApprovalRulesModule, PendingApprovalsModule],
  controllers: [ContactsController],
  providers: [ContactsService, ContactsImportService],
  exports: [ContactsService],
})
export class ContactsModule {}
