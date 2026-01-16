import {
  IsEnum,
  IsOptional,
  IsUUID,
  IsString,
  IsDateString,
  IsNumber,
  Min,
} from 'class-validator';
import { DealStatus } from '@prisma/client';

export class CloseDealDto {
  @IsEnum(DealStatus, { message: 'Status must be WON or LOST' })
  status: DealStatus;

  @IsOptional()
  @IsNumber()
  @Min(0)
  value?: number;

  @IsOptional()
  @IsUUID()
  reasonId?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsDateString()
  closeDate?: string;
}
