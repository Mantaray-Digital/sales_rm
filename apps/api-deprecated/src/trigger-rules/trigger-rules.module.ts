import { Module } from '@nestjs/common';
import { TriggerRulesService } from './trigger-rules.service';
import { TriggerRulesController } from './trigger-rules.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [TriggerRulesController],
  providers: [TriggerRulesService],
  exports: [TriggerRulesService],
})
export class TriggerRulesModule {}
