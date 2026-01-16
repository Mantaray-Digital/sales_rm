import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import type { EscalationThreshold } from '../escalation-policies/escalation-policies.service';
import type { Priority } from '@prisma/client';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR, { name: 'processTaskEscalations' })
  async processTaskEscalations() {
    this.logger.log('Processing task escalations...');

    const organizations = await this.prisma.organization.findMany({
      select: { id: true },
    });

    for (const org of organizations) {
      await this.processOrganizationEscalations(org.id);
    }

    this.logger.log('Task escalation processing complete');
  }

  private async processOrganizationEscalations(organizationId: string) {
    const defaultPolicy = await this.prisma.escalationPolicy.findFirst({
      where: { organizationId, isDefault: true },
    });

    if (!defaultPolicy) {
      return;
    }

    const thresholds = defaultPolicy.thresholds as unknown as EscalationThreshold[];
    if (!thresholds || thresholds.length === 0) {
      return;
    }

    const overdueTasks = await this.prisma.task.findMany({
      where: {
        organizationId,
        status: 'TODO',
        deletedAt: null,
        dueDate: { lt: new Date() },
        OR: [
          { snoozedUntil: null },
          { snoozedUntil: { lte: new Date() } },
        ],
      },
      include: {
        assignee: {
          include: {
            team: {
              include: {
                manager: true,
              },
            },
          },
        },
      },
    });

    for (const task of overdueTasks) {
      const overdueDays = Math.floor(
        (Date.now() - task.dueDate.getTime()) / (1000 * 60 * 60 * 24),
      );

      const applicableThresholds = thresholds
        .filter((t) => t.days <= overdueDays)
        .sort((a, b) => b.days - a.days);

      if (applicableThresholds.length === 0) {
        continue;
      }

      const currentThreshold = applicableThresholds[0];
      const expectedLevel = thresholds.indexOf(currentThreshold) + 1;

      if (task.escalationLevel >= expectedLevel) {
        continue;
      }

      const managerId = task.assignee.team?.managerId ?? null;

      await this.applyEscalation(
        {
          id: task.id,
          title: task.title,
          assigneeId: task.assigneeId,
          priority: task.priority,
          managerId,
        },
        currentThreshold,
        expectedLevel,
      );
    }
  }

  private async applyEscalation(
    task: {
      id: string;
      title: string;
      assigneeId: string;
      priority: Priority;
      managerId: string | null;
    },
    threshold: EscalationThreshold,
    level: number,
  ) {
    const updateData: {
      escalationLevel: number;
      lastEscalatedAt: Date;
      priority?: Priority;
    } = {
      escalationLevel: level,
      lastEscalatedAt: new Date(),
    };

    if (threshold.bumpPriority && task.priority !== 'HIGH') {
      const priorities: Priority[] = ['LOW', 'MEDIUM', 'HIGH'];
      const currentIndex = priorities.indexOf(task.priority);
      if (currentIndex < priorities.length - 1) {
        updateData.priority = priorities[currentIndex + 1];
      }
    }

    await this.prisma.task.update({
      where: { id: task.id },
      data: updateData,
    });

    await this.notificationsService.notifyTaskEscalated(
      task.assigneeId,
      task.title,
      task.id,
      level,
    );

    if (threshold.notifyManager && task.managerId) {
      await this.notificationsService.notifyManager(
        task.managerId,
        'Task Escalated',
        `Task "${task.title}" has been escalated to level ${level}`,
        `/tasks/${task.id}`,
      );
    }

    this.logger.log(`Escalated task ${task.id} to level ${level}`);
  }

  @Cron(CronExpression.EVERY_DAY_AT_8AM, { name: 'sendDueSoonReminders' })
  async sendDueSoonReminders() {
    this.logger.log('Sending due soon reminders...');

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(23, 59, 59, 999);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tasksDueSoon = await this.prisma.task.findMany({
      where: {
        status: 'TODO',
        deletedAt: null,
        dueDate: {
          gte: today,
          lte: tomorrow,
        },
        reminderSent: false,
      },
      include: {
        assignee: true,
      },
    });

    for (const task of tasksDueSoon) {
      const hoursUntilDue = Math.round(
        (task.dueDate.getTime() - Date.now()) / (1000 * 60 * 60),
      );

      await this.notificationsService.notifyTaskDueSoon(
        task.assigneeId,
        task.title,
        task.id,
        Math.max(hoursUntilDue, 0),
      );

      await this.prisma.task.update({
        where: { id: task.id },
        data: { reminderSent: true },
      });
    }

    this.logger.log(`Sent ${tasksDueSoon.length} due soon reminders`);
  }

  @Cron(CronExpression.EVERY_HOUR, { name: 'sendOverdueNotifications' })
  async sendOverdueNotifications() {
    this.logger.log('Processing overdue notifications...');

    const tasksNewlyOverdue = await this.prisma.task.findMany({
      where: {
        status: 'TODO',
        deletedAt: null,
        dueDate: { lt: new Date() },
        escalationLevel: 0,
        lastEscalatedAt: null,
      },
    });

    for (const task of tasksNewlyOverdue) {
      await this.notificationsService.notifyTaskOverdue(
        task.assigneeId,
        task.title,
        task.id,
      );
    }

    this.logger.log(`Notified ${tasksNewlyOverdue.length} newly overdue tasks`);
  }

  @Cron(CronExpression.EVERY_HOUR, { name: 'processTimedTriggerRules' })
  async processTimedTriggerRules() {
    this.logger.log('Processing time-based trigger rules...');

    const timeBasedRules = await this.prisma.triggerRule.findMany({
      where: {
        triggerType: 'TIME_BASED',
        isEnabled: true,
      },
      include: {
        taskTemplate: true,
        organization: true,
      },
    });

    this.logger.log(`Found ${timeBasedRules.length} time-based rules to evaluate`);
  }

  @Cron(CronExpression.EVERY_HOUR, { name: 'cleanupSnoozedTasks' })
  async cleanupSnoozedTasks() {
    this.logger.log('Cleaning up snoozed tasks...');

    const result = await this.prisma.task.updateMany({
      where: {
        snoozedUntil: { lte: new Date() },
        status: 'TODO',
      },
      data: {
        snoozedUntil: null,
      },
    });

    this.logger.log(`Unsnoozed ${result.count} tasks`);
  }
}
