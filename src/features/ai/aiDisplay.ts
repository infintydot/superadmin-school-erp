import type { ChipTone } from '@/shared/components/ui/Kit';
import type { ModelRate, SchoolAiStatus, UsageRange } from './types/aiTypes';

const RUPEES = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const WHOLE_RUPEES = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export function formatRupees(value: number | null): string {
  return value === null ? '–' : (Number.isInteger(value) ? WHOLE_RUPEES : RUPEES).format(value);
}

/** An average question with its answer. Only used to show credits in words people know. */
export const CREDITS_PER_QUESTION = 10;

export function questionsFor(credits: number): number {
  return Math.floor(credits / CREDITS_PER_QUESTION);
}

/**
 * Starting numbers for a model without a price, at ₹97.7 to the dollar. The credits are the same as before the
 * move to Claude, so a school's package is worth as many questions as when it was sold.
 */
export const SUGGESTED_RATES: Partial<Record<string, Omit<ModelRate, 'model' | 'kind'>>> = {
  'claude-haiku-5-5': {
    creditsPerThousandInput: 0.59,
    creditsPerThousandOutput: 4.89,
    pricePerMillionInputInr: 9.77,
    pricePerMillionOutputInr: 48.85,
  },
};

/** Price without tax. */
export function netPrice(input: { priceAmountInr: number; taxPercent: number; priceIncludesTax: boolean }): number {
  return input.priceIncludesTax ? input.priceAmountInr / (1 + input.taxPercent / 100) : input.priceAmountInr;
}

/**
 * Normally a credit is worth a few paise. More credits per 1,000 tokens than rupees per 1 million tokens makes it
 * worth almost nothing, which happens when the two pairs of numbers are typed into each other's boxes.
 */
export function ratesLookSwapped(rate: ModelRate): boolean {
  return rate.pricePerMillionOutputInr > 0 && rate.creditsPerThousandOutput > rate.pricePerMillionOutputInr;
}

/** The most one credit can cost with this model. Null when its prices cannot tell. */
export function costPerCredit(rate: ModelRate | undefined): number | null {
  if (!rate || ratesLookSwapped(rate)) return null;
  const costs = [
    { price: rate.pricePerMillionInputInr, credits: rate.creditsPerThousandInput },
    { price: rate.pricePerMillionOutputInr, credits: rate.creditsPerThousandOutput },
  ].flatMap(({ price, credits }) => (credits > 0 ? [price / 1000 / credits] : []));
  return costs.length > 0 ? Math.max(...costs) : null;
}

export const STATUS: Record<SchoolAiStatus, { label: string; tone: ChipTone }> = {
  live: { label: 'On', tone: 'blue' },
  school_inactive: { label: 'School not open', tone: 'grey' },
  platform_off: { label: 'Off for all schools', tone: 'grey' },
  school_off: { label: 'Off', tone: 'grey' },
  no_key: { label: 'Needs a key', tone: 'amber' },
  no_rates: { label: 'Needs model prices', tone: 'amber' },
  no_plan: { label: 'Needs a package', tone: 'amber' },
  not_started: { label: 'Plan not started', tone: 'amber' },
  expired: { label: 'Plan ended', tone: 'amber' },
  suspended: { label: 'Plan suspended', tone: 'amber' },
  exhausted: { label: 'Credits used up', tone: 'amber' },
};

export const FEATURE_LABELS: Record<string, string> = {
  chat: 'Student questions',
  pdf: 'Reading teacher PDFs',
  embed: 'Publishing teacher notes',
};

export const METRICS = {
  costInr: { label: 'AI cost', format: formatRupees },
  credits: { label: 'Credits', format: (value: number) => value.toLocaleString('en-IN') },
  requests: { label: 'Requests', format: (value: number) => value.toLocaleString('en-IN') },
} as const;
export type Metric = keyof typeof METRICS;

export const RANGES: UsageRange[] = ['7d', '30d', '90d', 'contract'];

export function rangeOptions(contractLabel: string) {
  return [
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: '90d', label: 'Last 90 days' },
    { value: 'contract', label: contractLabel },
  ] as const satisfies ReadonlyArray<{ value: UsageRange; label: string }>;
}
