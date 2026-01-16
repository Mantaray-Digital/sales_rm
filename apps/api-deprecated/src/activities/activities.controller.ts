import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { IsString, IsOptional, IsEnum, IsNumber, IsDateString } from 'class-validator';
import { ActivityType, Outcome } from '@prisma/client';
import { ActivitiesService } from './activities.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

class CreateActivityDto {
  @IsEnum(['CALL', 'EMAIL', 'MEETING', 'NOTE'])
  type: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE';

  @IsString()
  subject: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(['POSITIVE', 'NEUTRAL', 'NEGATIVE'])
  outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';

  @IsOptional()
  @IsNumber()
  duration?: number;

  @IsOptional()
  @IsDateString()
  occurredAt?: string;

  @IsOptional()
  @IsString()
  dealId?: string;

  @IsOptional()
  @IsString()
  contactId?: string;

  @IsOptional()
  @IsString()
  accountId?: string;
}

class UpdateActivityDto {
  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(['POSITIVE', 'NEUTRAL', 'NEGATIVE'])
  outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';

  @IsOptional()
  @IsNumber()
  duration?: number;

  @IsOptional()
  @IsDateString()
  occurredAt?: string;
}

@Controller('activities')
@UseGuards(JwtAuthGuard)
export class ActivitiesController {
  constructor(private readonly activitiesService: ActivitiesService) {}

  /**
   * Create a new activity
   */
  @Post()
  async createActivity(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateActivityDto,
  ) {
    return this.activitiesService.create({
      organizationId: user.organizationId,
      userId: user.sub,
      type: dto.type as ActivityType,
      subject: dto.subject,
      description: dto.description,
      outcome: dto.outcome as Outcome | undefined,
      duration: dto.duration,
      occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : undefined,
      dealId: dto.dealId,
      contactId: dto.contactId,
      accountId: dto.accountId,
    });
  }

  /**
   * List activities with filters
   */
  @Get()
  async listActivities(
    @CurrentUser() user: JwtPayload,
    @Query('type') type?: string,
    @Query('dealId') dealId?: string,
    @Query('contactId') contactId?: string,
    @Query('accountId') accountId?: string,
    @Query('userId') userId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('includeSystem') includeSystem?: string,
    @Query('includeDeleted') includeDeleted?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.activitiesService.list({
      organizationId: user.organizationId,
      type: type ? (type.split(',') as ActivityType[]) : undefined,
      dealId,
      contactId,
      accountId,
      userId,
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
      includeSystem: includeSystem !== 'false',
      includeDeleted: includeDeleted === 'true',
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });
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

  /**
   * Get a single activity by ID
   */
  @Get(':id')
  async getActivity(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
  ) {
    return this.activitiesService.findOne(id, user.organizationId);
  }

  /**
   * Update an activity
   */
  @Patch(':id')
  async updateActivity(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateActivityDto,
  ) {
    return this.activitiesService.update(id, user.organizationId, {
      subject: dto.subject,
      description: dto.description,
      outcome: dto.outcome as Outcome | undefined,
      duration: dto.duration,
      occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : undefined,
    });
  }

  /**
   * Delete an activity
   */
  @Delete(':id')
  async deleteActivity(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
  ) {
    return this.activitiesService.delete(id, user.organizationId);
  }
}
