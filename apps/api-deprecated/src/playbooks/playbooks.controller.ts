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
import { PlaybooksService } from './playbooks.service';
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

class CreatePlaybookDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

class UpdatePlaybookDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

class ClonePlaybookDto {
  @IsString()
  @MinLength(1)
  name: string;
}

class AddStageConfigDto {
  @IsUUID()
  dealStageId: string;

  @IsNumber()
  @Min(0)
  order: number;
}

class AddStepDto {
  @IsUUID()
  taskTemplateId: string;

  @IsNumber()
  @Min(0)
  order: number;

  @IsNumber()
  @Min(0)
  dueOffsetMinutes: number;

  @IsOptional()
  @IsEnum(['STAGE_ENTRY', 'PREVIOUS_STEP'])
  relativeTo?: 'STAGE_ENTRY' | 'PREVIOUS_STEP';
}

class UpdateStepDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  order?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  dueOffsetMinutes?: number;

  @IsOptional()
  @IsEnum(['STAGE_ENTRY', 'PREVIOUS_STEP'])
  relativeTo?: 'STAGE_ENTRY' | 'PREVIOUS_STEP';
}

class StepOrderItem {
  @IsUUID()
  id: string;

  @IsNumber()
  @Min(0)
  order: number;
}

class ReorderStepsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StepOrderItem)
  steps: StepOrderItem[];
}

@Controller('playbooks')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PlaybooksController {
  constructor(private readonly playbooksService: PlaybooksService) {}

  @Get()
  findAll(
    @CurrentUser() user: JwtPayload,
    @Query('includeInactive') includeInactive?: string,
  ) {
    return this.playbooksService.findAll(user, includeInactive === 'true');
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.playbooksService.findOne(id, user);
  }

  @Post()
  @Roles('ADMIN', 'MANAGER')
  create(@Body() dto: CreatePlaybookDto, @CurrentUser() user: JwtPayload) {
    return this.playbooksService.create(dto, user);
  }

  @Patch(':id')
  @Roles('ADMIN', 'MANAGER')
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePlaybookDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.playbooksService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.playbooksService.remove(id, user);
  }

  @Post(':id/clone')
  @Roles('ADMIN', 'MANAGER')
  clone(
    @Param('id') id: string,
    @Body() dto: ClonePlaybookDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.playbooksService.clone(id, dto.name, user);
  }

  // Stage Config endpoints
  @Post(':id/stages')
  @Roles('ADMIN', 'MANAGER')
  addStageConfig(
    @Param('id') playbookId: string,
    @Body() dto: AddStageConfigDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.playbooksService.addStageConfig(playbookId, dto, user);
  }

  @Delete('stage-configs/:configId')
  @Roles('ADMIN', 'MANAGER')
  removeStageConfig(
    @Param('configId') configId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.playbooksService.removeStageConfig(configId, user);
  }

  // Step endpoints
  @Post('stage-configs/:configId/steps')
  @Roles('ADMIN', 'MANAGER')
  addStep(
    @Param('configId') stageConfigId: string,
    @Body() dto: AddStepDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.playbooksService.addStep(stageConfigId, dto, user);
  }

  @Patch('steps/:stepId')
  @Roles('ADMIN', 'MANAGER')
  updateStep(
    @Param('stepId') stepId: string,
    @Body() dto: UpdateStepDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.playbooksService.updateStep(stepId, dto, user);
  }

  @Delete('steps/:stepId')
  @Roles('ADMIN', 'MANAGER')
  removeStep(@Param('stepId') stepId: string, @CurrentUser() user: JwtPayload) {
    return this.playbooksService.removeStep(stepId, user);
  }

  @Post('stage-configs/:configId/steps/reorder')
  @Roles('ADMIN', 'MANAGER')
  reorderSteps(
    @Param('configId') stageConfigId: string,
    @Body() dto: ReorderStepsDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.playbooksService.reorderSteps(stageConfigId, dto.steps, user);
  }
}
