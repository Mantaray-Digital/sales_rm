import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { PendingApprovalsService } from './pending-approvals.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { IsString, IsOptional, IsEnum } from 'class-validator';
import { ApprovalStatus } from '@prisma/client';

class ReviewApprovalDto {
  @IsOptional()
  @IsString()
  note?: string;
}

class RejectApprovalDto {
  @IsString()
  note: string;
}

@Controller('pending-approvals')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PendingApprovalsController {
  constructor(private readonly pendingApprovalsService: PendingApprovalsService) {}

  @Get()
  findAll(
    @CurrentUser() user: JwtPayload,
    @Query('status') status?: ApprovalStatus,
  ) {
    return this.pendingApprovalsService.findAll(user, status);
  }

  @Get('count')
  getCount(@CurrentUser() user: JwtPayload) {
    return this.pendingApprovalsService.getPendingCount(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.pendingApprovalsService.findOne(id, user);
  }

  @Post(':id/approve')
  @Roles('ADMIN', 'MANAGER')
  approve(
    @Param('id') id: string,
    @Body() dto: ReviewApprovalDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.pendingApprovalsService.approve(id, user, dto.note);
  }

  @Post(':id/reject')
  @Roles('ADMIN', 'MANAGER')
  reject(
    @Param('id') id: string,
    @Body() dto: RejectApprovalDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.pendingApprovalsService.reject(id, user, dto.note);
  }

  @Delete(':id')
  cancel(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.pendingApprovalsService.cancel(id, user);
  }
}
