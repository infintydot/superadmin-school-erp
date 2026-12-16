import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertTriangle, CreditCard, RefreshCw } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { formatCurrencyMinor, formatDateShort } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import {
  useAllTenants,
  useDueSubscriptions,
  useEnforceOverdue,
  useUpdateSubscription,
} from '../hooks/useSuperAdmin';
import {
  updateSubscriptionSchema,
  type UpdateSubscriptionInput,
} from '../schemas/superAdminSchemas';
import type { DueSubscriptionItem, SchoolTenantSummary } from '../types/superAdminTypes';

const DEFAULT_PERIOD_START = new Date().toISOString().slice(0, 10);
const DEFAULT_PERIOD_END = new Date(Date.now() + 365 * 86400_000).toISOString().slice(0, 10);

export function SubscriptionsPage() {
  const { toast } = useToast();
  const dueQuery = useDueSubscriptions();
  const tenantsQuery = useAllTenants();
  const enforceMutation = useEnforceOverdue();
  const updateSubMutation = useUpdateSubscription();

  const [editTarget, setEditTarget] = useState<{ tenantId: string; name: string } | null>(null);
  const [subError, setSubError] = useState<string | null>(null);
  const [enforceOpen, setEnforceOpen] = useState(false);
  const [search, setSearch] = useState('');

  const tenantById = new Map((tenantsQuery.data ?? []).map((t) => [t.id, t]));

  const term = search.trim().toLowerCase();
  const visibleTenants = (tenantsQuery.data ?? []).filter((t) =>
    `${t.name} ${t.slug}`.toLowerCase().includes(term),
  );

  const form = useForm<UpdateSubscriptionInput>({
    resolver: zodResolver(updateSubscriptionSchema),
    defaultValues: {
      planTier: 'premium',
      billingCycle: 'yearly',
      status: 'active',
      feeAmount: 12000,
      currency: 'INR',
      currentPeriodStart: DEFAULT_PERIOD_START,
      currentPeriodEnd: DEFAULT_PERIOD_END,
      autoSuspendAt: '',
    },
  });

  const handleEnforceOverdue = async () => {
    try {
      const res = await enforceMutation.mutateAsync();
      toast({
        title: 'Overdue Enforcement Completed',
        description:
          res.suspendedCount > 0
            ? `${res.suspendedCount} overdue school(s) suspended.`
            : 'No past-due school has reached its auto-suspend date.',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Enforcement failed',
        description: getSafeErrorMessage(err),
        variant: 'error',
      });
    }
    setEnforceOpen(false);
  };

  const handleUpdateSubscription = async (values: UpdateSubscriptionInput) => {
    if (!editTarget) return;
    setSubError(null);
    try {
      await updateSubMutation.mutateAsync({ tenantId: editTarget.tenantId, payload: values });
      toast({
        title: 'Subscription Updated',
        description: `${editTarget.name} plan updated to ${values.planTier.toUpperCase()}.`,
        variant: 'success',
      });
      setEditTarget(null);
    } catch (err) {
      setSubError(
        applyApiErrorsToForm(
          err,
          form.setError,
          new Set([
            'planTier',
            'billingCycle',
            'status',
            'feeAmount',
            'currency',
            'currentPeriodStart',
            'currentPeriodEnd',
            'autoSuspendAt',
          ]),
        ),
      );
    }
  };

  const openEditForTenant = (tenant: SchoolTenantSummary) => {
    setEditTarget({ tenantId: tenant.id, name: tenant.name });
    setSubError(null);
    form.reset({
      planTier: tenant.subscription?.planTier ?? tenant.planTier ?? 'premium',
      billingCycle: tenant.subscription?.billingCycle ?? 'yearly',
      status: (tenant.subscription?.status as UpdateSubscriptionInput['status']) ?? 'active',
      feeAmount: Math.round(((tenant.subscription?.amountMinorUnits ?? 1200000) / 100) * 100) / 100,
      currency: tenant.subscription?.currency ?? 'INR',
      currentPeriodStart: tenant.subscription?.currentPeriodStart?.slice(0, 10) ?? DEFAULT_PERIOD_START,
      currentPeriodEnd:
        tenant.subscription?.currentPeriodEnd?.slice(0, 10) ?? DEFAULT_PERIOD_END,
      autoSuspendAt: tenant.subscription?.autoSuspendAt?.slice(0, 10) ?? '',
    });
  };

  const openEditForSubscription = (sub: DueSubscriptionItem) => {
    const school = tenantById.get(sub.tenantId);
    setEditTarget({
      tenantId: sub.tenantId,
      name: school?.name ?? `Tenant ${sub.tenantId.slice(0, 8)}`,
    });
    setSubError(null);
    form.reset({
      planTier: sub.planTier ?? 'premium',
      billingCycle: sub.billingCycle ?? 'yearly',
      status: (sub.status as UpdateSubscriptionInput['status']) ?? 'active',
      feeAmount: Math.round(((sub.amountMinorUnits ?? 1200000) / 100) * 100) / 100,
      currency: sub.currency ?? 'INR',
      currentPeriodStart: sub.currentPeriodStart?.slice(0, 10) ?? DEFAULT_PERIOD_START,
      currentPeriodEnd: sub.currentPeriodEnd?.slice(0, 10) ?? DEFAULT_PERIOD_END,
      autoSuspendAt: sub.autoSuspendAt?.slice(0, 10) ?? '',
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="SaaS Billing"
        title="Subscriptions & Billing"
        subtitle="Manage school plan tiers, renewal schedules, and overdue account enforcement."
        actions={
          <Button
            variant="danger"
            onClick={() => setEnforceOpen(true)}
          >
            <AlertTriangle className="h-4 w-4" />
            Enforce Overdue Suspensions
          </Button>
        }
      />

      {dueQuery.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(dueQuery.error)} />
      ) : null}

      <Card>
        <CardHeader
          title="Upcoming Renewals & Past-Due Schools"
          description="Tenants approaching renewal or requiring follow-up."
        />
        <CardContent>
          {dueQuery.isLoading ? (
            <SkeletonBlock className="h-24" />
          ) : (dueQuery.data ?? []).length === 0 ? (
            <EmptyState
              icon={<CreditCard className="h-5 w-5" />}
              title="All subscriptions up to date"
              description="No schools currently have past-due or expiring SaaS invoices."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {(dueQuery.data ?? []).map((item) => {
                const school = tenantById.get(item.tenantId);
                return (
                  <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {school?.name ?? `Tenant ${item.tenantId.slice(0, 8)}`}
                      </p>
                      <p className="text-xs text-slate-500">
                        Due: {formatDateShort(item.currentPeriodEnd)} •{' '}
                        {formatCurrencyMinor(item.amountMinorUnits, item.currency)}
                        {item.autoSuspendAt
                          ? ` • Auto-suspend: ${formatDateShort(item.autoSuspendAt)}`
                          : item.status === 'past_due'
                            ? ' • No auto-suspend date'
                            : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={item.status === 'past_due' ? 'rose' : 'amber'}>
                        {item.status === 'active' ? 'renewal due' : item.status.replace('_', ' ')}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditForSubscription(item)}
                      >
                        Update Plan
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader
          title="All School Billing Plans"
          description="Modify plan tiers, billing cycles, or renew school contracts."
          action={
            <Input
              type="search"
              aria-label="Search schools"
              placeholder="Search name or slug"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          }
        />
        <CardContent className="p-0">
          {tenantsQuery.isLoading ? (
            <div className="p-5">
              <SkeletonBlock className="h-24" />
            </div>
          ) : tenantsQuery.error ? (
            <div className="p-5">
              <AlertBanner variant="error" message={getSafeErrorMessage(tenantsQuery.error)} />
            </div>
          ) : visibleTenants.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">
              {term ? 'No schools match your search.' : 'No schools onboarded yet.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-hairline bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">School</th>
                    <th className="px-5 py-3">Tier &amp; Cycle</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3">Period End</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleTenants.map((t) => (
                    <tr key={t.id}>
                      <td className="px-5 py-3 font-medium text-slate-900">{t.name}</td>
                      <td className="px-5 py-3 text-xs uppercase text-slate-600">
                        {t.subscription
                          ? `${t.subscription.planTier} (${t.subscription.billingCycle})`
                          : t.planTier ?? 'basic'}
                      </td>
                      <td className="px-5 py-3">
                        {t.subscription ? (
                          <Badge tone={t.subscription.status === 'active' ? 'emerald' : 'amber'}>
                            {t.subscription.status.replace('_', ' ')}
                          </Badge>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-slate-700">
                        {t.subscription
                          ? formatCurrencyMinor(
                              t.subscription.amountMinorUnits,
                              t.subscription.currency,
                            )
                          : '—'}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-500">
                        {formatDateShort(t.subscription?.currentPeriodEnd)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button size="sm" variant="outline" onClick={() => openEditForTenant(t)}>
                          <RefreshCw className="h-3.5 w-3.5" />
                          Manage
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Modal
        open={enforceOpen}
        onOpenChange={(open) => !enforceMutation.isPending && setEnforceOpen(open)}
        title="Suspend overdue schools?"
        description="Every active school that is Past Due and has reached its auto-suspend date loses access immediately."
      >
        <div className="flex justify-end gap-2">
          <Button
            variant="outline"
            disabled={enforceMutation.isPending}
            onClick={() => setEnforceOpen(false)}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            isLoading={enforceMutation.isPending}
            onClick={() => void handleEnforceOverdue()}
          >
            Suspend Overdue Schools
          </Button>
        </div>
      </Modal>

      <Modal
        open={Boolean(editTarget)}
        onOpenChange={(open) => !open && setEditTarget(null)}
        title={`Subscription — ${editTarget?.name ?? ''}`}
      >
        <form onSubmit={form.handleSubmit(handleUpdateSubscription)} className="space-y-4" noValidate>
          {subError ? <AlertBanner variant="error" message={subError} /> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldWrapper label="Plan Tier" required>
              <SelectInput {...form.register('planTier')}>
                <option value="basic">Basic</option>
                <option value="standard">Standard</option>
                <option value="premium">Premium</option>
              </SelectInput>
            </FieldWrapper>
            <FieldWrapper label="Billing Cycle" required>
              <SelectInput {...form.register('billingCycle')}>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </SelectInput>
            </FieldWrapper>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FieldWrapper label="Status" required>
              <SelectInput {...form.register('status')}>
                <option value="active">Active</option>
                <option value="trialing">Trialing</option>
                <option value="past_due">Past Due</option>
                <option value="cancelled">Cancelled</option>
              </SelectInput>
            </FieldWrapper>
            <FieldWrapper
              label="Fee"
              required
              error={form.formState.errors.feeAmount?.message}
            >
              <Input
                type="number"
                min={0}
                step="any"
                {...form.register('feeAmount', { valueAsNumber: true })}
              />
            </FieldWrapper>
            <FieldWrapper
              label="Currency"
              required
              error={form.formState.errors.currency?.message}
            >
              <Input maxLength={3} {...form.register('currency')} />
            </FieldWrapper>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldWrapper
              label="Period Start"
              required
              error={form.formState.errors.currentPeriodStart?.message}
            >
              <Input type="date" {...form.register('currentPeriodStart')} />
            </FieldWrapper>
            <FieldWrapper
              label="Period End"
              required
              error={form.formState.errors.currentPeriodEnd?.message}
            >
              <Input type="date" {...form.register('currentPeriodEnd')} />
            </FieldWrapper>
          </div>
          <FieldWrapper
            label="Auto-Suspend Date (Optional)"
            error={form.formState.errors.autoSuspendAt?.message}
            hint="From this date, Enforce Overdue Suspensions will suspend the school if its status is Past Due. Leave blank to never auto-suspend."
          >
            <Input type="date" {...form.register('autoSuspendAt')} />
          </FieldWrapper>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={updateSubMutation.isPending}>
              Save Subscription
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
