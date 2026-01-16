import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ContactsService } from './contacts.service';
import { ContactsImportService, ImportResult } from './contacts-import.service';
import { CreateContactDto } from './dto/create-contact.dto';
import { UpdateContactDto } from './dto/update-contact.dto';
import { QueryContactDto } from './dto/query-contact.dto';
import { BulkDeleteDto } from './dto/bulk-delete.dto';
import { BulkUpdateTagsDto } from './dto/bulk-update-tags.dto';
import { BulkUpdateOwnerDto } from './dto/bulk-update-owner.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

@Controller('contacts')
@UseGuards(JwtAuthGuard)
export class ContactsController {
  constructor(
    private readonly contactsService: ContactsService,
    private readonly importService: ContactsImportService,
  ) {}

  @Get()
  findAll(@CurrentUser() user: JwtPayload, @Query() query: QueryContactDto) {
    return this.contactsService.findAll(user, query);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.contactsService.findOne(id, user);
  }

  @Post()
  create(@Body() createContactDto: CreateContactDto, @CurrentUser() user: JwtPayload) {
    return this.contactsService.create(createContactDto, user);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateContactDto: UpdateContactDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.contactsService.update(id, updateContactDto, user);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.contactsService.remove(id, user);
  }

  @Post('bulk/delete')
  bulkDelete(@Body() dto: BulkDeleteDto, @CurrentUser() user: JwtPayload) {
    return this.contactsService.bulkDelete(dto.ids, user);
  }

  @Post('bulk/tags')
  bulkUpdateTags(
    @Body() dto: BulkUpdateTagsDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.contactsService.bulkUpdateTags(dto.ids, dto.tagIds, user);
  }

  @Post('bulk/owner')
  bulkUpdateOwner(
    @Body() dto: BulkUpdateOwnerDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.contactsService.bulkUpdateOwner(dto.ids, dto.ownerId, user);
  }

  @Post('import')
  @UseInterceptors(FileInterceptor('file'))
  async import(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: JwtPayload,
  ): Promise<ImportResult> {
    return this.importService.importContacts(file, user);
  }
}
