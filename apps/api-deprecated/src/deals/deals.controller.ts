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
import { DealsService } from './deals.service';
import { CreateDealDto } from './dto/create-deal.dto';
import { UpdateDealDto } from './dto/update-deal.dto';
import { QueryDealDto } from './dto/query-deal.dto';
import { MoveDealDto } from './dto/move-deal.dto';
import { CloseDealDto } from './dto/close-deal.dto';
import { ReopenDealDto } from './dto/reopen-deal.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

@Controller('deals')
@UseGuards(JwtAuthGuard)
export class DealsController {
  constructor(private readonly dealsService: DealsService) {}

  @Get()
  findAll(@CurrentUser() user: JwtPayload, @Query() query: QueryDealDto) {
    return this.dealsService.findAll(user, query);
  }

  @Get('pipeline')
  findByStage(@CurrentUser() user: JwtPayload) {
    return this.dealsService.findByStage(user);
  }

  @Get('won-reasons')
  getWonReasons(@CurrentUser() user: JwtPayload) {
    return this.dealsService.getWonReasons(user);
  }

  @Get('lost-reasons')
  getLostReasons(@CurrentUser() user: JwtPayload) {
    return this.dealsService.getLostReasons(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.dealsService.findOne(id, user);
  }

  @Post()
  create(@Body() createDealDto: CreateDealDto, @CurrentUser() user: JwtPayload) {
    return this.dealsService.create(createDealDto, user);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateDealDto: UpdateDealDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.dealsService.update(id, updateDealDto, user);
  }

  @Patch(':id/move')
  move(
    @Param('id') id: string,
    @Body() moveDealDto: MoveDealDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.dealsService.move(id, moveDealDto, user);
  }

  @Post(':id/close')
  close(
    @Param('id') id: string,
    @Body() closeDealDto: CloseDealDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.dealsService.close(id, closeDealDto, user);
  }

  @Post(':id/reopen')
  reopen(
    @Param('id') id: string,
    @Body() reopenDealDto: ReopenDealDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.dealsService.reopen(id, reopenDealDto.stageId, user);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.dealsService.remove(id, user);
  }
}
