import type { ChipTone } from '@/shared/components/ui/Kit';
import { addDays, todayIso } from '@/shared/lib/labels';
import type { SchoolTenantSummary } from './types/superAdminTypes';

/** How a school stands with its payment. A higher rank needs attention sooner. */
export function billingState(school: SchoolTenantSummary): { label: string; tone: ChipTone; rank: number } {
  const plan = school.subscription;
  const end = plan?.currentPeriodEnd?.slice(0, 10) ?? '';
  const today = todayIso();
  if (school.status === 'suspended') return { label: 'Suspended', tone: 'dark', rank: 4 };
  if (school.status === 'archived') return { label: 'Closed', tone: 'grey', rank: 0 };
  if (!plan) return { label: 'No plan', tone: 'amber', rank: 3 };
  if (plan.status === 'past_due') return { label: 'Late', tone: 'amber', rank: 6 };
  if (plan.status === 'cancelled') return { label: 'Cancelled', tone: 'grey', rank: 2 };
  if (end && end < today) return { label: 'Ended', tone: 'amber', rank: 5 };
  if (plan.status === 'trialing') return { label: 'Trial', tone: 'violet', rank: 2 };
  if (end && end <= addDays(today, 7)) return { label: 'Renews soon', tone: 'violet', rank: 3 };
  return { label: 'Paid', tone: 'blue', rank: 1 };
}

/** Late schools that lose access when the owner suspends late schools. The server uses the same rule. */
export function canSuspendNow(school: SchoolTenantSummary): boolean {
  const from = school.subscription?.autoSuspendAt;
  return school.status === 'active' && school.subscription?.status === 'past_due' && Boolean(from) && new Date(from!) <= new Date();
}

export function daysLate(school: SchoolTenantSummary): number {
  const end = school.subscription?.currentPeriodEnd;
  return end ? Math.max(0, Math.floor((Date.parse(`${todayIso()}T00:00:00Z`) - Date.parse(`${end.slice(0, 10)}T00:00:00Z`)) / 86_400_000)) : 0;
}

export const SCHOOL_STATUS: Record<string, { label: string; tone: ChipTone }> = {
  active: { label: 'Active', tone: 'blue' },
  suspended: { label: 'Suspended', tone: 'dark' },
  archived: { label: 'Closed', tone: 'grey' },
  provisioning: { label: 'Being set up', tone: 'violet' },
};

export const PLANS = [
  { value: 'basic', label: 'Basic' },
  { value: 'standard', label: 'Standard' },
  { value: 'premium', label: 'Premium' },
] as const;
export const CYCLES = [
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
] as const;

const EVENTS: Record<string, string> = {
  TENANT_ONBOARDED: 'School added',
  TENANT_STATUS_ACTIVE: 'School opened',
  TENANT_STATUS_SUSPENDED: 'School suspended',
  TENANT_STATUS_ARCHIVED: 'School closed',
  TENANT_AUTO_SUSPENDED: 'Suspended, payment late',
  TENANT_DELETED: 'School deleted',
  TENANT_FEATURES_UPDATED: 'Switches changed',
  SUBSCRIPTION_UPDATED: 'Plan or payment changed',
  AI_PLAN_UPDATED: 'AI plan changed',
  AI_PLATFORM_SETTINGS_UPDATED: 'AI settings changed',
  AI_RATE_UPDATED: 'AI model price changed',
  AI_SCHOOL_SETTINGS_UPDATED: 'AI settings of a school changed',
  'platform.notice.published': 'Notice sent to schools',
};

/** A log entry in plain words. An event without a name here keeps its own. */
export function eventLabel(action: string): string {
  if (EVENTS[action]) return EVENTS[action];
  const text = action.replace(/[_.]+/g, ' ').toLowerCase().trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Choices for the log. The server finds every event whose name contains the value. */
export const EVENT_FILTERS = [
  { value: '', label: 'Everything' },
  { value: 'TENANT_ONBOARDED', label: 'Schools added' },
  { value: 'TENANT_STATUS', label: 'Schools opened or suspended' },
  { value: 'TENANT_AUTO_SUSPENDED', label: 'Suspended for late payment' },
  { value: 'TENANT_DELETED', label: 'Schools deleted' },
  { value: 'TENANT_FEATURES', label: 'Switches changed' },
  { value: 'SUBSCRIPTION', label: 'Plans and payments' },
  { value: 'AI_', label: 'AI changes' },
  { value: 'notice', label: 'Notices' },
] as const;
