import { Cron } from 'croner';
import { db } from '../db';

export function startScheduler() {
  console.log('📅 Starting scheduler...');

  // Every hour - process task escalations
  Cron('0 * * * *', async () => {
    console.log('[Scheduler] Processing task escalations...');
    await processTaskEscalations();
  });

  // Daily at 8am - send due soon reminders
  Cron('0 8 * * *', async () => {
    console.log('[Scheduler] Sending due soon reminders...');
    await sendDueSoonReminders();
  });

  // Every hour - send overdue notifications
  Cron('0 * * * *', async () => {
    console.log('[Scheduler] Processing overdue notifications...');
    await sendOverdueNotifications();
  });

  // Every hour - process time-based trigger rules
  Cron('0 * * * *', async () => {
    console.log('[Scheduler] Processing time-based trigger rules...');
    await processTimedTriggerRules();
  });

  // Every hour - cleanup snoozed tasks
  Cron('0 * * * *', async () => {
    console.log('[Scheduler] Cleaning up snoozed tasks...');
    await cleanupSnoozedTasks();
  });

  console.log('✅ Scheduler started');
}

async function processTaskEscalations() {
  const organizations = await db.organization.findMany({
    select: { id: true },
  });

  for (const org of organizations) {
    const defaultPolicy = await db.escalationPolicy.findFirst({
      where: { organizationId: org.id, isDefault: true },
    });

    if (!defaultPolicy) continue;

    const thresholds = defaultPolicy.thresholds as any[];
    if (!thresholds || thresholds.length === 0) continue;

    const overdueTasks = await db.task.findMany({
      where: {
        organizationId: org.id,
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
            team: { include: { manager: true } },
          },
        },
      },
    });

    for (const task of overdueTasks) {
      const overdueDays = Math.floor(
        (Date.now() - task.dueDate!.getTime()) / (1000 * 60 * 60 * 24)
      );

      const applicableThresholds = thresholds
        .filter((t) => t.days <= overdueDays)
        .sort((a, b) => b.days - a.days);

      if (applicableThresholds.length === 0) continue;

      const currentThreshold = applicableThresholds[0];
      const expectedLevel = thresholds.indexOf(currentThreshold) + 1;

      if (task.escalationLevel >= expectedLevel) continue;

      // Apply escalation
      const updateData: any = {
        escalationLevel: expectedLevel,
        lastEscalatedAt: new Date(),
      };

      if (currentThreshold.bumpPriority && task.priority !== 'HIGH') {
        const priorities = ['LOW', 'MEDIUM', 'HIGH'];
        const currentIndex = priorities.indexOf(task.priority);
        if (currentIndex < priorities.length - 1) {
          updateData.priority = priorities[currentIndex + 1];
        }
      }

      await db.task.update({
        where: { id: task.id },
        data: updateData,
      });

      // Create notification
      await db.notification.create({
        data: {
          userId: task.assigneeId,
          type: 'TASK_ESCALATED',
          title: 'Task Escalated',
          message: `Task "${task.title}" has been escalated to level ${expectedLevel}`,
          link: `/tasks/${task.id}`,
        },
      });

      console.log(`Escalated task ${task.id} to level ${expectedLevel}`);
    }
  }

  console.log('Task escalation processing complete');
}

async function sendDueSoonReminders() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(23, 59, 59, 999);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tasksDueSoon = await db.task.findMany({
    where: {
      status: 'TODO',
      deletedAt: null,
      dueDate: { gte: today, lte: tomorrow },
      reminderSent: false,
    },
    include: { assignee: true },
  });

  for (const task of tasksDueSoon) {
    const hoursUntilDue = Math.round(
      (task.dueDate!.getTime() - Date.now()) / (1000 * 60 * 60)
    );

    await db.notification.create({
      data: {
        userId: task.assigneeId,
        type: 'TASK_DUE_SOON',
        title: 'Task Due Soon',
        message: `Task "${task.title}" is due in ${Math.max(hoursUntilDue, 0)} hours`,
        link: `/tasks/${task.id}`,
      },
    });

    await db.task.update({
      where: { id: task.id },
      data: { reminderSent: true },
    });
  }

  console.log(`Sent ${tasksDueSoon.length} due soon reminders`);
}

async function sendOverdueNotifications() {
  const tasksNewlyOverdue = await db.task.findMany({
    where: {
      status: 'TODO',
      deletedAt: null,
      dueDate: { lt: new Date() },
      escalationLevel: 0,
      lastEscalatedAt: null,
    },
  });

  for (const task of tasksNewlyOverdue) {
    await db.notification.create({
      data: {
        userId: task.assigneeId,
        type: 'TASK_OVERDUE',
        title: 'Task Overdue',
        message: `Task "${task.title}" is now overdue`,
        link: `/tasks/${task.id}`,
      },
    });
  }

  console.log(`Notified ${tasksNewlyOverdue.length} newly overdue tasks`);
}

async function processTimedTriggerRules() {
  const timeBasedRules = await db.triggerRule.findMany({
    where: {
      triggerType: 'TIME_BASED',
      isEnabled: true,
    },
    include: {
      taskTemplate: true,
      organization: true,
    },
  });

  console.log(`Found ${timeBasedRules.length} time-based rules to evaluate`);
  // TODO: Implement time-based trigger rule processing
}

async function cleanupSnoozedTasks() {
  const result = await db.task.updateMany({
    where: {
      snoozedUntil: { lte: new Date() },
      status: 'TODO',
    },
    data: { snoozedUntil: null },
  });

  console.log(`Unsnoozed ${result.count} tasks`);
}
