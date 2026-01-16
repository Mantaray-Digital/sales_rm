import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { Priority, Task, Prisma } from '@prisma/client';
import { TriggerService } from './trigger.service';

interface CreateTaskFromTemplateParams {
  organizationId: string;
  assigneeId: string;
  createdById: string;
  templateId: string;
  priority?: Priority;
  dueOffsetMinutes?: number;
  contactId?: string;
  accountId?: string;
  dealId?: string;
  sourceType: 'PLAYBOOK' | 'RULE' | 'MANUAL';
  sourceId: string;
}

interface DealStageChangeParams {
  organizationId: string;
  dealId: string;
  previousStageId: string | null;
  newStageId: string;
  ownerId: string;
  contactId: string;
  accountId: string;
}

@Injectable()
export class TaskAutomationService {
  private readonly logger = new Logger(TaskAutomationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly triggerService: TriggerService,
  ) {}

  async createTaskFromTemplate(params: CreateTaskFromTemplateParams): Promise<Task> {
    const template = await this.prisma.taskTemplate.findUnique({
      where: { id: params.templateId },
    });

    if (!template) {
      throw new Error(`Task template not found: ${params.templateId}`);
    }

    const dueDate = new Date();
    dueDate.setMinutes(dueDate.getMinutes() + (params.dueOffsetMinutes ?? 60));

    return this.prisma.task.create({
      data: {
        organizationId: params.organizationId,
        assigneeId: params.assigneeId,
        createdById: params.createdById,
        title: template.title,
        description: template.description,
        priority: params.priority ?? template.defaultPriority,
        dueDate,
        contactId: params.contactId,
        accountId: params.accountId,
        dealId: params.dealId,
        sourceType: params.sourceType,
        sourceId: params.sourceId,
      },
    });
  }

  async handleDealStageChange(params: DealStageChangeParams): Promise<Task[]> {
    const { organizationId, dealId, newStageId, ownerId, contactId, accountId } = params;

    const activePlaybooks = await this.prisma.playbook.findMany({
      where: {
        organizationId,
        isActive: true,
      },
      include: {
        stageConfigs: {
          where: {
            dealStageId: newStageId,
          },
          include: {
            steps: {
              orderBy: { order: 'asc' },
              include: {
                taskTemplate: true,
              },
            },
          },
        },
      },
    });

    const createdTasks: Task[] = [];

    for (const playbook of activePlaybooks) {
      for (const stageConfig of playbook.stageConfigs) {
        let previousDueDate = new Date();

        for (const step of stageConfig.steps) {
          let dueDate: Date;

          if (step.relativeTo === 'PREVIOUS_STEP' && createdTasks.length > 0) {
            dueDate = new Date(previousDueDate);
            dueDate.setMinutes(dueDate.getMinutes() + step.dueOffsetMinutes);
          } else {
            dueDate = new Date();
            dueDate.setMinutes(dueDate.getMinutes() + step.dueOffsetMinutes);
          }

          const task = await this.prisma.task.create({
            data: {
              organizationId,
              assigneeId: ownerId,
              createdById: ownerId,
              title: step.taskTemplate.title,
              description: step.taskTemplate.description,
              priority: step.taskTemplate.defaultPriority,
              dueDate,
              contactId,
              accountId,
              dealId,
              sourceType: 'PLAYBOOK',
              sourceId: step.id,
            },
          });

          createdTasks.push(task);
          previousDueDate = dueDate;

          this.logger.log(
            `Created task "${task.title}" from playbook "${playbook.name}" for deal ${dealId}`,
          );
        }
      }
    }

    return createdTasks;
  }

  async handleEventTrigger(
    organizationId: string,
    eventType: 'EVENT_BASED',
    entityData: {
      assigneeId: string;
      createdById: string;
      contactId?: string;
      accountId?: string;
      dealId?: string;
      [key: string]: unknown;
    },
  ): Promise<Task[]> {
    const triggeredRules = await this.triggerService.evaluateRulesForEvent(
      organizationId,
      eventType,
      entityData,
    );

    const createdTasks: Task[] = [];

    for (const triggered of triggeredRules) {
      const task = await this.createTaskFromTemplate({
        organizationId,
        assigneeId: entityData.assigneeId,
        createdById: entityData.createdById,
        templateId: triggered.templateId,
        priority: triggered.priority,
        dueOffsetMinutes: triggered.dueOffsetMinutes,
        contactId: entityData.contactId,
        accountId: entityData.accountId,
        dealId: entityData.dealId,
        sourceType: 'RULE',
        sourceId: triggered.ruleId,
      });

      createdTasks.push(task);
      this.logger.log(`Created task from rule "${triggered.ruleName}"`);
    }

    return createdTasks;
  }

  async handleKeywordTrigger(
    organizationId: string,
    text: string,
    entityData: {
      assigneeId: string;
      createdById: string;
      contactId?: string;
      accountId?: string;
      dealId?: string;
      [key: string]: unknown;
    },
  ): Promise<Task[]> {
    const triggeredRules = await this.triggerService.evaluateKeywordRules(
      organizationId,
      text,
      entityData,
    );

    const createdTasks: Task[] = [];

    for (const triggered of triggeredRules) {
      const task = await this.createTaskFromTemplate({
        organizationId,
        assigneeId: entityData.assigneeId,
        createdById: entityData.createdById,
        templateId: triggered.templateId,
        priority: triggered.priority,
        dueOffsetMinutes: triggered.dueOffsetMinutes,
        contactId: entityData.contactId,
        accountId: entityData.accountId,
        dealId: entityData.dealId,
        sourceType: 'RULE',
        sourceId: triggered.ruleId,
      });

      createdTasks.push(task);
      this.logger.log(`Created task from keyword rule "${triggered.ruleName}"`);
    }

    return createdTasks;
  }

  async cancelPendingPlaybookTasks(dealId: string, stageId?: string): Promise<number> {
    const whereClause: Prisma.TaskWhereInput = {
      dealId,
      sourceType: 'PLAYBOOK',
      status: 'TODO',
      deletedAt: null,
    };

    if (stageId) {
      const stageSteps = await this.prisma.playbookStep.findMany({
        where: {
          stageConfig: {
            dealStageId: stageId,
          },
        },
        select: { id: true },
      });

      whereClause.sourceId = { in: stageSteps.map((s) => s.id) };
    }

    const result = await this.prisma.task.updateMany({
      where: whereClause,
      data: {
        deletedAt: new Date(),
        skippedReason: 'Deal stage changed before completion',
      },
    });

    this.logger.log(`Cancelled ${result.count} pending playbook tasks for deal ${dealId}`);
    return result.count;
  }
}
