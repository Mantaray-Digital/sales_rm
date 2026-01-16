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
import { TriggerRulesService, RuleCondition } from './trigger-rules.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsUUID,
  IsArray,
  IsEnum,
  MinLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { TriggerType, Priority } from '@prisma/client';

class ConditionDto {
  @IsString()
  field: string;

  @IsEnum(['equals', 'notEquals', 'contains', 'greaterThan', 'lessThan', 'isEmpty', 'isNotEmpty'])
  operator: 'equals' | 'notEquals' | 'contains' | 'greaterThan' | 'lessThan' | 'isEmpty' | 'isNotEmpty';

  @IsOptional()
  value?: string | number | boolean;
}

class CreateTriggerRuleDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsEnum(TriggerType)
  triggerType: TriggerType;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConditionDto)
  conditions: RuleCondition[];

  @IsUUID()
  taskTemplateId: string;

  @IsOptional()
  @IsEnum(Priority)
  priorityOverride?: Priority;

  @IsOptional()
  @IsNumber()
  @Min(0)
  dueOffsetMinutes?: number;

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}

class UpdateTriggerRuleDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsEnum(TriggerType)
  triggerType?: TriggerType;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConditionDto)
  conditions?: RuleCondition[];

  @IsOptional()
  @IsUUID()
  taskTemplateId?: string;

  @IsOptional()
  @IsEnum(Priority)
  priorityOverride?: Priority;

  @IsOptional()
  @IsNumber()
  @Min(0)
  dueOffsetMinutes?: number;

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}

class CloneTriggerRuleDto {
  @IsString()
  @MinLength(1)
  name: string;
}

@Controller('trigger-rules')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TriggerRulesController {
  constructor(private readonly triggerRulesService: TriggerRulesService) {}

  @Get()
  findAll(
    @CurrentUser() user: JwtPayload,
    @Query('triggerType') triggerType?: TriggerType,
  ) {
    return this.triggerRulesService.findAll(user, triggerType);
  }

  @Get('enabled')
  findEnabled(
    @CurrentUser() user: JwtPayload,
    @Query('triggerType') triggerType?: TriggerType,
  ) {
    return this.triggerRulesService.findEnabled(user, triggerType);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.triggerRulesService.findOne(id, user);
  }

  @Post()
  @Roles('ADMIN', 'MANAGER')
  create(@Body() dto: CreateTriggerRuleDto, @CurrentUser() user: JwtPayload) {
    return this.triggerRulesService.create(dto, user);
  }

  @Patch(':id')
  @Roles('ADMIN', 'MANAGER')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateTriggerRuleDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.triggerRulesService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles('ADMIN', 'MANAGER')
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.triggerRulesService.remove(id, user);
  }

  @Patch(':id/toggle')
  @Roles('ADMIN', 'MANAGER')
  toggle(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.triggerRulesService.toggle(id, user);
  }

  @Post(':id/clone')
  @Roles('ADMIN', 'MANAGER')
  clone(
    @Param('id') id: string,
    @Body() dto: CloneTriggerRuleDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.triggerRulesService.clone(id, dto.name, user);
  }
}
