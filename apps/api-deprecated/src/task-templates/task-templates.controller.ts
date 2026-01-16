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
import { TaskTemplatesService } from './task-templates.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import {
  IsString,
  IsOptional,
  IsEnum,
  IsNumber,
  MinLength,
  Min,
} from 'class-validator';
import { Priority } from '@prisma/client';

class CreateTaskTemplateDto {
  @IsString()
  @MinLength(1)
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(Priority)
  defaultPriority?: Priority;

  @IsOptional()
  @IsNumber()
  @Min(1)
  defaultDuration?: number;
}

class UpdateTaskTemplateDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(Priority)
  defaultPriority?: Priority;

  @IsOptional()
  @IsNumber()
  @Min(1)
  defaultDuration?: number;
}

@Controller('task-templates')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TaskTemplatesController {
  constructor(private readonly taskTemplatesService: TaskTemplatesService) {}

  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.taskTemplatesService.findAll(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.taskTemplatesService.findOne(id, user);
  }

  @Post()
  @Roles('ADMIN', 'MANAGER')
  create(@Body() dto: CreateTaskTemplateDto, @CurrentUser() user: JwtPayload) {
    return this.taskTemplatesService.create(dto, user);
  }

  @Patch(':id')
  @Roles('ADMIN', 'MANAGER')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateTaskTemplateDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.taskTemplatesService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles('ADMIN', 'MANAGER')
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.taskTemplatesService.remove(id, user);
  }
}
