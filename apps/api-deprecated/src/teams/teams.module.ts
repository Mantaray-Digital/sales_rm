import { Module } from '@nestjs/common';
import { TeamsService } from './teams.service';
import { TeamsController, InvitationsPublicController } from './teams.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [TeamsController, InvitationsPublicController],
  providers: [TeamsService],
  exports: [TeamsService],
})
export class TeamsModule {}
