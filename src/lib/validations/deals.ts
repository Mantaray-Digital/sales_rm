import { z } from 'zod';

export const dealSchema = z.object({
  name: z
    .string()
    .min(1, 'Deal name is required')
    .max(200, 'Deal name must be less than 200 characters'),
  value: z
    .number()
    .min(0, 'Deal value must be positive')
    .optional(),
  expectedCloseDate: z
    .number()
    .optional(),
  notes: z
    .string()
    .max(5000, 'Notes must be less than 5000 characters')
    .optional(),
});

export const taskSchema = z.object({
  title: z
    .string()
    .min(1, 'Task title is required')
    .max(200, 'Task title must be less than 200 characters'),
  description: z
    .string()
    .max(2000, 'Description must be less than 2000 characters')
    .optional(),
  priority: z
    .enum(['HIGH', 'MEDIUM', 'LOW'])
    .default('MEDIUM'),
  dueDate: z
    .number()
    .optional(),
});

export const activitySchema = z.object({
  type: z
    .enum(['CALL', 'EMAIL', 'MEETING', 'NOTE']),
  subject: z
    .string()
    .min(1, 'Subject is required')
    .max(200, 'Subject must be less than 200 characters'),
  description: z
    .string()
    .max(5000, 'Description must be less than 5000 characters')
    .optional(),
  outcome: z
    .enum(['POSITIVE', 'NEUTRAL', 'NEGATIVE'])
    .optional(),
  duration: z
    .number()
    .int()
    .min(0, 'Duration must be positive')
    .optional(),
});

export const leadSchema = z.object({
  firstName: z
    .string()
    .max(50, 'First name must be less than 50 characters')
    .optional(),
  lastName: z
    .string()
    .max(50, 'Last name must be less than 50 characters')
    .optional(),
  email: z
    .string()
    .email('Please enter a valid email address')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .max(30, 'Phone must be less than 30 characters')
    .optional(),
  company: z
    .string()
    .max(100, 'Company must be less than 100 characters')
    .optional(),
  jobTitle: z
    .string()
    .max(100, 'Job title must be less than 100 characters')
    .optional(),
  temperature: z
    .enum(['HOT', 'WARM', 'COLD'])
    .optional(),
  priority: z
    .enum(['HIGH', 'MEDIUM', 'LOW'])
    .optional(),
  notes: z
    .string()
    .max(5000, 'Notes must be less than 5000 characters')
    .optional(),
});

export type DealInput = z.infer<typeof dealSchema>;
export type TaskInput = z.infer<typeof taskSchema>;
export type ActivityInput = z.infer<typeof activitySchema>;
export type LeadInput = z.infer<typeof leadSchema>;
