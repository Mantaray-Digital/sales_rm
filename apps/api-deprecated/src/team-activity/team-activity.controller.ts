import {
  Controller,
  Get,
  UseGuards,
  Query,
} from '@nestjs/common';
import { TeamActivityService } from './team-activity.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { IsOptional, IsString, IsNumber, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';

class TeamActivityQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  limit?: number;

  @IsOptional()
  @IsString()
  userId?: string;

  @IsOptional()
  @IsString()
  entityType?: string;

  @IsOptional()
  @IsString()
  action?: string;

  @IsOptional()
  @IsString()
  dateFrom?: string;

  @IsOptional()
  @IsString()
  dateTo?: string;
}

@Controller('team-activity')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TeamActivityController {
  constructor(private readonly teamActivityService: TeamActivityService) {}

  @Get()
  @Roles('ADMIN', 'MANAGER')
  getActivity(
    @CurrentUser() user: JwtPayload,
    @Query() query: TeamActivityQueryDto,
  ) {
    return this.teamActivityService.getTeamActivity(user, query);
  }

  @Get('summary')
  @Roles('ADMIN', 'MANAGER')
  getSummary(
    @CurrentUser() user: JwtPayload,
    @Query('period') period?: 'day' | 'week' | 'month',
  ) {
    return this.teamActivityService.getActivitySummary(user, period || 'week');
  }

  @Get('members')
  @Roles('ADMIN', 'MANAGER')
  getTeamMembers(@CurrentUser() user: JwtPayload) {
    return this.teamActivityService.getTeamMembers(user);
  }
}
