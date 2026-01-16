import { IsArray, IsUUID } from 'class-validator';

export class BulkUpdateTagsDto {
  @IsArray()
  @IsUUID(undefined, { each: true })
  ids: string[];

  @IsArray()
  @IsUUID(undefined, { each: true })
  tagIds: string[];
}
