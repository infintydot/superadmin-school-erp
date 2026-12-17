import { z } from 'zod';

/** Embedding sizes the Gemini embedding model supports. Must match the backend list. */
export const EMBEDDING_SIZES = [256, 512, 768, 1024, 1536, 3072] as const;

export const planSchema = z
  .object({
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
