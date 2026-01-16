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
} from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { CreateAccountDto } from './dto/create-account.dto';
import { UpdateAccountDto } from './dto/update-account.dto';
import { QueryAccountDto } from './dto/query-account.dto';
import { BulkDeleteDto } from '../contacts/dto/bulk-delete.dto';
import { BulkUpdateTagsDto } from '../contacts/dto/bulk-update-tags.dto';
import { BulkUpdateOwnerDto } from '../contacts/dto/bulk-update-owner.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

@Controller('accounts')
@UseGuards(JwtAuthGuard)
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Get()
  findAll(@CurrentUser() user: JwtPayload, @Query() query: QueryAccountDto) {
    return this.accountsService.findAll(user, query);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.accountsService.findOne(id, user);
  }

  @Post()
  create(
    @Body() createAccountDto: CreateAccountDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.accountsService.create(createAccountDto, user);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateAccountDto: UpdateAccountDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.accountsService.update(id, updateAccountDto, user);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.accountsService.remove(id, user);
  }

  @Post('bulk/delete')
  bulkDelete(@Body() dto: BulkDeleteDto, @CurrentUser() user: JwtPayload) {
    return this.accountsService.bulkDelete(dto.ids, user);
  }

  @Post('bulk/tags')
  bulkUpdateTags(
    @Body() dto: BulkUpdateTagsDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.accountsService.bulkUpdateTags(dto.ids, dto.tagIds, user);
  }

  @Post('bulk/owner')
  bulkUpdateOwner(
    @Body() dto: BulkUpdateOwnerDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.accountsService.bulkUpdateOwner(dto.ids, dto.ownerId, user);
  }
}
