import { z } from 'zod';

const phoneRegex = /^[+]?[(]?[0-9]{1,3}[)]?[-\s.]?[0-9]{1,4}[-\s.]?[0-9]{1,4}[-\s.]?[0-9]{1,9}$/;
const urlRegex = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;

export const contactSchema = z.object({
  firstName: z
    .string()
    .min(1, 'First name is required')
    .max(50, 'First name must be less than 50 characters'),
  lastName: z
    .string()
    .min(1, 'Last name is required')
    .max(50, 'Last name must be less than 50 characters'),
  email: z
    .string()
    .email('Please enter a valid email address')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .regex(phoneRegex, 'Please enter a valid phone number')
    .optional()
    .or(z.literal('')),
  jobTitle: z
    .string()
    .max(100, 'Job title must be less than 100 characters')
    .optional(),
  status: z
    .enum(['LEAD', 'PROSPECT', 'CUSTOMER', 'CHURNED', 'INACTIVE'])
    .default('LEAD'),
  temperature: z
    .enum(['HOT', 'WARM', 'COLD'])
    .optional(),
  linkedinUrl: z
    .string()
    .regex(urlRegex, 'Please enter a valid URL')
    .optional()
    .or(z.literal('')),
  notes: z
    .string()
    .max(5000, 'Notes must be less than 5000 characters')
    .optional(),
});

export const accountSchema = z.object({
  name: z
    .string()
    .min(1, 'Account name is required')
    .max(100, 'Account name must be less than 100 characters'),
  website: z
    .string()
    .regex(urlRegex, 'Please enter a valid URL')
    .optional()
    .or(z.literal('')),
  industry: z
    .string()
    .max(50, 'Industry must be less than 50 characters')
    .optional(),
  employeeCount: z
    .number()
    .int()
    .min(0, 'Employee count must be positive')
    .optional(),
  annualRevenue: z
    .number()
    .min(0, 'Annual revenue must be positive')
    .optional(),
  phone: z
    .string()
    .regex(phoneRegex, 'Please enter a valid phone number')
    .optional()
    .or(z.literal('')),
  address: z
    .string()
    .max(200, 'Address must be less than 200 characters')
    .optional(),
  city: z
    .string()
    .max(100, 'City must be less than 100 characters')
    .optional(),
  state: z
    .string()
    .max(100, 'State must be less than 100 characters')
    .optional(),
  country: z
    .string()
    .max(100, 'Country must be less than 100 characters')
    .optional(),
  postalCode: z
    .string()
    .max(20, 'Postal code must be less than 20 characters')
    .optional(),
  notes: z
    .string()
    .max(5000, 'Notes must be less than 5000 characters')
    .optional(),
});

export type ContactInput = z.infer<typeof contactSchema>;
export type AccountInput = z.infer<typeof accountSchema>;
