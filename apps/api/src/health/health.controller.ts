import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getHealth() {
    let dbConnected = false;
    let dbWarm = false;
    
    try {
      // Test database connection with a simple query
      await this.prisma.$queryRaw`SELECT 1`;
      dbConnected = true;
      
      // Warm up database connection pool by running a few queries
      // This helps prevent cold start delays on subsequent requests
      await Promise.all([
        this.prisma.$queryRaw`SELECT NOW()`,
        this.prisma.deal.count(),
        this.prisma.contact.count(),
      ]);
      
      dbWarm = true;
    } catch (error) {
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
