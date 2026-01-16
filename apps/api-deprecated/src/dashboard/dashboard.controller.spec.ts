import { Test, TestingModule } from '@nestjs/testing';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';

describe('DashboardController', () => {
  let controller: DashboardController;
  let service: DashboardService;

  const mockUser = {
    sub: 'user-123',
    email: 'test@example.com',
    organizationId: 'org-123',
    role: 'REP',
  };

  const mockDashboardStats = {
    pipelineMetrics: {
      totalValue: 247500,
      weightedValue: 128750,
      dealCount: 23,
      dealsByStage: [
        { stage: 'Prospect', count: 8, value: 85000 },
        { stage: 'Qualified', count: 6, value: 72000 },
        { stage: 'Proposal', count: 5, value: 58500 },
        { stage: 'Negotiation', count: 4, value: 32000 },
      ],
      closingThisMonth: {
        count: 8,
        value: 90500,
      },
    },
    performanceMetrics: {
      winRate: 68,
      closeRate: 42,
      revenueTarget: 150000,
      revenueAchieved: 98500,
      revenueProgress: 66,
      dealsWon: 12,
      dealsLost: 6,
      avgDealSize: 8208,
      avgSalesCycle: 28,
    },
    dealStages: [
      { id: 'stage-1', name: 'Prospect', probability: 10, order: 1 },
      { id: 'stage-2', name: 'Qualified', probability: 25, order: 2 },
      { id: 'stage-3', name: 'Proposal', probability: 50, order: 3 },
      { id: 'stage-4', name: 'Negotiation', probability: 75, order: 4 },
    ],
    deals: [],
    tasks: [],
    activities: [],
    atRiskAlerts: [],
  };

  const mockDashboardService = {
    getStats: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DashboardController],
      providers: [
        {
          provide: DashboardService,
          useValue: mockDashboardService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<DashboardController>(DashboardController);
    service = module.get<DashboardService>(DashboardService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getStats', () => {
    it('should return dashboard stats for authenticated user', async () => {
      mockDashboardService.getStats.mockResolvedValue(mockDashboardStats);

      const result = await controller.getStats(mockUser);

      expect(service.getStats).toHaveBeenCalledWith(mockUser);
      expect(result).toEqual(mockDashboardStats);
    });

    it('should filter data by role - REP sees only own data', async () => {
      const repUser = { ...mockUser, role: 'REP' };
      const repStats = { ...mockDashboardStats, dealCount: 5 };
      mockDashboardService.getStats.mockResolvedValue(repStats);

      const result = await controller.getStats(repUser);

      expect(service.getStats).toHaveBeenCalledWith(repUser);
      expect(result.pipelineMetrics.dealCount).toBe(5);
    });

    it('should return team data for MANAGER role', async () => {
      const managerUser = { ...mockUser, role: 'MANAGER' };
      const managerStats = { ...mockDashboardStats, dealCount: 15 };
      mockDashboardService.getStats.mockResolvedValue(managerStats);

      const result = await controller.getStats(managerUser);

      expect(service.getStats).toHaveBeenCalledWith(managerUser);
      expect(result.pipelineMetrics.dealCount).toBe(15);
    });

    it('should return all organization data for ADMIN role', async () => {
      const adminUser = { ...mockUser, role: 'ADMIN' };
      mockDashboardService.getStats.mockResolvedValue(mockDashboardStats);

      const result = await controller.getStats(adminUser);

      expect(service.getStats).toHaveBeenCalledWith(adminUser);
      expect(result.pipelineMetrics.dealCount).toBe(23);
    });

    it('should return empty state for new user with no data', async () => {
      const emptyStats = {
        ...mockDashboardStats,
        pipelineMetrics: {
          ...mockDashboardStats.pipelineMetrics,
          totalValue: 0,
          dealCount: 0,
          dealsByStage: [],
        },
        deals: [],
        tasks: [],
        activities: [],
        atRiskAlerts: [],
      };
      mockDashboardService.getStats.mockResolvedValue(emptyStats);

      const result = await controller.getStats(mockUser);

      expect(result.pipelineMetrics.dealCount).toBe(0);
      expect(result.deals).toHaveLength(0);
      expect(result.tasks).toHaveLength(0);
    });

    it('should include overdue tasks count', async () => {
      const statsWithTasks = {
        ...mockDashboardStats,
        tasks: [
          {
            id: 'task-1',
            title: 'Follow up',
            isOverdue: true,
            dueDate: '2024-01-10',
          },
          {
            id: 'task-2',
            title: 'Send proposal',
            isOverdue: false,
            dueDate: '2024-01-20',
          },
        ],
      };
      mockDashboardService.getStats.mockResolvedValue(statsWithTasks);

      const result = await controller.getStats(mockUser);

      const overdueTasks = result.tasks.filter((t) => t.isOverdue);
      expect(overdueTasks).toHaveLength(1);
    });

    it('should include at-risk alerts', async () => {
      const statsWithAlerts = {
        ...mockDashboardStats,
        atRiskAlerts: [
          {
            id: 'alert-1',
            type: 'stalled-deal',
            severity: 'high',
            title: 'Deal stalled for 26 days',
            description: 'Marketing Automation Setup has had no activity',
            daysStalled: 26,
            suggestedAction: 'Schedule re-engagement call',
          },
        ],
      };
      mockDashboardService.getStats.mockResolvedValue(statsWithAlerts);

      const result = await controller.getStats(mockUser);

      expect(result.atRiskAlerts).toHaveLength(1);
      expect(result.atRiskAlerts[0].severity).toBe('high');
    });
  });
});
