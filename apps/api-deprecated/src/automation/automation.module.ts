import { Module } from '@nestjs/common';
import { TriggerService } from './trigger.service';
import { TaskAutomationService } from './task-automation.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [TriggerService, TaskAutomationService],
  exports: [TriggerService, TaskAutomationService],
})
export class AutomationModule {}
