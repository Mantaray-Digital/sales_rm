import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import * as Papa from 'papaparse';
import { ContactStatus } from '@prisma/client';

interface CSVRow {
  name: string;
  email: string;
  phone?: string;
  title?: string;
  company?: string;
  status?: string;
  leadSource?: string;
}

export interface ImportResult {
  total: number;
  success: number;
  failed: number;
  errors: Array<{ row: number; error: string; data: any }>;
}

@Injectable()
export class ContactsImportService {
  constructor(private readonly prisma: PrismaService) {}

  async importContacts(
    file: Express.Multer.File,
    user: JwtPayload,
  ): Promise<ImportResult> {
    const { organizationId, sub: userId } = user;

    // Parse CSV file
    const csvContent = file.buffer.toString('utf-8');
    const parseResult = Papa.parse<CSVRow>(csvContent, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header: string) => header.trim().toLowerCase(),
    });

    const result: ImportResult = {
      total: parseResult.data.length,
      success: 0,
      failed: 0,
      errors: [],
    };

    // Process each row
    for (let i = 0; i < parseResult.data.length; i++) {
      const row = parseResult.data[i];

      try {
        // Validate required fields
        if (!row.name || !row.email) {
          throw new Error('Name and email are required');
        }

        // Validate email format
        if (!this.isValidEmail(row.email)) {
          throw new Error('Invalid email format');
        }

        // Map status to enum
        const status = this.mapStatus(row.status);

        // Create contact
        await this.prisma.contact.create({
          data: {
            name: row.name.trim(),
            email: row.email.trim().toLowerCase(),
            phone: row.phone?.trim() || null,
            title: row.title?.trim() || null,
            status,
            organizationId,
            ownerId: userId,
            createdBy: userId,
            updatedBy: userId,
          },
        });

        result.success++;
      } catch (error: any) {
        result.failed++;
        result.errors.push({
          row: i + 2, // +2 because CSV is 1-indexed and has header row
          error: error.message || 'Unknown error',
          data: row,
        });
      }
    }

    return result;
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private mapStatus(status?: string): ContactStatus {
    if (!status) return ContactStatus.LEAD;

    const normalized = status.trim().toUpperCase();
    switch (normalized) {
      case 'LEAD':
        return ContactStatus.LEAD;
      case 'PROSPECT':
        return ContactStatus.PROSPECT;
      case 'CLIENT':
        return ContactStatus.CLIENT;
      case 'INACTIVE':
        return ContactStatus.INACTIVE;
      default:
        return ContactStatus.LEAD;
    }
  }
}
