import { IsArray, IsUUID } from 'class-validator';

export class BulkUpdateOwnerDto {
  @IsArray()
  @IsUUID(undefined, { each: true })
  ids: string[];

  @IsUUID()
  ownerId: string;
}
