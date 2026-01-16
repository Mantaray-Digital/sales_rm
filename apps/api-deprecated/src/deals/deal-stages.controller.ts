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
import { DealStagesService } from './deal-stages.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import {
  IsString,
  IsNumber,
  IsOptional,
  Min,
  Max,
  MinLength,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class CreateDealStageDto {
  @IsString()
  @MinLength(1)
  name: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  probability: number;

  @IsOptional()
  @IsString()
  color?: string;
}

class UpdateDealStageDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  probability?: number;

  @IsOptional()
  @IsString()
  color?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  order?: number;
}

class StageOrderItem {
  @IsString()
  id: string;

  @IsNumber()
  @Min(0)
  order: number;
}

class ReorderStagesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StageOrderItem)
  stages: StageOrderItem[];
}

@Controller('deal-stages')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DealStagesController {
  constructor(private readonly dealStagesService: DealStagesService) {}

  @Get()
  findAll(@CurrentUser() user: JwtPayload) {
    return this.dealStagesService.findAll(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.dealStagesService.findOne(id, user);
  }

  @Post()
  @Roles('ADMIN')
  create(@Body() dto: CreateDealStageDto, @CurrentUser() user: JwtPayload) {
    return this.dealStagesService.create(dto, user);
  }

  @Patch(':id')
  @Roles('ADMIN')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDealStageDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.dealStagesService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.dealStagesService.remove(id, user);
  }

  @Patch(':id/default')
  @Roles('ADMIN')
  setDefault(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.dealStagesService.setDefault(id, user);
  }

  @Post('reorder')
  @Roles('ADMIN')
  reorder(@Body() dto: ReorderStagesDto, @CurrentUser() user: JwtPayload) {
    return this.dealStagesService.reorder(dto.stages, user);
  }
}
