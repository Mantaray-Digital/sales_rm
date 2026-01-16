import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { TriggerType, Priority } from '@prisma/client';
import type { RuleCondition } from '../trigger-rules/trigger-rules.service';

interface EntityData {
  [key: string]: unknown;
}

interface TriggeredTask {
  templateId: string;
  priority: Priority;
  dueOffsetMinutes: number;
  ruleId: string;
  ruleName: string;
}

@Injectable()
export class TriggerService {
  private readonly logger = new Logger(TriggerService.name);

  constructor(private readonly prisma: PrismaService) {}

  async evaluateRulesForEvent(
    organizationId: string,
    triggerType: TriggerType,
    entityData: EntityData,
  ): Promise<TriggeredTask[]> {
    const enabledRules = await this.prisma.triggerRule.findMany({
      where: {
        organizationId,
        triggerType,
        isEnabled: true,
      },
      include: {
        taskTemplate: true,
      },
    });

    const triggeredTasks: TriggeredTask[] = [];

    for (const rule of enabledRules) {
      const conditions = rule.conditions as unknown as RuleCondition[];
      const allConditionsMet = this.evaluateConditions(conditions, entityData);

      if (allConditionsMet) {
        this.logger.log(`Rule "${rule.name}" triggered for entity`);
        triggeredTasks.push({
          templateId: rule.taskTemplateId,
          priority: rule.priorityOverride ?? rule.taskTemplate.defaultPriority,
          dueOffsetMinutes: rule.dueOffsetMinutes,
          ruleId: rule.id,
          ruleName: rule.name,
        });
      }
    }

    return triggeredTasks;
  }

  private evaluateConditions(conditions: RuleCondition[], data: EntityData): boolean {
    if (!conditions || conditions.length === 0) {
      return true;
    }

    return conditions.every((condition) => this.evaluateCondition(condition, data));
  }

  private evaluateCondition(condition: RuleCondition, data: EntityData): boolean {
    const fieldValue = this.getNestedValue(data, condition.field);
    const targetValue = condition.value;

    switch (condition.operator) {
      case 'equals':
        return fieldValue === targetValue;

      case 'notEquals':
        return fieldValue !== targetValue;

      case 'contains':
        if (typeof fieldValue === 'string' && typeof targetValue === 'string') {
          return fieldValue.toLowerCase().includes(targetValue.toLowerCase());
        }
        if (Array.isArray(fieldValue)) {
          return fieldValue.includes(targetValue);
        }
        return false;

      case 'greaterThan':
        if (typeof fieldValue === 'number' && typeof targetValue === 'number') {
          return fieldValue > targetValue;
        }
        return false;

      case 'lessThan':
        if (typeof fieldValue === 'number' && typeof targetValue === 'number') {
          return fieldValue < targetValue;
        }
        return false;

      case 'isEmpty':
        return (
          fieldValue === null ||
          fieldValue === undefined ||
          fieldValue === '' ||
          (Array.isArray(fieldValue) && fieldValue.length === 0)
        );

      case 'isNotEmpty':
        return (
          fieldValue !== null &&
          fieldValue !== undefined &&
          fieldValue !== '' &&
          (!Array.isArray(fieldValue) || fieldValue.length > 0)
        );

      default:
        this.logger.warn(`Unknown operator: ${condition.operator}`);
        return false;
    }
  }

  private getNestedValue(obj: EntityData, path: string): unknown {
    const keys = path.split('.');
    let current: unknown = obj;

    for (const key of keys) {
      if (current === null || current === undefined) {
        return undefined;
      }
      if (typeof current === 'object') {
        current = (current as Record<string, unknown>)[key];
      } else {
        return undefined;
      }
    }

    return current;
  }

  async evaluateKeywordRules(
    organizationId: string,
    text: string,
    entityData: EntityData,
  ): Promise<TriggeredTask[]> {
    const keywordRules = await this.prisma.triggerRule.findMany({
      where: {
        organizationId,
        triggerType: 'KEYWORD',
        isEnabled: true,
      },
      include: {
        taskTemplate: true,
      },
    });

    const triggeredTasks: TriggeredTask[] = [];
    const lowercaseText = text.toLowerCase();

    for (const rule of keywordRules) {
      const conditions = rule.conditions as unknown as RuleCondition[];

      const keywordCondition = conditions.find(
        (c) => c.field === 'keyword' || c.field === 'keywords',
      );

      if (keywordCondition && typeof keywordCondition.value === 'string') {
        const keywords = keywordCondition.value.split(',').map((k) => k.trim().toLowerCase());
        const matchFound = keywords.some((keyword) => lowercaseText.includes(keyword));

        if (matchFound) {
          const otherConditions = conditions.filter(
            (c) => c.field !== 'keyword' && c.field !== 'keywords',
          );
          const otherConditionsMet = this.evaluateConditions(otherConditions, entityData);

          if (otherConditionsMet) {
            this.logger.log(`Keyword rule "${rule.name}" triggered`);
            triggeredTasks.push({
              templateId: rule.taskTemplateId,
              priority: rule.priorityOverride ?? rule.taskTemplate.defaultPriority,
              dueOffsetMinutes: rule.dueOffsetMinutes,
              ruleId: rule.id,
              ruleName: rule.name,
            });
          }
        }
      }
    }

    return triggeredTasks;
  }
}
