import { IsArray, IsUUID } from 'class-validator';

export class BulkDeleteDto {
  @IsArray()
  @IsUUID(undefined, { each: true })
  ids: string[];
}
