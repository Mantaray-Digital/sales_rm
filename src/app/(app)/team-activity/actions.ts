'use server';

import { api } from '@/lib/api-client';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: 'ADMIN' | 'MANAGER' | 'REP';
}

export interface ActivityLog {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  changes: Record<string, any> | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    avatarUrl: string | null;
    role: string;
  };
}

export interface ActivitySummary {
  period: 'day' | 'week' | 'month';
  startDate: string;
  endDate: string;
  byUser: Array<{
    user: { id: string; name: string; avatarUrl: string | null } | undefined;
    count: number;
  }>;
  byEntityType: Array<{
    entityType: string;
    count: number;
  }>;
  byAction: Array<{
    action: string;
    count: number;
  }>;
}

export interface TeamActivityQuery {
  page?: number;
  limit?: number;
  userId?: string;
  entityType?: string;
  action?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface TeamActivityResponse {
  data: ActivityLog[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export async function getTeamActivity(query: TeamActivityQuery = {}): Promise<TeamActivityResponse> {
  return api.get<TeamActivityResponse>('/team-activity', query);
}

export async function getActivitySummary(period: 'day' | 'week' | 'month' = 'week'): Promise<ActivitySummary> {
  return api.get<ActivitySummary>('/team-activity/summary', { period });
}

export async function getTeamMembers(): Promise<TeamMember[]> {
  return api.get<TeamMember[]>('/team-activity/members');
}
