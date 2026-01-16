import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto, LoginDto } from './dto';
import * as bcrypt from 'bcryptjs';
import { DEFAULT_ROLES } from '../permissions/permissions.constants';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(dto.password, 12);

    // Create organization (first user becomes admin)
    const organization = await this.prisma.organization.create({
      data: {
        name: dto.organizationName || `${dto.name}'s Organization`,
        timezone: 'UTC',
        currency: 'USD',
        plan: 'FREE',
        status: 'ACTIVE',
        userLimit: 5,
      },
    });

    // Create default roles for the organization
    const adminRoleData = DEFAULT_ROLES.ADMIN;
    const adminRole = await this.prisma.role.create({
      data: {
        organizationId: organization.id,
        name: adminRoleData.name,
        description: adminRoleData.description,
        isDefault: false,
        permissions: {
          create: adminRoleData.permissions.map((p) => ({
            permission: p.permission,
            scope: p.scope,
          })),
        },
      },
    });

    // Create Manager and Rep roles
    for (const [key, roleData] of Object.entries(DEFAULT_ROLES)) {
      if (key === 'ADMIN') continue;
      await this.prisma.role.create({
        data: {
          organizationId: organization.id,
          name: roleData.name,
          description: roleData.description,
          isDefault: key === 'REP',
          permissions: {
            create: roleData.permissions.map((p) => ({
              permission: p.permission,
              scope: p.scope,
            })),
          },
        },
      });
    }

    // Create user with Admin role and owner flag
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        name: dto.name,
        role: 'ADMIN',
        organizationId: organization.id,
        customRoleId: adminRole.id,
        isOwner: true,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        organizationId: true,
        teamId: true,
        avatarUrl: true,
        customRoleId: true,
        isOwner: true,
        createdAt: true,
      },
    });

    // Generate tokens
    const tokens = await this.generateTokens(
      user.id,
      user.organizationId,
      user.role,
      user.customRoleId,
      user.isOwner,
    );

    return {
      user,
      ...tokens,
    };
  }

  async login(dto: LoginDto) {
    // Find user
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email, deletedAt: null },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        organizationId: true,
        teamId: true,
        avatarUrl: true,
        passwordHash: true,
        customRoleId: true,
        isOwner: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash || '');

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Remove passwordHash from response
    const { passwordHash, ...userWithoutPassword } = user;

    // Generate tokens
    const tokens = await this.generateTokens(
      user.id,
      user.organizationId,
      user.role,
      user.customRoleId,
      user.isOwner,
    );

    return {
      user: userWithoutPassword,
      ...tokens,
    };
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET || 'default-refresh-secret',
      });

      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub, deletedAt: null },
        select: {
          id: true,
          email: true,
          name: true,
          organizationId: true,
          teamId: true,
          role: true,
          avatarUrl: true,
          customRoleId: true,
          isOwner: true,
        },
      });

      if (!user) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      const tokens = await this.generateTokens(
        user.id,
        user.organizationId,
        user.role,
        user.customRoleId,
        user.isOwner,
      );

      return {
        ...tokens,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          organizationId: user.organizationId,
          teamId: user.teamId,
          avatarUrl: user.avatarUrl,
          customRoleId: user.customRoleId,
          isOwner: user.isOwner,
        },
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  private async generateTokens(
    userId: string,
    organizationId: string,
    role: string,
    customRoleId?: string | null,
    isOwner?: boolean,
  ) {
    const payload = {
      sub: userId,
      organizationId,
      role,
      customRoleId,
      isOwner,
    };

    const accessTokenOptions = {
      secret: process.env.JWT_SECRET || 'default-secret',
      expiresIn: process.env.JWT_EXPIRATION || '15m',
    };

    const refreshTokenOptions = {
      secret: process.env.JWT_REFRESH_SECRET || 'default-refresh-secret',
      expiresIn: process.env.JWT_REFRESH_EXPIRATION || '7d',
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, accessTokenOptions as any),
      this.jwtService.signAsync(payload, refreshTokenOptions as any),
    ]);

    return {
      accessToken,
      refreshToken,
      expiresIn: process.env.JWT_EXPIRATION || '15m',
    };
  }
}
