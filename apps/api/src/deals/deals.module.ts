import { Module } from '@nestjs/common';
import { DealsService } from './deals.service';
import { DealsController } from './deals.controller';
import { DealStagesService } from './deal-stages.service';
import { DealStagesController } from './deal-stages.controller';
import { ReasonsService } from './reasons.service';
import { ReasonsController } from './reasons.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { ActivitiesModule } from '../activities/activities.module';

@Module({
  imports: [PrismaModule, ActivitiesModule],
  controllers: [DealsController, DealStagesController, ReasonsController],
  providers: [DealsService, DealStagesService, ReasonsService],
  exports: [DealsService, DealStagesService, ReasonsService],
})
export class DealsModule {}
