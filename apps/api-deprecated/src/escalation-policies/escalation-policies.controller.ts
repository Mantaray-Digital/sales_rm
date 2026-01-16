import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { EscalationPoliciesService, EscalationThreshold } from './escalation-policies.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsArray,
  MinLength,
  ValidateNested,
  IsNumber,
  IsEnum,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

class ThresholdDto {
  @IsNumber()
  @Min(1)
  days: number;

  @IsEnum(['NOTIFY', 'BUMP_PRIORITY', 'REASSIGN', 'ESCALATE_TO_MANAGER'])
  action: 'NOTIFY' | 'BUMP_PRIORITY' | 'REASSIGN' | 'ESCALATE_TO_MANAGER';

  @IsBoolean()
  notifyManager: boolean;

  @IsBoolean()
  bumpPriority: boolean;
}

class CreateEscalationPolicyDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ThresholdDto)
  thresholds: EscalationThreshold[];

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

class UpdateEscalationPolicyDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ThresholdDto)
  thresholds?: EscalationThreshold[];

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

class CloneEscalationPolicyDto {
  @IsString()
  @MinLength(1)
  name: string;
}

@Controller('escalation-policies')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EscalationPoliciesController {
  constructor(private readonly escalationPoliciesService: EscalationPoliciesService) {}

  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.escalationPoliciesService.findAll(user);
  }

  @Get('default')
  findDefault(@CurrentUser() user: JwtPayload) {
    return this.escalationPoliciesService.findDefault(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.escalationPoliciesService.findOne(id, user);
  }

  @Post()
  @Roles('ADMIN', 'MANAGER')
  create(@Body() dto: CreateEscalationPolicyDto, @CurrentUser() user: JwtPayload) {
    return this.escalationPoliciesService.create(dto, user);
  }

  @Patch(':id')
  @Roles('ADMIN', 'MANAGER')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateEscalationPolicyDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.escalationPoliciesService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.escalationPoliciesService.remove(id, user);
  }

  @Patch(':id/set-default')
  @Roles('ADMIN', 'MANAGER')
  setDefault(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.escalationPoliciesService.setDefault(id, user);
  }

  @Post(':id/clone')
  @Roles('ADMIN', 'MANAGER')
  clone(
    @Param('id') id: string,
    @Body() dto: CloneEscalationPolicyDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.escalationPoliciesService.clone(id, dto.name, user);
  }
}
