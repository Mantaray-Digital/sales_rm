import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import type { UserRole } from '@prisma/client';
import { randomBytes } from 'crypto';
import * as bcrypt from 'bcryptjs';

export interface CreateTeamDto {
  name: string;
  managerId: string;
}

export interface UpdateTeamDto {
  name?: string;
  managerId?: string;
}

export interface InviteUserDto {
  email: string;
  role?: UserRole;
  teamId?: string;
}

export interface CreateUserDto {
  email: string;
  name: string;
  password: string;
  role?: UserRole;
  teamId?: string;
}

export interface UpdateOrganizationDto {
  name?: string;
  timezone?: string;
  currency?: string;
  dateFormat?: string;
  logoUrl?: string;
}

@Injectable()
export class TeamsService {
  constructor(private readonly prisma: PrismaService) {}

  // ==================== ORGANIZATION ====================

  async getOrganization(user: JwtPayload) {
    const org = await this.prisma.organization.findUnique({
      where: { id: user.organizationId },
      select: {
        id: true,
        name: true,
        timezone: true,
        currency: true,
        dateFormat: true,
        plan: true,
        status: true,
        userLimit: true,
        logoUrl: true,
        createdAt: true,
        _count: {
          select: {
            users: { where: { deletedAt: null } },
            teams: { where: { deletedAt: null } },
          },
        },
      },
    });

    if (!org) {
      throw new NotFoundException('Organization not found');
    }

    return org;
  }

  async updateOrganization(dto: UpdateOrganizationDto, user: JwtPayload) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can update organization settings');
    }

    return this.prisma.organization.update({
      where: { id: user.organizationId },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.timezone && { timezone: dto.timezone }),
        ...(dto.currency && { currency: dto.currency }),
        ...(dto.dateFormat && { dateFormat: dto.dateFormat }),
        ...(dto.logoUrl !== undefined && { logoUrl: dto.logoUrl }),
      },
      select: {
        id: true,
        name: true,
        timezone: true,
        currency: true,
        dateFormat: true,
        plan: true,
        status: true,
        userLimit: true,
        logoUrl: true,
        createdAt: true,
      },
    });
  }

  // ==================== TEAMS ====================

  async findAllTeams(user: JwtPayload) {
    const { organizationId, role, sub: userId } = user;

    const where: any = {
      organizationId,
      deletedAt: null,
    };

    // MANAGER only sees teams they manage
    if (role === 'MANAGER') {
      where.managerId = userId;
    }

    return this.prisma.team.findMany({
      where,
      include: {
        manager: { select: { id: true, name: true, email: true, avatarUrl: true } },
        members: { select: { id: true, name: true, email: true, avatarUrl: true, role: true } },
        _count: { select: { members: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async findOneTeam(id: string, user: JwtPayload) {
    const team = await this.prisma.team.findFirst({
      where: {
        id,
        organizationId: user.organizationId,
        deletedAt: null,
      },
      include: {
        manager: { select: { id: true, name: true, email: true, avatarUrl: true } },
        members: { select: { id: true, name: true, email: true, avatarUrl: true, role: true } },
      },
    });

    if (!team) {
      throw new NotFoundException('Team not found');
    }

    // MANAGER can only view teams they manage
    if (user.role === 'MANAGER' && team.managerId !== user.sub) {
      throw new ForbiddenException('Access denied');
    }

    return team;
  }

  async createTeam(dto: CreateTeamDto, user: JwtPayload) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can create teams');
    }

    // Verify manager exists in org
    const manager = await this.prisma.user.findFirst({
      where: { id: dto.managerId, organizationId: user.organizationId, deletedAt: null },
    });

    if (!manager) {
      throw new BadRequestException('Manager not found');
    }

    return this.prisma.team.create({
      data: {
        organizationId: user.organizationId,
        name: dto.name,
        managerId: dto.managerId,
      },
      include: {
        manager: { select: { id: true, name: true, email: true } },
        _count: { select: { members: true } },
      },
    });
  }

  async updateTeam(id: string, dto: UpdateTeamDto, user: JwtPayload) {
    const team = await this.findOneTeam(id, user);

    // Only ADMIN can change manager
    if (dto.managerId && user.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can change team managers');
    }

    if (dto.managerId) {
      const manager = await this.prisma.user.findFirst({
        where: { id: dto.managerId, organizationId: user.organizationId, deletedAt: null },
      });
      if (!manager) {
        throw new BadRequestException('Manager not found');
      }
    }

    return this.prisma.team.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.managerId && { managerId: dto.managerId }),
      },
      include: {
        manager: { select: { id: true, name: true, email: true } },
        _count: { select: { members: true } },
      },
    });
  }

  async deleteTeam(id: string, user: JwtPayload) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can delete teams');
    }

    await this.findOneTeam(id, user);

    // Remove members from team first
    await this.prisma.user.updateMany({
      where: { teamId: id },
      data: { teamId: null },
    });

    await this.prisma.team.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return { success: true };
  }

  // ==================== TEAM MEMBERS ====================

  async addMember(teamId: string, memberId: string, user: JwtPayload) {
    const team = await this.findOneTeam(teamId, user);

    const member = await this.prisma.user.findFirst({
      where: { id: memberId, organizationId: user.organizationId, deletedAt: null },
    });

    if (!member) {
      throw new NotFoundException('User not found');
    }

    if (member.teamId) {
      throw new BadRequestException('User is already in a team');
    }

    await this.prisma.user.update({
      where: { id: memberId },
      data: { teamId },
    });

    return this.findOneTeam(teamId, user);
  }

  async removeMember(teamId: string, memberId: string, user: JwtPayload) {
    const team = await this.findOneTeam(teamId, user);

    // Can't remove the manager
    if (team.managerId === memberId) {
      throw new BadRequestException('Cannot remove the team manager');
    }

    const member = await this.prisma.user.findFirst({
      where: { id: memberId, teamId, deletedAt: null },
    });

    if (!member) {
      throw new NotFoundException('Member not found in team');
    }

    await this.prisma.user.update({
      where: { id: memberId },
      data: { teamId: null },
    });

    return this.findOneTeam(teamId, user);
  }

  // ==================== USERS ====================

  async findAllUsers(user: JwtPayload) {
    return this.prisma.user.findMany({
      where: {
        organizationId: user.organizationId,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        teamId: true,
        lastLoginAt: true,
        createdAt: true,
        team: { select: { id: true, name: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async createUser(dto: CreateUserDto, user: JwtPayload) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can create users');
    }

    // Check if email already exists
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existing) {
      throw new ConflictException('Email already in use');
    }

    // Check user limit
    const orgUserCount = await this.prisma.user.count({
      where: { organizationId: user.organizationId, deletedAt: null },
    });

    const org = await this.prisma.organization.findUnique({
      where: { id: user.organizationId },
    });

    if (org && orgUserCount >= org.userLimit) {
      throw new BadRequestException(`User limit (${org.userLimit}) reached for this organization`);
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    return this.prisma.user.create({
      data: {
        organizationId: user.organizationId,
        email: dto.email,
        name: dto.name,
        passwordHash,
        role: dto.role || 'REP',
        teamId: dto.teamId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        teamId: true,
        createdAt: true,
      },
    });
  }

  async updateUserRole(userId: string, role: UserRole, user: JwtPayload) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can change user roles');
    }

    const targetUser = await this.prisma.user.findFirst({
      where: { id: userId, organizationId: user.organizationId, deletedAt: null },
    });

    if (!targetUser) {
      throw new NotFoundException('User not found');
    }

    // Can't demote yourself
    if (userId === user.sub) {
      throw new BadRequestException('Cannot change your own role');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, name: true, email: true, role: true },
    });
  }

  async deleteUser(userId: string, user: JwtPayload) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can delete users');
    }

    if (userId === user.sub) {
      throw new BadRequestException('Cannot delete yourself');
    }

    const targetUser = await this.prisma.user.findFirst({
      where: { id: userId, organizationId: user.organizationId, deletedAt: null },
    });

    if (!targetUser) {
      throw new NotFoundException('User not found');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { deletedAt: new Date() },
    });

    return { success: true };
  }

  // ==================== INVITATIONS ====================

  async findAllInvitations(user: JwtPayload) {
    if (user.role === 'REP') {
      throw new ForbiddenException('Only managers can view invitations');
    }

    return this.prisma.invitation.findMany({
      where: {
        organizationId: user.organizationId,
        status: 'PENDING',
      },
      include: {
        invitedBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createInvitation(dto: InviteUserDto, user: JwtPayload) {
    if (user.role === 'REP') {
      throw new ForbiddenException('Only managers can invite users');
    }

    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('A user with this email already exists');
    }

    // Check for pending invitation
    const existingInvite = await this.prisma.invitation.findFirst({
      where: {
        email: dto.email,
        organizationId: user.organizationId,
        status: 'PENDING',
      },
    });

    if (existingInvite) {
      throw new ConflictException('An invitation for this email is already pending');
    }

    // Generate token
    const token = randomBytes(32).toString('hex');

    return this.prisma.invitation.create({
      data: {
        organizationId: user.organizationId,
        email: dto.email,
        role: dto.role || 'REP',
        teamId: dto.teamId,
        token,
        invitedById: user.sub,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
      include: {
        invitedBy: { select: { id: true, name: true } },
      },
    });
  }

  async revokeInvitation(id: string, user: JwtPayload) {
    if (user.role === 'REP') {
      throw new ForbiddenException('Only managers can revoke invitations');
    }

    const invitation = await this.prisma.invitation.findFirst({
      where: {
        id,
        organizationId: user.organizationId,
        status: 'PENDING',
      },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    await this.prisma.invitation.update({
      where: { id },
      data: { status: 'REVOKED' },
    });

    return { success: true };
  }

  async acceptInvitation(token: string, name: string, password: string) {
    const invitation = await this.prisma.invitation.findFirst({
      where: {
        token,
        status: 'PENDING',
        expiresAt: { gt: new Date() },
      },
      include: {
        organization: true,
      },
    });

    if (!invitation) {
      throw new BadRequestException('Invalid or expired invitation');
    }

    // Check user limit
    const orgUserCount = await this.prisma.user.count({
      where: { organizationId: invitation.organizationId, deletedAt: null },
    });

    if (orgUserCount >= invitation.organization.userLimit) {
      throw new BadRequestException('Organization user limit reached');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // Create user and update invitation in transaction
    const [newUser] = await this.prisma.$transaction([
      this.prisma.user.create({
        data: {
          organizationId: invitation.organizationId,
          email: invitation.email,
          name,
          passwordHash,
          role: invitation.role,
          teamId: invitation.teamId,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          organizationId: true,
        },
      }),
      this.prisma.invitation.update({
        where: { id: invitation.id },
        data: {
          status: 'ACCEPTED',
          acceptedAt: new Date(),
        },
      }),
    ]);

    return newUser;
  }

  async getInvitationByToken(token: string) {
    const invitation = await this.prisma.invitation.findFirst({
      where: {
        token,
        status: 'PENDING',
        expiresAt: { gt: new Date() },
      },
      include: {
        organization: { select: { name: true } },
        invitedBy: { select: { name: true } },
      },
    });

    if (!invitation) {
      throw new NotFoundException('Invalid or expired invitation');
    }

    return {
      email: invitation.email,
      role: invitation.role,
      organizationName: invitation.organization.name,
      invitedBy: invitation.invitedBy.name,
    };
  }
}
