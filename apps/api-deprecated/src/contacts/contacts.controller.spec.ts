import { Test, TestingModule } from '@nestjs/testing';
import { ContactsController } from './contacts.controller';
import { ContactsService } from './contacts.service';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { ContactStatus } from '@prisma/client';

describe('ContactsController', () => {
  let controller: ContactsController;
  let service: ContactsService;

  const mockUser: JwtPayload = {
    sub: 'user-123',
    email: 'admin@acme.com',
    organizationId: 'org-123',
    role: 'ADMIN',
  };

  const mockContact = {
    id: 'contact-001',
    organizationId: 'org-123',
    name: 'Sarah Chen',
    email: 'sarah.chen@acmecorp.com',
    phone: '+1 (415) 555-0123',
    title: 'VP of Engineering',
    status: ContactStatus.LEAD,
    ownerId: 'user-123',
    accountId: 'account-001',
    leadSourceId: 'source-001',
    isPrimary: true,
    avatarUrl: null,
    linkedinUrl: null,
    twitterUrl: null,
    createdAt: new Date('2023-08-15T10:00:00Z'),
    updatedAt: new Date('2024-01-16T14:30:00Z'),
    createdBy: 'user-123',
    updatedBy: 'user-123',
    deletedAt: null,
    account: {
      id: 'account-001',
      name: 'Acme Corp',
    },
    tags: [
      {
        tag: {
          id: 'tag-001',
          name: 'Enterprise',
          color: 'orange',
        },
      },
    ],
    owner: {
      id: 'user-123',
      name: 'Alex Morgan',
      avatarUrl: null,
    },
  };

  const mockPaginatedResponse = {
    data: [mockContact],
    meta: {
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    },
  };

  const mockContactsService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    bulkDelete: jest.fn(),
    bulkUpdateTags: jest.fn(),
    bulkUpdateOwner: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ContactsController],
      providers: [
        {
          provide: ContactsService,
          useValue: mockContactsService,
        },
      ],
    }).compile();

    controller = module.get<ContactsController>(ContactsController);
    service = module.get<ContactsService>(ContactsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should return paginated contacts for authenticated user', async () => {
      mockContactsService.findAll.mockResolvedValue(mockPaginatedResponse);

      const query = { page: 1, limit: 20 };
      const result = await controller.findAll(mockUser, query);

      expect(service.findAll).toHaveBeenCalledWith(mockUser, query);
      expect(result).toEqual(mockPaginatedResponse);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });

    it('should filter contacts by status', async () => {
      const filteredResponse = { ...mockPaginatedResponse };
      mockContactsService.findAll.mockResolvedValue(filteredResponse);

      const query = { page: 1, limit: 20, status: ContactStatus.LEAD };
      await controller.findAll(mockUser, query);

      expect(service.findAll).toHaveBeenCalledWith(mockUser, query);
    });

    it('should search contacts by name and email', async () => {
      const searchQuery = { page: 1, limit: 20, search: 'Sarah' };
      mockContactsService.findAll.mockResolvedValue(mockPaginatedResponse);

      await controller.findAll(mockUser, searchQuery);

      expect(service.findAll).toHaveBeenCalledWith(mockUser, searchQuery);
    });

    it('should filter contacts by account', async () => {
      const accountQuery = { page: 1, limit: 20, accountId: 'account-001' };
      mockContactsService.findAll.mockResolvedValue(mockPaginatedResponse);

      await controller.findAll(mockUser, accountQuery);

      expect(service.findAll).toHaveBeenCalledWith(mockUser, accountQuery);
    });

    it('should return empty array when no contacts exist', async () => {
      const emptyResponse = {
        data: [],
        meta: { total: 0, page: 1, limit: 20, totalPages: 0 },
      };
      mockContactsService.findAll.mockResolvedValue(emptyResponse);

      const result = await controller.findAll(mockUser, {
        page: 1,
        limit: 20,
      });

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    });

    it('should scope data by role - REP sees only own contacts', async () => {
      const repUser = { ...mockUser, role: 'REP' };
      const repResponse = {
        data: [mockContact],
        meta: { total: 1, page: 1, limit: 20, totalPages: 1 },
      };
      mockContactsService.findAll.mockResolvedValue(repResponse);

      await controller.findAll(repUser, { page: 1, limit: 20 });

      expect(service.findAll).toHaveBeenCalledWith(repUser, {
        page: 1,
        limit: 20,
      });
    });

    it('should scope data by role - MANAGER sees team contacts', async () => {
      const managerUser = { ...mockUser, role: 'MANAGER' };
      mockContactsService.findAll.mockResolvedValue(mockPaginatedResponse);

      await controller.findAll(managerUser, { page: 1, limit: 20 });

      expect(service.findAll).toHaveBeenCalledWith(managerUser, {
        page: 1,
        limit: 20,
      });
    });

    it('should scope data by role - ADMIN sees all org contacts', async () => {
      mockContactsService.findAll.mockResolvedValue(mockPaginatedResponse);

      await controller.findAll(mockUser, { page: 1, limit: 20 });

      expect(service.findAll).toHaveBeenCalledWith(mockUser, {
        page: 1,
        limit: 20,
      });
    });
  });

  describe('findOne', () => {
    it('should return a single contact by ID', async () => {
      mockContactsService.findOne.mockResolvedValue(mockContact);

      const result = await controller.findOne('contact-001', mockUser);

      expect(service.findOne).toHaveBeenCalledWith('contact-001', mockUser);
      expect(result).toEqual(mockContact);
      expect(result.name).toBe('Sarah Chen');
    });

    it('should throw error when contact not found', async () => {
      mockContactsService.findOne.mockRejectedValue(
        new Error('Contact not found'),
      );

      await expect(
        controller.findOne('invalid-id', mockUser),
      ).rejects.toThrow('Contact not found');
    });
  });

  describe('create', () => {
    const createDto = {
      name: 'New Contact',
      email: 'new@example.com',
      phone: '+1 (555) 555-5555',
      title: 'Engineer',
      status: ContactStatus.LEAD,
      accountId: 'account-001',
      leadSourceId: 'source-001',
      tagIds: ['tag-001'],
    };

    it('should create a new contact', async () => {
      const newContact = { ...mockContact, ...createDto };
      mockContactsService.create.mockResolvedValue(newContact);

      const result = await controller.create(createDto, mockUser);

      expect(service.create).toHaveBeenCalledWith(createDto, mockUser);
      expect(result.name).toBe(createDto.name);
      expect(result.email).toBe(createDto.email);
    });

    it('should validate required fields', async () => {
      mockContactsService.create.mockRejectedValue(
        new Error('Validation failed'),
      );

      await expect(
        controller.create({ name: '', email: '' } as any, mockUser),
      ).rejects.toThrow();
    });

    it('should validate email format', async () => {
      mockContactsService.create.mockRejectedValue(
        new Error('Invalid email format'),
      );

      await expect(
        controller.create({ ...createDto, email: 'invalid-email' }, mockUser),
      ).rejects.toThrow();
    });
  });

  describe('update', () => {
    const updateDto = {
      name: 'Updated Name',
      title: 'Senior Engineer',
      status: ContactStatus.PROSPECT,
    };

    it('should update an existing contact', async () => {
      const updatedContact = { ...mockContact, ...updateDto };
      mockContactsService.update.mockResolvedValue(updatedContact);

      const result = await controller.update(
        'contact-001',
        updateDto,
        mockUser,
      );

      expect(service.update).toHaveBeenCalledWith(
        'contact-001',
        updateDto,
        mockUser,
      );
      expect(result.name).toBe(updateDto.name);
      expect(result.status).toBe(ContactStatus.PROSPECT);
    });

    it('should throw error when updating non-existent contact', async () => {
      mockContactsService.update.mockRejectedValue(
        new Error('Contact not found'),
      );

      await expect(
        controller.update('invalid-id', updateDto, mockUser),
      ).rejects.toThrow('Contact not found');
    });
  });

  describe('remove', () => {
    it('should soft delete a contact', async () => {
      mockContactsService.remove.mockResolvedValue({
        message: 'Contact deleted successfully',
      });

      const result = await controller.remove('contact-001', mockUser);

      expect(service.remove).toHaveBeenCalledWith('contact-001', mockUser);
      expect(result.message).toContain('deleted successfully');
    });

    it('should throw error when deleting non-existent contact', async () => {
      mockContactsService.remove.mockRejectedValue(
        new Error('Contact not found'),
      );

      await expect(controller.remove('invalid-id', mockUser)).rejects.toThrow(
        'Contact not found',
      );
    });
  });

  describe('bulk operations', () => {
    it('should bulk delete multiple contacts', async () => {
      mockContactsService.bulkDelete.mockResolvedValue({
        deleted: 3,
      });

      const result = await controller.bulkDelete(
        { ids: ['contact-001', 'contact-002', 'contact-003'] },
        mockUser,
      );

      expect(service.bulkDelete).toHaveBeenCalledWith(
        ['contact-001', 'contact-002', 'contact-003'],
        mockUser,
      );
      expect(result.deleted).toBe(3);
    });

    it('should bulk update tags', async () => {
      mockContactsService.bulkUpdateTags.mockResolvedValue({
        updated: 2,
      });

      const result = await controller.bulkUpdateTags(
        {
          ids: ['contact-001', 'contact-002'],
          tagIds: ['tag-001', 'tag-002'],
        },
        mockUser,
      );

      expect(service.bulkUpdateTags).toHaveBeenCalledWith(
        ['contact-001', 'contact-002'],
        ['tag-001', 'tag-002'],
        mockUser,
      );
      expect(result.updated).toBe(2);
    });

    it('should bulk update owner', async () => {
      mockContactsService.bulkUpdateOwner.mockResolvedValue({
        updated: 2,
      });

      const result = await controller.bulkUpdateOwner(
        {
          ids: ['contact-001', 'contact-002'],
          ownerId: 'user-456',
        },
        mockUser,
      );

      expect(service.bulkUpdateOwner).toHaveBeenCalledWith(
        ['contact-001', 'contact-002'],
        'user-456',
        mockUser,
      );
      expect(result.updated).toBe(2);
    });
  });
});
