# Activities Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement user-initiated activity logging (calls, emails, meetings, notes) with deal integration.

**Architecture:** Extend existing Activities backend with CRUD endpoints. Create LogActivityModal for consistent logging from Activities page and Deal drawer. Wire up pre-built ActivitiesTasks component.

**Tech Stack:** NestJS (backend), Next.js 14 (frontend), Prisma, React

---

## Task 1: Backend - Add Create Activity Endpoint

**Files:**
- Modify: `apps/api/src/activities/activities.controller.ts`
- Modify: `apps/api/src/activities/activities.service.ts`

**Step 1: Add DTO and create method to service**

In `activities.service.ts`, add after existing methods:

```typescript
interface CreateActivityParams {
  organizationId: string;
  userId: string;
  type: ActivityType;
  subject: string;
  description?: string;
  outcome?: Outcome;
  duration?: number;
  occurredAt?: Date;
  dealId?: string;
  contactId?: string;
  accountId?: string;
}

async create(params: CreateActivityParams) {
  return this.prisma.activity.create({
    data: {
      organizationId: params.organizationId,
      userId: params.userId,
      type: params.type,
      subject: params.subject,
      description: params.description || '',
      outcome: params.outcome,
      duration: params.duration,
      occurredAt: params.occurredAt || new Date(),
      dealId: params.dealId,
      contactId: params.contactId,
      accountId: params.accountId,
    },
    include: {
      user: { select: { id: true, name: true, avatarUrl: true } },
      deal: { select: { id: true, name: true } },
      contact: { select: { id: true, name: true } },
      account: { select: { id: true, name: true } },
    },
  });
}
```

**Step 2: Add POST endpoint to controller**

In `activities.controller.ts`, add imports and endpoint:

```typescript
import { Controller, Get, Post, Body, Param, Query, UseGuards } from '@nestjs/common';
import { ActivityType, Outcome } from '@prisma/client';
import { IsString, IsOptional, IsEnum, IsNumber, IsDateString } from 'class-validator';

class CreateActivityDto {
  @IsEnum(['CALL', 'EMAIL', 'MEETING', 'NOTE'])
  type: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE';

  @IsString()
  subject: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(['POSITIVE', 'NEUTRAL', 'NEGATIVE'])
  outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';

  @IsOptional()
  @IsNumber()
  duration?: number;

  @IsOptional()
  @IsDateString()
  occurredAt?: string;

  @IsOptional()
  @IsString()
  dealId?: string;

  @IsOptional()
  @IsString()
  contactId?: string;

  @IsOptional()
  @IsString()
  accountId?: string;
}

// Add this endpoint in the controller class:
@Post()
async createActivity(
  @CurrentUser() user: JwtPayload,
  @Body() dto: CreateActivityDto,
) {
  return this.activitiesService.create({
    organizationId: user.organizationId,
    userId: user.sub,
    type: dto.type as ActivityType,
    subject: dto.subject,
    description: dto.description,
    outcome: dto.outcome as Outcome | undefined,
    duration: dto.duration,
    occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : undefined,
    dealId: dto.dealId,
    contactId: dto.contactId,
    accountId: dto.accountId,
  });
}
```

**Step 3: Test manually**

```bash
# Start API server
cd apps/api && pnpm dev

# Test with curl (use valid auth token)
curl -X POST http://localhost:3002/api/v1/activities \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"type":"CALL","subject":"Test call"}'
```

**Step 4: Commit**

```bash
git add apps/api/src/activities/
git commit -m "feat(api): add create activity endpoint"
```

---

## Task 2: Backend - Add Update and Delete Endpoints

**Files:**
- Modify: `apps/api/src/activities/activities.controller.ts`
- Modify: `apps/api/src/activities/activities.service.ts`

**Step 1: Add update and delete methods to service**

```typescript
async findOne(id: string, organizationId: string) {
  const activity = await this.prisma.activity.findFirst({
    where: { id, organizationId, deletedAt: null },
    include: {
      user: { select: { id: true, name: true, avatarUrl: true } },
      deal: { select: { id: true, name: true } },
      contact: { select: { id: true, name: true } },
      account: { select: { id: true, name: true } },
    },
  });
  if (!activity) {
    throw new NotFoundException('Activity not found');
  }
  return activity;
}

async update(
  id: string,
  organizationId: string,
  data: Partial<CreateActivityParams>,
) {
  await this.findOne(id, organizationId); // Verify exists
  return this.prisma.activity.update({
    where: { id },
    data: {
      ...(data.subject && { subject: data.subject }),
      ...(data.description !== undefined && { description: data.description }),
      ...(data.outcome && { outcome: data.outcome }),
      ...(data.duration !== undefined && { duration: data.duration }),
      ...(data.occurredAt && { occurredAt: data.occurredAt }),
    },
    include: {
      user: { select: { id: true, name: true, avatarUrl: true } },
      deal: { select: { id: true, name: true } },
      contact: { select: { id: true, name: true } },
      account: { select: { id: true, name: true } },
    },
  });
}

async delete(id: string, organizationId: string) {
  await this.findOne(id, organizationId); // Verify exists
  return this.prisma.activity.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
}
```

Add import at top: `import { NotFoundException } from '@nestjs/common';`

**Step 2: Add controller endpoints**

```typescript
import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';

class UpdateActivityDto {
  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(['POSITIVE', 'NEUTRAL', 'NEGATIVE'])
  outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';

  @IsOptional()
  @IsNumber()
  duration?: number;

  @IsOptional()
  @IsDateString()
  occurredAt?: string;
}

@Get(':id')
async getActivity(
  @CurrentUser() user: JwtPayload,
  @Param('id') id: string,
) {
  return this.activitiesService.findOne(id, user.organizationId);
}

@Patch(':id')
async updateActivity(
  @CurrentUser() user: JwtPayload,
  @Param('id') id: string,
  @Body() dto: UpdateActivityDto,
) {
  return this.activitiesService.update(id, user.organizationId, {
    subject: dto.subject,
    description: dto.description,
    outcome: dto.outcome as Outcome | undefined,
    duration: dto.duration,
    occurredAt: dto.occurredAt ? new Date(dto.occurredAt) : undefined,
  });
}

@Delete(':id')
async deleteActivity(
  @CurrentUser() user: JwtPayload,
  @Param('id') id: string,
) {
  return this.activitiesService.delete(id, user.organizationId);
}
```

**Step 3: Commit**

```bash
git add apps/api/src/activities/
git commit -m "feat(api): add update and delete activity endpoints"
```

---

## Task 3: Backend - Add List Activities with Filters

**Files:**
- Modify: `apps/api/src/activities/activities.service.ts`
- Modify: `apps/api/src/activities/activities.controller.ts`

**Step 1: Add filtered list method to service**

```typescript
interface ListActivitiesParams {
  organizationId: string;
  type?: ActivityType[];
  dealId?: string;
  contactId?: string;
  accountId?: string;
  userId?: string;
  from?: Date;
  to?: Date;
  includeSystem?: boolean;
  limit?: number;
  offset?: number;
}

private readonly USER_ACTIVITY_TYPES: ActivityType[] = ['CALL', 'EMAIL', 'MEETING', 'NOTE'];

async list(params: ListActivitiesParams) {
  const where: any = {
    organizationId: params.organizationId,
    deletedAt: null,
  };

  if (params.type?.length) {
    where.type = { in: params.type };
  } else if (params.includeSystem === false) {
    where.type = { in: this.USER_ACTIVITY_TYPES };
  }

  if (params.dealId) where.dealId = params.dealId;
  if (params.contactId) where.contactId = params.contactId;
  if (params.accountId) where.accountId = params.accountId;
  if (params.userId) where.userId = params.userId;

  if (params.from || params.to) {
    where.occurredAt = {};
    if (params.from) where.occurredAt.gte = params.from;
    if (params.to) where.occurredAt.lte = params.to;
  }

  const [activities, total] = await Promise.all([
    this.prisma.activity.findMany({
      where,
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
        deal: { select: { id: true, name: true } },
        contact: { select: { id: true, name: true } },
        account: { select: { id: true, name: true } },
      },
      orderBy: { occurredAt: 'desc' },
      take: params.limit || 20,
      skip: params.offset || 0,
    }),
    this.prisma.activity.count({ where }),
  ]);

  return { data: activities, total };
}
```

**Step 2: Update controller GET endpoint**

Replace existing `getRecentActivities` with:

```typescript
@Get()
async listActivities(
  @CurrentUser() user: JwtPayload,
  @Query('type') type?: string,
  @Query('dealId') dealId?: string,
  @Query('contactId') contactId?: string,
  @Query('accountId') accountId?: string,
  @Query('userId') userId?: string,
  @Query('from') from?: string,
  @Query('to') to?: string,
  @Query('includeSystem') includeSystem?: string,
  @Query('limit') limit?: string,
  @Query('offset') offset?: string,
) {
  return this.activitiesService.list({
    organizationId: user.organizationId,
    type: type ? type.split(',') as ActivityType[] : undefined,
    dealId,
    contactId,
    accountId,
    userId,
    from: from ? new Date(from) : undefined,
    to: to ? new Date(to) : undefined,
    includeSystem: includeSystem !== 'false',
    limit: limit ? parseInt(limit, 10) : undefined,
    offset: offset ? parseInt(offset, 10) : undefined,
  });
}
```

**Step 3: Commit**

```bash
git add apps/api/src/activities/
git commit -m "feat(api): add filtered activities list endpoint"
```

---

## Task 4: Frontend - Create Activities Actions

**Files:**
- Create: `apps/web/src/app/(app)/activities/actions.ts`

**Step 1: Create actions file**

```typescript
'use server';

import { revalidatePath } from 'next/cache';
import { api } from '@/lib/api-client';

export interface Activity {
  id: string;
  type: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE' | 'STAGE_CHANGE' | 'VALUE_CHANGE' | 'DEAL_WON' | 'DEAL_LOST' | 'DEAL_CREATED' | 'DEAL_REOPENED';
  subject: string;
  description: string;
  outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  duration?: number;
  occurredAt: string;
  user: { id: string; name: string; avatarUrl?: string };
  deal?: { id: string; name: string };
  contact?: { id: string; name: string };
  account?: { id: string; name: string };
}

export async function getActivities(params?: {
  type?: string;
  dealId?: string;
  includeSystem?: boolean;
  limit?: number;
  offset?: number;
}) {
  try {
    const queryParams: Record<string, string> = {};
    if (params?.type) queryParams.type = params.type;
    if (params?.dealId) queryParams.dealId = params.dealId;
    if (params?.includeSystem !== undefined) queryParams.includeSystem = String(params.includeSystem);
    if (params?.limit) queryParams.limit = String(params.limit);
    if (params?.offset) queryParams.offset = String(params.offset);

    const result = await api.get<{ data: Activity[]; total: number }>('/activities', queryParams);
    return { success: true, data: result.data, total: result.total };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to fetch activities' };
  }
}

export async function createActivity(data: {
  type: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE';
  subject: string;
  description?: string;
  outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  duration?: number;
  occurredAt?: string;
  dealId?: string;
  contactId?: string;
  accountId?: string;
}) {
  try {
    const result = await api.post<Activity>('/activities', data);
    revalidatePath('/activities');
    revalidatePath('/pipeline');
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to create activity' };
  }
}

export async function updateActivity(id: string, data: {
  subject?: string;
  description?: string;
  outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  duration?: number;
  occurredAt?: string;
}) {
  try {
    const result = await api.patch<Activity>(`/activities/${id}`, data);
    revalidatePath('/activities');
    revalidatePath('/pipeline');
    return { success: true, data: result };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to update activity' };
  }
}

export async function deleteActivity(id: string) {
  try {
    await api.delete(`/activities/${id}`);
    revalidatePath('/activities');
    revalidatePath('/pipeline');
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || 'Failed to delete activity' };
  }
}
```

**Step 2: Commit**

```bash
git add apps/web/src/app/\(app\)/activities/actions.ts
git commit -m "feat(web): add activities server actions"
```

---

## Task 5: Frontend - Create LogActivityModal Component

**Files:**
- Create: `apps/web/src/components/sections/activities-tasks/LogActivityModal.tsx`
- Modify: `apps/web/src/components/sections/activities-tasks/index.ts`

**Step 1: Create LogActivityModal component**

```typescript
'use client';

import { useState, useEffect } from 'react';
import {
  X,
  Phone,
  Mail,
  Calendar,
  FileText,
  ThumbsUp,
  Minus,
  ThumbsDown,
  Loader2,
  AlertCircle,
  Clock,
} from 'lucide-react';

interface Deal {
  id: string;
  name: string;
}

interface Contact {
  id: string;
  name: string;
}

interface Account {
  id: string;
  name: string;
}

interface LogActivityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    type: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE';
    subject: string;
    description?: string;
    outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
    duration?: number;
    occurredAt?: string;
    dealId?: string;
    contactId?: string;
    accountId?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  preselectedDeal?: Deal;
  preselectedContact?: Contact;
  preselectedAccount?: Account;
  deals?: Deal[];
  contacts?: Contact[];
  accounts?: Account[];
}

const ACTIVITY_TYPES = [
  { type: 'CALL' as const, icon: Phone, label: 'Call', placeholder: 'Call with...' },
  { type: 'EMAIL' as const, icon: Mail, label: 'Email', placeholder: 'Email about...' },
  { type: 'MEETING' as const, icon: Calendar, label: 'Meeting', placeholder: 'Meeting to discuss...' },
  { type: 'NOTE' as const, icon: FileText, label: 'Note', placeholder: 'Note about...' },
];

export function LogActivityModal({
  isOpen,
  onClose,
  onSubmit,
  preselectedDeal,
  preselectedContact,
  preselectedAccount,
  deals = [],
  contacts = [],
  accounts = [],
}: LogActivityModalProps) {
  const [type, setType] = useState<'CALL' | 'EMAIL' | 'MEETING' | 'NOTE' | null>(null);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [outcome, setOutcome] = useState<'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' | null>(null);
  const [duration, setDuration] = useState<number | ''>('');
  const [occurredAt, setOccurredAt] = useState('');
  const [dealId, setDealId] = useState('');
  const [contactId, setContactId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setType(null);
      setSubject('');
      setDescription('');
      setOutcome(null);
      setDuration('');
      setOccurredAt('');
      setDealId(preselectedDeal?.id || '');
      setContactId(preselectedContact?.id || '');
      setAccountId(preselectedAccount?.id || '');
      setError(null);
    }
  }, [isOpen, preselectedDeal, preselectedContact, preselectedAccount]);

  const handleSubmit = async () => {
    if (!type || !subject.trim()) {
      setError('Please select a type and enter a subject');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const result = await onSubmit({
      type,
      subject: subject.trim(),
      description: description.trim() || undefined,
      outcome: outcome || undefined,
      duration: duration ? Number(duration) : undefined,
      occurredAt: occurredAt || undefined,
      dealId: dealId || undefined,
      contactId: contactId || undefined,
      accountId: accountId || undefined,
    });

    setIsSubmitting(false);

    if (result.success) {
      onClose();
    } else {
      setError(result.error || 'Failed to log activity');
    }
  };

  const selectedType = ACTIVITY_TYPES.find((t) => t.type === type);
  const showDuration = type === 'CALL' || type === 'MEETING';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-900 rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-zinc-200 dark:border-zinc-800">
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            Log Activity
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          {/* Activity Type */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-3">
              Activity Type
            </label>
            <div className="grid grid-cols-4 gap-2">
              {ACTIVITY_TYPES.map(({ type: t, icon: Icon, label }) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`flex flex-col items-center gap-2 p-3 rounded-lg border-2 transition-all ${
                    type === t
                      ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                      : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-xs font-medium">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Subject */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={selectedType?.placeholder || 'Enter subject...'}
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Description (optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Add details..."
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
            />
          </div>

          {/* Outcome */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              Outcome (optional)
            </label>
            <div className="flex gap-2">
              {[
                { value: 'POSITIVE' as const, icon: ThumbsUp, label: 'Positive', color: 'green' },
                { value: 'NEUTRAL' as const, icon: Minus, label: 'Neutral', color: 'zinc' },
                { value: 'NEGATIVE' as const, icon: ThumbsDown, label: 'Negative', color: 'red' },
              ].map(({ value, icon: Icon, label, color }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setOutcome(outcome === value ? null : value)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all ${
                    outcome === value
                      ? `border-${color}-500 bg-${color}-50 dark:bg-${color}-950/30 text-${color}-700 dark:text-${color}-300`
                      : 'border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-sm">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Duration (for Call/Meeting) */}
          {showDuration && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                <Clock className="w-4 h-4 inline mr-1" />
                Duration (optional)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value ? parseInt(e.target.value, 10) : '')}
                  min={0}
                  placeholder="0"
                  className="w-24 px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <span className="text-sm text-zinc-600 dark:text-zinc-400">minutes</span>
              </div>
            </div>
          )}

          {/* Occurred At */}
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
              When (optional, defaults to now)
            </label>
            <input
              type="datetime-local"
              value={occurredAt}
              onChange={(e) => setOccurredAt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>

          {/* Link to Deal */}
          {!preselectedDeal && deals.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Link to Deal (optional)
              </label>
              <select
                value={dealId}
                onChange={(e) => setDealId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <option value="">Select a deal...</option>
                {deals.map((deal) => (
                  <option key={deal.id} value={deal.id}>{deal.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Preselected Deal Display */}
          {preselectedDeal && (
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">
                Linked Deal
              </label>
              <div className="px-3 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100">
                {preselectedDeal.name}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || !type || !subject.trim()}
            className="px-4 py-2 text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors disabled:bg-zinc-400 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Logging...
              </>
            ) : (
              'Log Activity'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
```

**Step 2: Update index.ts**

```typescript
export { ActivitiesTasks } from './ActivitiesTasks';
export { LogActivityModal } from './LogActivityModal';
```

**Step 3: Commit**

```bash
git add apps/web/src/components/sections/activities-tasks/
git commit -m "feat(web): add LogActivityModal component"
```

---

## Task 6: Frontend - Build Activities Page

**Files:**
- Modify: `apps/web/src/app/(app)/activities/page.tsx`
- Create: `apps/web/src/app/(app)/activities/ActivitiesClient.tsx`

**Step 1: Create ActivitiesClient component**

```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogActivityModal } from '@/components/sections/activities-tasks/LogActivityModal';
import { createActivity, deleteActivity, Activity } from './actions';
import {
  Plus,
  Phone,
  Mail,
  Calendar,
  FileText,
  GitCommit,
  TrendingUp,
  Trophy,
  XCircle,
  RotateCcw,
  ThumbsUp,
  Minus,
  ThumbsDown,
  Trash2,
  MoreHorizontal,
} from 'lucide-react';

interface Deal {
  id: string;
  name: string;
}

interface ActivitiesClientProps {
  initialActivities: Activity[];
  deals: Deal[];
}

export function ActivitiesClient({ initialActivities, deals }: ActivitiesClientProps) {
  const router = useRouter();
  const [activities, setActivities] = useState(initialActivities);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [showSystemActivities, setShowSystemActivities] = useState(true);

  const USER_TYPES = ['CALL', 'EMAIL', 'MEETING', 'NOTE'];

  const filteredActivities = showSystemActivities
    ? activities
    : activities.filter((a) => USER_TYPES.includes(a.type));

  const getActivityIcon = (type: Activity['type']) => {
    switch (type) {
      case 'CALL': return Phone;
      case 'EMAIL': return Mail;
      case 'MEETING': return Calendar;
      case 'NOTE': return FileText;
      case 'STAGE_CHANGE': return GitCommit;
      case 'VALUE_CHANGE': return TrendingUp;
      case 'DEAL_WON': return Trophy;
      case 'DEAL_LOST': return XCircle;
      case 'DEAL_CREATED': return Plus;
      case 'DEAL_REOPENED': return RotateCcw;
      default: return FileText;
    }
  };

  const getOutcomeIcon = (outcome?: string) => {
    switch (outcome) {
      case 'POSITIVE': return <ThumbsUp className="w-3.5 h-3.5 text-green-600" />;
      case 'NEGATIVE': return <ThumbsDown className="w-3.5 h-3.5 text-red-600" />;
      case 'NEUTRAL': return <Minus className="w-3.5 h-3.5 text-zinc-500" />;
      default: return null;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const handleLogActivity = async (data: Parameters<typeof createActivity>[0]) => {
    const result = await createActivity(data);
    if (result.success && result.data) {
      setActivities((prev) => [result.data!, ...prev]);
    }
    return result;
  };

  const handleDeleteActivity = async (id: string) => {
    if (!confirm('Delete this activity?')) return;
    const result = await deleteActivity(id);
    if (result.success) {
      setActivities((prev) => prev.filter((a) => a.id !== id));
    }
  };

  const isUserActivity = (type: string) => USER_TYPES.includes(type);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                Activities
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                Track all interactions and updates
              </p>
            </div>
            <button
              onClick={() => setIsLogModalOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-colors"
            >
              <Plus className="w-4 h-4" />
              Log Activity
            </button>
          </div>

          {/* Toggle */}
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => setShowSystemActivities(true)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                showSystemActivities
                  ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              All Activities
            </button>
            <button
              onClick={() => setShowSystemActivities(false)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                !showSystemActivities
                  ? 'bg-orange-100 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              User Activities
            </button>
          </div>
        </div>
      </div>

      {/* Activity Feed */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        {filteredActivities.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 mx-auto text-zinc-400 mb-4" />
            <h3 className="text-lg font-medium text-zinc-900 dark:text-zinc-100 mb-2">
              No activities yet
            </h3>
            <p className="text-zinc-600 dark:text-zinc-400 mb-4">
              Start by logging your first activity
            </p>
            <button
              onClick={() => setIsLogModalOpen(true)}
              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium transition-colors"
            >
              Log Activity
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredActivities.map((activity) => {
              const Icon = getActivityIcon(activity.type);
              return (
                <div
                  key={activity.id}
                  className="bg-white dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 p-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-5 h-5 text-zinc-600 dark:text-zinc-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">
                          {activity.subject}
                        </span>
                        {getOutcomeIcon(activity.outcome)}
                      </div>
                      {activity.description && (
                        <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-2">
                          {activity.description}
                        </p>
                      )}
                      <div className="flex items-center gap-3 text-xs text-zinc-500">
                        <span>{activity.user.name}</span>
                        <span>{formatDate(activity.occurredAt)}</span>
                        {activity.duration && <span>{activity.duration}m</span>}
                        {activity.deal && (
                          <button
                            onClick={() => router.push(`/pipeline?deal=${activity.deal!.id}`)}
                            className="text-orange-600 hover:underline"
                          >
                            {activity.deal.name}
                          </button>
                        )}
                      </div>
                    </div>
                    {isUserActivity(activity.type) && (
                      <button
                        onClick={() => handleDeleteActivity(activity.id)}
                        className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <LogActivityModal
        isOpen={isLogModalOpen}
        onClose={() => setIsLogModalOpen(false)}
        onSubmit={handleLogActivity}
        deals={deals}
      />
    </div>
  );
}
```

**Step 2: Update page.tsx**

```typescript
import { ActivitiesClient } from './ActivitiesClient';
import { getActivities } from './actions';
import { api } from '@/lib/api-client';

export default async function ActivitiesPage() {
  const [activitiesResult, dealsResponse] = await Promise.all([
    getActivities({ limit: 50 }),
    api.get<any[]>('/deals/pipeline').catch(() => []),
  ]);

  // Extract deals from pipeline response
  const pipelineArray = Array.isArray(dealsResponse) ? dealsResponse : [];
  const deals: { id: string; name: string }[] = [];
  pipelineArray.forEach((stageData: any) => {
    if (stageData.deals && Array.isArray(stageData.deals)) {
      stageData.deals.forEach((deal: any) => {
        deals.push({ id: deal.id, name: deal.name });
      });
    }
  });

  return (
    <ActivitiesClient
      initialActivities={activitiesResult.success ? activitiesResult.data || [] : []}
      deals={deals}
    />
  );
}
```

**Step 3: Commit**

```bash
git add apps/web/src/app/\(app\)/activities/
git commit -m "feat(web): implement activities page with feed and logging"
```

---

## Task 7: Frontend - Integrate Log Activity into Deal Drawer

**Files:**
- Modify: `apps/web/src/components/sections/pipeline-deals/PipelineDeals.tsx`
- Modify: `apps/web/src/app/(app)/pipeline/PipelineClient.tsx`

**Step 1: Add Log Activity button to Deal Drawer Activity tab**

In `PipelineDeals.tsx`, find the Activity tab content and add a Log Activity button at the top:

```typescript
// Add to imports
import { LogActivityModal } from '@/components/sections/activities-tasks/LogActivityModal';

// Add state near other state declarations
const [isLogActivityOpen, setIsLogActivityOpen] = useState(false);

// In the Activity tab section, add button before the activity list:
<div className="flex items-center justify-between mb-4">
  <h4 className="font-medium text-zinc-900 dark:text-zinc-100">Activity History</h4>
  <button
    onClick={() => setIsLogActivityOpen(true)}
    className="flex items-center gap-1 text-sm text-orange-600 hover:text-orange-700"
  >
    <Plus className="w-4 h-4" />
    Log Activity
  </button>
</div>

// Add modal at end of component, before closing tags:
{detailDeal && (
  <LogActivityModal
    isOpen={isLogActivityOpen}
    onClose={() => setIsLogActivityOpen(false)}
    onSubmit={async (data) => {
      if (onLogActivity) {
        return onLogActivity({ ...data, dealId: detailDeal.id });
      }
      return { success: false, error: 'Not implemented' };
    }}
    preselectedDeal={{ id: detailDeal.id, name: detailDeal.title }}
  />
)}
```

**Step 2: Add onLogActivity prop to PipelineDealsProps**

In `types.ts`:

```typescript
onLogActivity?: (data: {
  type: 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE';
  subject: string;
  description?: string;
  outcome?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';
  duration?: number;
  occurredAt?: string;
  dealId?: string;
}) => Promise<{ success: boolean; error?: string }>;
```

**Step 3: Wire up in PipelineClient**

```typescript
// Add import
import { createActivity } from '../activities/actions';

// Add handler
const handleLogActivity = async (data: Parameters<typeof createActivity>[0]) => {
  const result = await createActivity(data);
  if (result.success && selectedDealId) {
    // Refresh activities for the deal
    const activitiesResult = await getActivitiesForDeal(selectedDealId);
    if (activitiesResult.success && activitiesResult.data) {
      setDealActivities(activitiesResult.data);
    }
  }
  return result;
};

// Pass to PipelineDeals
<PipelineDeals
  {...props}
  onLogActivity={handleLogActivity}
  // ... other props
/>
```

**Step 4: Commit**

```bash
git add apps/web/src/components/sections/pipeline-deals/
git add apps/web/src/app/\(app\)/pipeline/
git commit -m "feat(web): add Log Activity to Deal drawer"
```

---

## Success Criteria

- [ ] Can create activities via POST /activities
- [ ] Can update/delete activities via PATCH/DELETE
- [ ] Can filter activities by type, deal, includeSystem
- [ ] Activities page shows chronological feed
- [ ] Toggle filters between all vs user activities
- [ ] LogActivityModal works from Activities page
- [ ] LogActivityModal works from Deal drawer (deal pre-linked)
- [ ] New activities appear in Deal audit trail
- [ ] Can delete user-logged activities
- [ ] System events remain read-only
