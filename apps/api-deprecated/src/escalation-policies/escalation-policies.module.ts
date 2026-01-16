import { Module } from '@nestjs/common';
import { EscalationPoliciesService } from './escalation-policies.service';
import { EscalationPoliciesController } from './escalation-policies.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [EscalationPoliciesController],
  providers: [EscalationPoliciesService],
  exports: [EscalationPoliciesService],
})
export class EscalationPoliciesModule {}
