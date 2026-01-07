import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import {
  TeamsService,
  CreateTeamDto,
  UpdateTeamDto,
  InviteUserDto,
  CreateUserDto,
} from './teams.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { IsString, IsOptional, IsEnum, MinLength } from 'class-validator';
import type { UserRole } from '@prisma/client';

class CreateTeamBodyDto implements CreateTeamDto {
  @IsString()
  name: string;

  @IsString()
  managerId: string;
}

class UpdateTeamBodyDto implements UpdateTeamDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  managerId?: string;
}

class AddMemberDto {
  @IsString()
  userId: string;
}

class InviteUserBodyDto implements InviteUserDto {
  @IsString()
  email: string;

  @IsOptional()
  @IsEnum(['ADMIN', 'MANAGER', 'REP'])
  role?: UserRole;

  @IsOptional()
  @IsString()
  teamId?: string;
}

class CreateUserBodyDto implements CreateUserDto {
  @IsString()
  email: string;

  @IsString()
  name: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsOptional()
  @IsEnum(['ADMIN', 'MANAGER', 'REP'])
  role?: UserRole;

  @IsOptional()
  @IsString()
  teamId?: string;
}

class UpdateRoleDto {
  @IsEnum(['ADMIN', 'MANAGER', 'REP'])
  role: UserRole;
}

class AcceptInvitationDto {
  @IsString()
  name: string;

  @IsString()
  @MinLength(8)
  password: string;
}

class UpdateOrganizationDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsString()
  dateFormat?: string;

  @IsOptional()
  @IsString()
  logoUrl?: string;
}

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class TeamsController {
  constructor(private readonly teamsService: TeamsService) {}

  // ==================== ORGANIZATION ====================

  @Get('organization')
  getOrganization(@CurrentUser() user: JwtPayload) {
    return this.teamsService.getOrganization(user);
  }

  @Patch('organization')
  @Roles('ADMIN')
  updateOrganization(
    @Body() dto: UpdateOrganizationDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.teamsService.updateOrganization(dto, user);
  }

  // ==================== TEAMS ====================

  @Get('teams')
  findAllTeams(@CurrentUser() user: JwtPayload) {
    return this.teamsService.findAllTeams(user);
  }

  @Get('teams/:id')
  findOneTeam(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.teamsService.findOneTeam(id, user);
  }

  @Post('teams')
  @Roles('ADMIN')
  createTeam(@Body() dto: CreateTeamBodyDto, @CurrentUser() user: JwtPayload) {
    return this.teamsService.createTeam(dto, user);
  }

  @Patch('teams/:id')
  @Roles('ADMIN', 'MANAGER')
  updateTeam(
    @Param('id') id: string,
    @Body() dto: UpdateTeamBodyDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.teamsService.updateTeam(id, dto, user);
  }

  @Delete('teams/:id')
  @Roles('ADMIN')
  deleteTeam(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.teamsService.deleteTeam(id, user);
  }

  // ==================== TEAM MEMBERS ====================

  @Post('teams/:id/members')
  @Roles('ADMIN', 'MANAGER')
  addMember(
    @Param('id') teamId: string,
    @Body() dto: AddMemberDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.teamsService.addMember(teamId, dto.userId, user);
  }

  @Delete('teams/:id/members/:userId')
  @Roles('ADMIN', 'MANAGER')
  removeMember(
    @Param('id') teamId: string,
    @Param('userId') userId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.teamsService.removeMember(teamId, userId, user);
  }

  // ==================== USERS ====================

  @Get('users')
  @Roles('ADMIN', 'MANAGER')
  findAllUsers(@CurrentUser() user: JwtPayload) {
    return this.teamsService.findAllUsers(user);
  }

  @Post('users')
  @Roles('ADMIN')
  createUser(@Body() dto: CreateUserBodyDto, @CurrentUser() user: JwtPayload) {
    return this.teamsService.createUser(dto, user);
  }

  @Patch('users/:id/role')
  @Roles('ADMIN')
  updateUserRole(
    @Param('id') userId: string,
    @Body() dto: UpdateRoleDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.teamsService.updateUserRole(userId, dto.role, user);
  }

  @Delete('users/:id')
  @Roles('ADMIN')
  deleteUser(@Param('id') userId: string, @CurrentUser() user: JwtPayload) {
    return this.teamsService.deleteUser(userId, user);
  }

  // ==================== INVITATIONS ====================

  @Get('invitations')
  @Roles('ADMIN', 'MANAGER')
  findAllInvitations(@CurrentUser() user: JwtPayload) {
    return this.teamsService.findAllInvitations(user);
  }

  @Post('invitations')
  @Roles('ADMIN', 'MANAGER')
  createInvitation(@Body() dto: InviteUserBodyDto, @CurrentUser() user: JwtPayload) {
    return this.teamsService.createInvitation(dto, user);
  }

  @Delete('invitations/:id')
  @Roles('ADMIN', 'MANAGER')
  revokeInvitation(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.teamsService.revokeInvitation(id, user);
  }
}

// Separate controller for public invitation routes (no auth required)
@Controller('invitations')
export class InvitationsPublicController {
  constructor(private readonly teamsService: TeamsService) {}

  @Get(':token')
  getInvitationByToken(@Param('token') token: string) {
    return this.teamsService.getInvitationByToken(token);
  }

  @Post(':token/accept')
  acceptInvitation(
    @Param('token') token: string,
    @Body() dto: AcceptInvitationDto,
  ) {
    return this.teamsService.acceptInvitation(token, dto.name, dto.password);
  }
}
