import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

@Controller('activities')
@UseGuards(JwtAuthGuard)
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  /**
   * Get recent activities for the organization
   */
  @Get()
  async getRecentActivities(
    @CurrentUser() user: JwtPayload,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = limit ? parseInt(limit, 10) : 20;
    return this.activitiesService.getRecentActivities(
      user.organizationId,
      parsedLimit,
    );
  }

  /**
   * Get activities for a specific deal
   */
  @Get('deal/:dealId')
  async getActivitiesForDeal(
    @CurrentUser() user: JwtPayload,
    @Param('dealId') dealId: string,
  ) {
    return this.activitiesService.getActivitiesForDeal(
      dealId,
      user.organizationId,
    );
  }
}
