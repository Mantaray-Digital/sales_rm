import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'default-secret',
    });
  }

  async validate(payload: any) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub, deletedAt: null },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        organizationId: true,
        teamId: true,
        customRoleId: true,
        isOwner: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException();
    }

    // Map to JwtPayload interface
    return {
      sub: user.id,
      email: user.email,
      organizationId: user.organizationId,
      role: user.role,
      teamId: user.teamId,
      customRoleId: user.customRoleId,
      isOwner: user.isOwner,
    };
  }
}
