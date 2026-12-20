import type { ChipTone } from '@/shared/components/ui/Kit';
import type { SchoolAiStatus, UsageRange } from './types/aiTypes';

const RUPEES = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const WHOLE_RUPEES = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export function formatRupees(value: number | null): string {
  return value === null ? '–' : (Number.isInteger(value) ? WHOLE_RUPEES : RUPEES).format(value);
}

export const STATUS: Record<SchoolAiStatus, { label: string; tone: ChipTone }> = {
  live: { label: 'On', tone: 'blue' },
  school_inactive: { label: 'School not open', tone: 'grey' },
  platform_off: { label: 'Off for all schools', tone: 'grey' },
  school_off: { label: 'Off', tone: 'grey' },
  no_key: { label: 'Needs a key', tone: 'amber' },
  no_rates: { label: 'Needs model prices', tone: 'amber' },
  no_plan: { label: 'Needs a plan', tone: 'amber' },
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
