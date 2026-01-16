import { IsOptional, IsEnum, IsUUID, IsString } from 'class-validator';
import { DealStatus, Priority, Temperature } from '@prisma/client';
import { PaginationDto } from '../../common/dto/pagination.dto';

export class QueryDealDto extends PaginationDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsUUID()
  stageId?: string;

  @IsOptional()
  @IsString()
  status?: string; // Supports single status or comma-separated (e.g., "WON,LOST")

  @IsOptional()
  @IsUUID()
  contactId?: string;

  @IsOptional()
  @IsUUID()
  accountId?: string;

  @IsOptional()
  @IsUUID()
  ownerId?: string;

  @IsOptional()
  @IsEnum(Priority)
  priority?: Priority;

  @IsOptional()
  @IsEnum(Temperature)
  temperature?: Temperature;
}
