import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  // Simple liveness check - no dependencies, always returns 200
  @Get('live')
  getLive() {
    return { status: 'ok' };
  }

  // Readiness check - verifies database connection
  @Get('ready')
  async getReady() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', database: 'connected' };
    } catch {
      return { status: 'degraded', database: 'disconnected' };
    }
  }

  // Full health check with database warmup
  @Get()
  async getHealth() {
    let dbConnected = false;
    let dbWarm = false;

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      dbConnected = true;

      await Promise.all([
        this.prisma.$queryRaw`SELECT NOW()`,
        this.prisma.deal.count(),
        this.prisma.contact.count(),
      ]);

      dbWarm = true;
    } catch {
      dbConnected = false;
      dbWarm = false;
    }

    return {
      status: dbConnected && dbWarm ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      dbConnected,
      dbWarm,
    };
  }
}
