import type { BadgeProps } from '@/shared/components/ui/Badge';
import type { SchoolAiStatus, UsageRange } from './types/aiTypes';

const RUPEES = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

export function formatRupees(value: number | null): string {
  return value === null ? '—' : RUPEES.format(value);
}

export const STATUS: Record<SchoolAiStatus, { label: string; tone: NonNullable<BadgeProps['tone']> }> = {
  live: { label: 'Live', tone: 'emerald' },
  school_inactive: { label: 'School not active', tone: 'slate' },
  platform_off: { label: 'Off for all schools', tone: 'rose' },
  school_off: { label: 'Turned off', tone: 'slate' },
  no_key: { label: 'Needs API key', tone: 'amber' },
  no_rates: { label: 'Needs model prices', tone: 'amber' },
  no_plan: { label: 'Needs a plan', tone: 'amber' },
  not_started: { label: 'Contract not started', tone: 'amber' },
  expired: { label: 'Contract ended', tone: 'rose' },
  suspended: { label: 'Plan suspended', tone: 'rose' },
  exhausted: { label: 'Allowance used up', tone: 'rose' },
};

export const FEATURE_LABELS: Record<string, string> = {
  chat: 'Student questions',
  pdf: 'Reading teacher PDFs',
  embed: 'Publishing teacher notes',
};

export const METRICS = {
  costInr: { label: 'AI cost', format: formatRupees },
  credits: { label: 'Credits', format: (value: number) => value.toLocaleString('en-IN') },
  requests: { label: 'AI requests', format: (value: number) => value.toLocaleString('en-IN') },
} as const;
export type Metric = keyof typeof METRICS;

export const RANGES: UsageRange[] = ['7d', '30d', '90d', 'contract'];

export function rangeOptions(contractLabel: string) {
  return [
    { value: '7d', label: '7 days' },
    { value: '30d', label: '30 days' },
    { value: '90d', label: '90 days' },
    { value: 'contract', label: contractLabel },
  ] as const satisfies ReadonlyArray<{ value: UsageRange; label: string }>;
}
