import { IsUUID, IsOptional, IsNumber, Min, Max } from 'class-validator';

export class MoveDealDto {
  @IsUUID()
  stageId: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  probability?: number;
}
