import { IsUUID, IsOptional } from 'class-validator';

export class ReopenDealDto {
  @IsOptional()
  @IsUUID()
  stageId?: string;
}
