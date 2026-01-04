import { Module } from '@nestjs/common';
import { ContactsService } from './contacts.service';
import { ContactsImportService } from './contacts-import.service';
import { ContactsController } from './contacts.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [ContactsController],
  providers: [ContactsService, ContactsImportService],
  exports: [ContactsService],
})
export class ContactsModule {}
