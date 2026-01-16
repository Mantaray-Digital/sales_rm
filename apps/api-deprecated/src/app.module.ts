import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './health/health.module';
import { AuthModule } from './auth/auth.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ContactsModule } from './contacts/contacts.module';
import { AccountsModule } from './accounts/accounts.module';
import { TagsModule } from './tags/tags.module';
import { DealsModule } from './deals/deals.module';
import { ActivitiesModule } from './activities/activities.module';
import { TaskTemplatesModule } from './task-templates/task-templates.module';
import { PlaybooksModule } from './playbooks/playbooks.module';
import { TriggerRulesModule } from './trigger-rules/trigger-rules.module';
import { EscalationPoliciesModule } from './escalation-policies/escalation-policies.module';
import { AutomationModule } from './automation/automation.module';
import { NotificationsModule } from './notifications/notifications.module';
import { SchedulerModule } from './scheduler/scheduler.module';
import { ApprovalRulesModule } from './approval-rules/approval-rules.module';
import { PendingApprovalsModule } from './pending-approvals/pending-approvals.module';
import { TeamActivityModule } from './team-activity/team-activity.module';
import { TeamsModule } from './teams/teams.module';
import { PermissionsModule } from './permissions';
import { RolesModule } from './roles';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    HealthModule,
    PermissionsModule,
    AuthModule,
    DashboardModule,
    ContactsModule,
    AccountsModule,
    TagsModule,
    DealsModule,
    ActivitiesModule,
    TaskTemplatesModule,
    PlaybooksModule,
    TriggerRulesModule,
    EscalationPoliciesModule,
    AutomationModule,
    NotificationsModule,
    SchedulerModule,
    ApprovalRulesModule,
    PendingApprovalsModule,
    TeamActivityModule,
    TeamsModule,
    RolesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
