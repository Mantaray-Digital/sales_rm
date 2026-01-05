import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ReasonsService } from './reasons.service';
import { CreateReasonDto } from './dto/create-reason.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

@Controller('reasons')
@UseGuards(JwtAuthGuard)
export class ReasonsController {
  constructor(private readonly reasonsService: ReasonsService) {}

  // Won Reasons
  @Get('won')
  getWonReasons(@CurrentUser() user: JwtPayload) {
    return this.reasonsService.getWonReasons(user);
  }

  @Post('won')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  createWonReason(
    @Body() createReasonDto: CreateReasonDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.reasonsService.createWonReason(createReasonDto, user);
  }

  @Patch('won/:id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  updateWonReason(
    @Param('id') id: string,
    @Body() updateReasonDto: Partial<CreateReasonDto>,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.reasonsService.updateWonReason(id, updateReasonDto, user);
  }

  @Delete('won/:id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  deleteWonReason(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.reasonsService.deleteWonReason(id, user);
  }

  // Lost Reasons
  @Get('lost')
  getLostReasons(@CurrentUser() user: JwtPayload) {
    return this.reasonsService.getLostReasons(user);
  }

  @Post('lost')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  createLostReason(
    @Body() createReasonDto: CreateReasonDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.reasonsService.createLostReason(createReasonDto, user);
  }

  @Patch('lost/:id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  updateLostReason(
    @Param('id') id: string,
    @Body() updateReasonDto: Partial<CreateReasonDto>,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.reasonsService.updateLostReason(id, updateReasonDto, user);
  }

  @Delete('lost/:id')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  deleteLostReason(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.reasonsService.deleteLostReason(id, user);
  }
}
