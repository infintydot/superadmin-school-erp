import { z } from 'zod';

export const planSchema = z
  .object({
    packageName: z.string().nullable(),
    creditAllowance: z
      .number('Enter the credits for the year')
      .int('Use a whole number')
      .min(0, 'Credits cannot be negative')
      .max(100_000_000, 'That is more than the system allows'),
    contractStart: z.string().min(1, 'Start date is required'),
    contractEnd: z.string().min(1, 'End date is required'),
    priceAmountInr: z.number('Enter the price').min(0, 'Price cannot be negative').max(100_000_000, 'That price is too high'),
    taxPercent: z.number('Enter the tax').min(0, 'Tax cannot be negative').max(100, 'Tax cannot be over 100%'),
    priceIncludesTax: z.boolean(),
    status: z.enum(['active', 'suspended']),
  })
  .refine((plan) => plan.contractEnd >= plan.contractStart, {
    path: ['contractEnd'],
    message: 'End date must be on or after the start date',
  });
export type PlanInput = z.infer<typeof planSchema>;

export const packageSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(60, 'Use 60 characters or fewer'),
  maxUsers: z.number('Enter the number of users').int('Use a whole number').min(1, 'Use 1 or more').max(100_000, 'Use 1,00,000 or less'),
  /** Saved as credits. Questions are easier to sell and to compare. */
  questions: z.number('Enter the questions for the year').int('Use a whole number').min(1, 'Use 1 or more').max(10_000_000, 'That is more than the system allows'),
  priceAmountInr: z.number('Enter the price').min(0, 'Price cannot be negative').max(100_000_000, 'That price is too high'),
  taxPercent: z.number('Enter the tax').min(0, 'Tax cannot be negative').max(100, 'Tax cannot be over 100%'),
  priceIncludesTax: z.boolean(),
});
export type PackageInput = z.infer<typeof packageSchema>;

const credits = z.number('Enter a number').min(0, 'Cannot be negative').max(1000, 'Use 1,000 or less');
const price = z.number('Enter a number').min(0, 'Cannot be negative').max(1_000_000, 'Use 10,00,000 or less');

export const rateSchema = z.object({
  model: z.string().trim().min(1, 'Enter the model name').max(120, 'That name is too long'),
  kind: z.enum(['chat', 'embedding']),
  creditsPerThousandInput: credits,
  creditsPerThousandOutput: credits,
  pricePerMillionInputInr: price,
  pricePerMillionOutputInr: price,
});
export type RateInput = z.infer<typeof rateSchema>;
