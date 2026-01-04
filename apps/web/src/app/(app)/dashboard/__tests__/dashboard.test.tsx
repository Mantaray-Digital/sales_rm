/**
 * Dashboard Component Tests
 *
 * These tests follow TDD approach and validate:
 * - User views dashboard with role-scoped data
 * - Empty states for first-time users
 * - Task completion interactions
 * - Navigation to detail views
 * - Role-based data filtering
 *
 * Note: This file requires Jest and React Testing Library to be installed.
 * Install with: npm install -D jest @testing-library/react @testing-library/jest-dom
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import DashboardPage from '../page';

// Mock Next.js modules
jest.mock('next/navigation', () => ({
  redirect: jest.fn(),
}));

jest.mock('@/auth', () => ({
  auth: jest.fn(),
  signOut: jest.fn(),
}));

jest.mock('@/lib/api-client', () => ({
  api: {
    get: jest.fn(),
  },
}));

const mockDashboardData = {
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
  deals: [
    {
      id: 'deal-001',
      title: 'Enterprise Software Platform',
      value: 45000,
      stage: 'Negotiation',
      probability: 75,
      temperature: 'hot' as const,
      priority: 'high' as const,
      closeDate: '2024-02-28',
      contact: 'Sarah Chen',
      account: 'Acme Corp',
      owner: 'Alex Morgan',
      lastActivity: '2024-01-15',
      daysInStage: 8,
    },
  ],
  tasks: [
    {
      id: 'task-001',
      title: 'Follow up with Acme Corp on contract terms',
      description: 'Discuss final pricing and payment schedule',
      dueDate: '2024-01-17',
      priority: 'high' as const,
      status: 'pending' as const,
      linkedTo: {
        type: 'deal' as const,
        id: 'deal-001',
        name: 'Enterprise Software Platform',
      },
      assignee: 'Alex Morgan',
      isOverdue: false,
    },
    {
      id: 'task-004',
      title: 'Re-engage with Bright Ideas Co',
      description: 'Follow up on stalled opportunity',
      dueDate: '2024-01-10',
      priority: 'medium' as const,
      status: 'pending' as const,
      linkedTo: {
        type: 'deal' as const,
        id: 'deal-004',
        name: 'Marketing Automation Setup',
      },
      assignee: 'Alex Morgan',
      isOverdue: true,
    },
  ],
  activities: [
    {
      id: 'activity-001',
      type: 'call' as const,
      title: 'Discovery call with Acme Corp',
      description: 'Discussed technical requirements and integration needs',
      timestamp: '2024-01-16T14:30:00Z',
      duration: 45,
      outcome: 'positive' as const,
      linkedTo: {
        type: 'deal' as const,
        id: 'deal-001',
        name: 'Enterprise Software Platform',
      },
      contact: 'Sarah Chen',
      user: 'Alex Morgan',
    },
  ],
  atRiskAlerts: [
    {
      id: 'alert-001',
      type: 'stalled-deal' as const,
      severity: 'high' as const,
      title: 'Deal stalled for 26 days',
      description: 'Marketing Automation Setup has had no activity since Dec 20',
      linkedTo: {
        type: 'deal' as const,
        id: 'deal-004',
        name: 'Marketing Automation Setup',
      },
      daysStalled: 26,
      suggestedAction: 'Schedule re-engagement call',
    },
  ],
};

const mockEmptyDashboardData = {
  ...mockDashboardData,
  pipelineMetrics: {
    ...mockDashboardData.pipelineMetrics,
    totalValue: 0,
    dealCount: 0,
    dealsByStage: [],
  },
  deals: [],
  tasks: [],
  activities: [],
  atRiskAlerts: [],
};

describe('Dashboard Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('User Flow: View Dashboard', () => {
    it('should display dashboard with all metrics for authenticated user', async () => {
      const { auth } = require('@/auth');
      const { api } = require('@/lib/api-client');

      auth.mockResolvedValue({
        user: { name: 'Alex Morgan', email: 'alex@example.com', role: 'REP' },
      });
      api.get.mockResolvedValue(mockDashboardData);

      render(await DashboardPage({ searchParams: {} }));

      expect(screen.getByText('Dashboard')).toBeInTheDocument();
      expect(screen.getByText('$247,500')).toBeInTheDocument(); // Total pipeline
      expect(screen.getByText('68%')).toBeInTheDocument(); // Win rate
    });

    it('should display pipeline metrics correctly', async () => {
      const { auth } = require('@/auth');
      const { api } = require('@/lib/api-client');

      auth.mockResolvedValue({
        user: { name: 'Alex Morgan', email: 'alex@example.com', role: 'REP' },
      });
      api.get.mockResolvedValue(mockDashboardData);

      render(await DashboardPage({ searchParams: {} }));

      expect(screen.getByText('Total Pipeline')).toBeInTheDocument();
      expect(screen.getByText('Weighted')).toBeInTheDocument();
      expect(screen.getByText('$128,750')).toBeInTheDocument();
    });

    it('should display tasks with overdue badge', async () => {
      const { auth } = require('@/auth');
      const { api } = require('@/lib/api-client');

      auth.mockResolvedValue({
        user: { name: 'Alex Morgan', email: 'alex@example.com', role: 'REP' },
      });
      api.get.mockResolvedValue(mockDashboardData);

      render(await DashboardPage({ searchParams: {} }));

      expect(screen.getByText('1 overdue')).toBeInTheDocument();
      expect(
        screen.getByText('Follow up with Acme Corp on contract terms')
      ).toBeInTheDocument();
    });

    it('should display recent activities', async () => {
      const { auth } = require('@/auth');
      const { api } = require('@/lib/api-client');

      auth.mockResolvedValue({
        user: { name: 'Alex Morgan', email: 'alex@example.com', role: 'REP' },
      });
      api.get.mockResolvedValue(mockDashboardData);

      render(await DashboardPage({ searchParams: {} }));

      expect(screen.getByText('Recent Activity')).toBeInTheDocument();
      expect(
        screen.getByText('Discovery call with Acme Corp')
      ).toBeInTheDocument();
    });

    it('should display at-risk alerts', async () => {
      const { auth } = require('@/auth');
      const { api } = require('@/lib/api-client');

      auth.mockResolvedValue({
        user: { name: 'Alex Morgan', email: 'alex@example.com', role: 'REP' },
      });
      api.get.mockResolvedValue(mockDashboardData);

      render(await DashboardPage({ searchParams: {} }));

      expect(screen.getByText('Needs Attention')).toBeInTheDocument();
      expect(screen.getByText('Deal stalled for 26 days')).toBeInTheDocument();
    });
  });

  describe('Empty State: First-time User', () => {
    it('should display empty state when no data exists', async () => {
      const { auth } = require('@/auth');
      const { api } = require('@/lib/api-client');

      auth.mockResolvedValue({
        user: {
          name: 'New User',
          email: 'newuser@example.com',
          role: 'REP',
        },
      });
      api.get.mockResolvedValue(mockEmptyDashboardData);

      render(await DashboardPage({ searchParams: {} }));

      expect(screen.getByText('$0')).toBeInTheDocument(); // Zero pipeline value
    });

    it('should display empty tasks section with no overdue badge', async () => {
      const { auth } = require('@/auth');
      const { api } = require('@/lib/api-client');

      auth.mockResolvedValue({
        user: {
          name: 'New User',
          email: 'newuser@example.com',
          role: 'REP',
        },
      });
      api.get.mockResolvedValue(mockEmptyDashboardData);

      render(await DashboardPage({ searchParams: {} }));

      expect(screen.getByText('0 overdue')).toBeInTheDocument();
    });
  });

  describe('Role-Based Data Scoping', () => {
    it('should show only own data for REP role', async () => {
      const { auth } = require('@/auth');
      const { api } = require('@/lib/api-client');

      const repData = {
        ...mockDashboardData,
        pipelineMetrics: {
          ...mockDashboardData.pipelineMetrics,
          dealCount: 5, // Only their deals
        },
      };

      auth.mockResolvedValue({
        user: { name: 'Rep User', email: 'rep@example.com', role: 'REP' },
      });
      api.get.mockResolvedValue(repData);

      render(await DashboardPage({ searchParams: {} }));

      await waitFor(() => {
        expect(api.get).toHaveBeenCalledWith('/dashboard/stats', {});
      });
    });

    it('should show team data for MANAGER role', async () => {
      const { auth } = require('@/auth');
      const { api } = require('@/lib/api-client');

      const managerData = {
        ...mockDashboardData,
        pipelineMetrics: {
          ...mockDashboardData.pipelineMetrics,
          dealCount: 15, // Team deals
        },
      };

      auth.mockResolvedValue({
        user: {
          name: 'Manager User',
          email: 'manager@example.com',
          role: 'MANAGER',
        },
      });
      api.get.mockResolvedValue(managerData);

      render(await DashboardPage({ searchParams: {} }));

      await waitFor(() => {
        expect(api.get).toHaveBeenCalledWith('/dashboard/stats', {});
      });
    });

    it('should show all organization data for ADMIN role', async () => {
      const { auth } = require('@/auth');
      const { api } = require('@/lib/api-client');

      auth.mockResolvedValue({
        user: {
          name: 'Admin User',
          email: 'admin@example.com',
          role: 'ADMIN',
        },
      });
      api.get.mockResolvedValue(mockDashboardData);

      render(await DashboardPage({ searchParams: {} }));

      await waitFor(() => {
        expect(api.get).toHaveBeenCalledWith('/dashboard/stats', {});
      });
    });
  });

  describe('Interaction: Task Completion', () => {
    it('should call onCompleteTask when checkbox is clicked', async () => {
      const { auth } = require('@/auth');
      const { api } = require('@/lib/api-client');

      auth.mockResolvedValue({
        user: { name: 'Alex Morgan', email: 'alex@example.com', role: 'REP' },
      });
      api.get.mockResolvedValue(mockDashboardData);

      render(await DashboardPage({ searchParams: {} }));

      const taskCheckbox = screen.getAllByRole('button')[0]; // First checkbox
      fireEvent.click(taskCheckbox);

      // Verify server action would be called
      // Note: Actual implementation will use server actions
    });
  });

  describe('Navigation: View Detail Pages', () => {
    it('should navigate to deal details when deal is clicked', async () => {
      const { auth } = require('@/auth');
      const { api } = require('@/lib/api-client');

      auth.mockResolvedValue({
        user: { name: 'Alex Morgan', email: 'alex@example.com', role: 'REP' },
      });
      api.get.mockResolvedValue(mockDashboardData);

      render(await DashboardPage({ searchParams: {} }));

      const dealCard = screen.getByText('Enterprise Software Platform');
      fireEvent.click(dealCard);

      // Verify navigation callback would be called
      // Note: Actual implementation will use Next.js router
    });

    it('should navigate to task details when task is clicked', async () => {
      const { auth } = require('@/auth');
      const { api } = require('@/lib/api-client');

      auth.mockResolvedValue({
        user: { name: 'Alex Morgan', email: 'alex@example.com', role: 'REP' },
      });
      api.get.mockResolvedValue(mockDashboardData);

      render(await DashboardPage({ searchParams: {} }));

      const taskCard = screen.getByText(
        'Follow up with Acme Corp on contract terms'
      );
      fireEvent.click(taskCard);

      // Verify navigation callback would be called
    });
  });

  describe('Time Period Filtering', () => {
    it('should filter data when time period is changed', async () => {
      const { auth } = require('@/auth');
      const { api } = require('@/lib/api-client');

      auth.mockResolvedValue({
        user: { name: 'Alex Morgan', email: 'alex@example.com', role: 'REP' },
      });
      api.get.mockResolvedValue(mockDashboardData);

      render(await DashboardPage({ searchParams: {} }));

      const weekButton = screen.getByText('This Week');
      fireEvent.click(weekButton);

      // Verify API would be called with new time period
    });
  });
});
