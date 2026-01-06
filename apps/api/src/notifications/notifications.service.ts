import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { NotificationType } from '@prisma/client';
import type { JwtPayload } from '../auth/interfaces/jwt-payload.interface';

interface CreateNotificationParams {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
}

interface BulkNotificationParams {
  userIds: string[];
  type: NotificationType;
  title: string;
  message: string;
  actionUrl?: string;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async findAll(user: JwtPayload, unreadOnly = false) {
    return this.prisma.notification.findMany({
      where: {
        userId: user.sub,
        ...(unreadOnly ? { isRead: false } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async getUnreadCount(user: JwtPayload): Promise<number> {
    return this.prisma.notification.count({
      where: {
        userId: user.sub,
        isRead: false,
      },
    });
  }

  async markAsRead(id: string, user: JwtPayload) {
    const notification = await this.prisma.notification.findFirst({
      where: { id, userId: user.sub },
    });

    if (!notification) {
      return null;
    }

    return this.prisma.notification.update({
      where: { id },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }

  async markAllAsRead(user: JwtPayload): Promise<number> {
    const result = await this.prisma.notification.updateMany({
      where: {
        userId: user.sub,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return result.count;
  }

  async create(params: CreateNotificationParams) {
    const notification = await this.prisma.notification.create({
      data: {
        userId: params.userId,
        type: params.type,
        title: params.title,
        message: params.message,
        actionUrl: params.actionUrl,
      },
    });

    this.logger.log(`Created notification for user ${params.userId}: ${params.title}`);
    return notification;
  }

  async createBulk(params: BulkNotificationParams) {
    const notifications = await this.prisma.notification.createMany({
      data: params.userIds.map((userId) => ({
        userId,
        type: params.type,
        title: params.title,
        message: params.message,
        actionUrl: params.actionUrl,
      })),
    });

    this.logger.log(`Created ${notifications.count} notifications: ${params.title}`);
    return notifications.count;
  }

  async notifyTaskAssigned(
    userId: string,
    taskTitle: string,
    assignedBy: string,
    taskId: string,
  ) {
    return this.create({
      userId,
      type: 'TASK_ASSIGNED',
      title: 'New Task Assigned',
      message: `${assignedBy} assigned you a task: "${taskTitle}"`,
      actionUrl: `/tasks/${taskId}`,
    });
  }

  async notifyTaskOverdue(userId: string, taskTitle: string, taskId: string) {
    return this.create({
      userId,
      type: 'TASK_OVERDUE',
      title: 'Task Overdue',
      message: `Task "${taskTitle}" is now overdue`,
      actionUrl: `/tasks/${taskId}`,
    });
  }

  async notifyTaskDueSoon(userId: string, taskTitle: string, taskId: string, hoursLeft: number) {
    return this.create({
      userId,
      type: 'TASK_DUE_SOON',
      title: 'Task Due Soon',
      message: `Task "${taskTitle}" is due in ${hoursLeft} hours`,
      actionUrl: `/tasks/${taskId}`,
    });
  }

  async notifyTaskEscalated(
    userId: string,
    taskTitle: string,
    taskId: string,
    escalationLevel: number,
  ) {
    return this.create({
      userId,
      type: 'TASK_ESCALATED',
      title: 'Task Escalated',
      message: `Task "${taskTitle}" has been escalated to level ${escalationLevel}`,
      actionUrl: `/tasks/${taskId}`,
    });
  }

  async notifyManager(
    managerId: string,
    title: string,
    message: string,
    actionUrl?: string,
  ) {
    return this.create({
      userId: managerId,
      type: 'MANAGER_ALERT',
      title,
      message,
      actionUrl,
    });
  }

  async notifyDealAtRisk(userId: string, dealName: string, dealId: string, reason: string) {
    return this.create({
      userId,
      type: 'DEAL_AT_RISK',
      title: 'Deal At Risk',
      message: `Deal "${dealName}" is at risk: ${reason}`,
      actionUrl: `/deals/${dealId}`,
    });
  }

  async delete(id: string, user: JwtPayload) {
    const notification = await this.prisma.notification.findFirst({
      where: { id, userId: user.sub },
    });

    if (!notification) {
      return null;
    }

    await this.prisma.notification.delete({
      where: { id },
    });

    return { message: 'Notification deleted' };
  }

  async deleteAll(user: JwtPayload): Promise<number> {
    const result = await this.prisma.notification.deleteMany({
      where: { userId: user.sub },
    });

    return result.count;
  }
}
