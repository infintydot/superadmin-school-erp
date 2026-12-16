import { z } from 'zod';

export const onboardSchoolSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'School name must be at least 2 characters')
    .max(120, 'School name must be at most 120 characters'),
  slug: z
    .string()
    .trim()
    .min(3, 'Slug must be at least 3 characters')
    .max(40, 'Slug must be at most 40 characters')
    .regex(
      /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/,
      'Start with a letter; use lowercase letters, numbers, and single hyphens between them',
    ),
  planTier: z.enum(['basic', 'standard', 'premium']),
  billingCycle: z.enum(['monthly', 'yearly']),
  feeAmount: z.number('Enter a fee amount').min(0, 'Fee cannot be negative'),
  adminName: z
    .string()
    .trim()
    .min(2, 'Admin full name is required')
    .max(100, 'Admin name must be at most 100 characters'),
  adminEmail: z.string().trim().email('Enter a valid School Admin email'),
  adminPassword: z
    .string()
    .optional()
    .refine(
      (val) => !val || (val.length >= 8 && val.length <= 128),
      'If provided, password must be 8 to 128 characters',
    ),
});

export const updateTenantStatusSchema = z.object({
  status: z.enum(['active', 'suspended', 'archived']),
  reason: z
    .string()
    .trim()
    .min(3, 'Please provide a brief reason')
    .max(300, 'Reason must be at most 300 characters'),
});

export const updateSubscriptionSchema = z.object({
  planTier: z.enum(['basic', 'standard', 'premium']),
  billingCycle: z.enum(['monthly', 'yearly']),
  status: z.enum(['active', 'past_due', 'trialing', 'cancelled']),
  feeAmount: z.number('Enter a fee amount').min(0, 'Fee cannot be negative'),
  currency: z.string().trim().length(3, 'Use a 3-letter code such as INR').toUpperCase(),
  currentPeriodStart: z.string().min(1, 'Start date is required'),
  currentPeriodEnd: z.string().min(1, 'End date is required'),
  autoSuspendAt: z.string(),
}).refine((val) => val.currentPeriodEnd > val.currentPeriodStart, {
  path: ['currentPeriodEnd'],
  message: 'End date must be after the start date',
});

export const maintenanceNoticeSchema = z.object({
  title: z.string().trim().min(3, 'Title is required').max(120, 'Title must be at most 120 characters'),
  message: z
    .string()
    .trim()
    .min(5, 'Announcement message is required')
    .max(2000, 'Message must be at most 2000 characters'),
  severity: z.enum(['info', 'maintenance', 'critical']),
});

export type OnboardSchoolInput = z.infer<typeof onboardSchoolSchema>;
export type UpdateTenantStatusInput = z.infer<typeof updateTenantStatusSchema>;
export type UpdateSubscriptionInput = z.infer<typeof updateSubscriptionSchema>;
export type MaintenanceNoticeInput = z.infer<typeof maintenanceNoticeSchema>;
