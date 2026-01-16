import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ApprovalRulesService } from './approval-rules.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsUUID,
  IsEnum,
  MinLength,
  IsObject,
} from 'class-validator';
import { ApprovalEntity, ApprovalAction } from '@prisma/client';

class CreateApprovalRuleDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsEnum(ApprovalEntity)
  entityType: ApprovalEntity;

  @IsEnum(ApprovalAction)
  actionType: ApprovalAction;

  @IsOptional()
  @IsUUID()
  teamId?: string;

  @IsOptional()
  @IsObject()
  conditions?: Record<string, any>;

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}

class UpdateApprovalRuleDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsObject()
  conditions?: Record<string, any>;

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}

@Controller('approval-rules')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ApprovalRulesController {
  constructor(private readonly approvalRulesService: ApprovalRulesService) {}

  @Get()
  @Roles('ADMIN', 'MANAGER')
  findAll(
    @CurrentUser() user: JwtPayload,
    @Query('includeDisabled') includeDisabled?: string,
  ) {
    return this.approvalRulesService.findAll(user, includeDisabled === 'true');
  }

  @Get(':id')
  @Roles('ADMIN', 'MANAGER')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.approvalRulesService.findOne(id, user);
  }

  @Post()
  @Roles('ADMIN', 'MANAGER')
  create(@Body() dto: CreateApprovalRuleDto, @CurrentUser() user: JwtPayload) {
    return this.approvalRulesService.create(dto, user);
  }

  @Patch(':id')
  @Roles('ADMIN', 'MANAGER')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateApprovalRuleDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.approvalRulesService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles('ADMIN', 'MANAGER')
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.approvalRulesService.remove(id, user);
  }
}
