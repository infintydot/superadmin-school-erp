import { useDeferredValue, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Check, Copy, Eye, Plus, Power, Sliders, Trash2 } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { EmptyState, PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, PasswordInput, SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { Pager } from '@/shared/components/ui/Pager';
import { ToggleSwitch } from '@/shared/components/ui/Primitives';
import { TENANT_FEATURE_LABELS } from '@/shared/layouts/navigation';
import { formatCurrencyMinor, formatDateShort } from '@/shared/lib/formatters';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import type { TenantFeatureKey } from '@/shared/types/auth';
import {
  useDeleteTenant,
  useOnboardTenant,
  useTenantDetail,
  useTenantFeaturesQuery,
  useTenantsList,
  useUpdateTenantFeatures,
  useUpdateTenantStatus,
} from '../hooks/useSuperAdmin';
import {
  onboardSchoolSchema,
  updateTenantStatusSchema,
  type OnboardSchoolInput,
  type UpdateTenantStatusInput,
} from '../schemas/superAdminSchemas';
import type {
  OnboardSchoolResult,
  SchoolTenantSummary,
  TenantListQuery,
} from '../types/superAdminTypes';

export function TenantsOnboardingPage() {
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TenantListQuery['status']>('');
  const [planFilter, setPlanFilter] = useState<TenantListQuery['planTier']>('');
  const tenantsQuery = useTenantsList({
    page,
    limit: 20,
    search: useDeferredValue(search.trim()),
    status: statusFilter,
    planTier: planFilter,
  });
  const tenantRows = tenantsQuery.data?.items ?? [];
  const isFiltered = Boolean(search.trim() || statusFilter || planFilter);
  // Deleting or re-filtering can leave the current page past the end.
  const lastPage = tenantsQuery.data?.pagination.totalPages ?? page;
  if (!tenantsQuery.isPlaceholderData && page > lastPage) setPage(lastPage);

  const onboardMutation = useOnboardTenant();
  const statusMutation = useUpdateTenantStatus();
  const deleteMutation = useDeleteTenant();
  const featuresMutation = useUpdateTenantFeatures();

  const [onboardOpen, setOnboardOpen] = useState(false);
  const [createdResult, setCreatedResult] = useState<OnboardSchoolResult | null>(null);
  const [onboardBannerError, setOnboardBannerError] = useState<string | null>(null);

  const [featureTarget, setFeatureTarget] = useState<SchoolTenantSummary | null>(null);
  const featuresQuery = useTenantFeaturesQuery(featureTarget?.id ?? null);
  const [localFeatures, setLocalFeatures] = useState<Record<string, boolean>>({});

  const [statusTarget, setStatusTarget] = useState<SchoolTenantSummary | null>(null);
  const [statusBannerError, setStatusBannerError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SchoolTenantSummary | null>(null);
  const [deleteConfirmSlug, setDeleteConfirmSlug] = useState('');
  const [deleteBannerError, setDeleteBannerError] = useState<string | null>(null);
  const [detailTargetId, setDetailTargetId] = useState<string | null>(null);
  const detailQuery = useTenantDetail(detailTargetId);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const copyValue = async (val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedText(val);
      window.setTimeout(() => setCopiedText(null), 2000);
      return true;
    } catch {
      toast({
        title: 'Copy failed',
        description: 'The browser blocked clipboard access. Select the text and copy it manually.',
        variant: 'error',
      });
      return false;
    }
  };

  const onboardForm = useForm<OnboardSchoolInput>({
    resolver: zodResolver(onboardSchoolSchema),
    defaultValues: {
      name: '',
      slug: '',
      planTier: 'premium',
      billingCycle: 'yearly',
      feeAmount: 12000,
      adminName: '',
      adminEmail: '',
      adminPassword: '',
    },
  });

  const statusForm = useForm<UpdateTenantStatusInput>({
    resolver: zodResolver(updateTenantStatusSchema),
    defaultValues: { status: 'suspended', reason: '' },
  });

  const handleOnboardSubmit = async (values: OnboardSchoolInput) => {
    setOnboardBannerError(null);
    try {
      const res = await onboardMutation.mutateAsync(values);
      setCreatedResult(res);
      onboardForm.reset();
      toast({
        title: 'School Onboarded',
        description: `${values.name} schema & Admin account provisioned.`,
        variant: 'success',
      });
    } catch (err) {
      setOnboardBannerError(
        applyApiErrorsToForm(
          err,
          onboardForm.setError,
          new Set([
            'name',
            'slug',
            'planTier',
            'billingCycle',
            'feeAmount',
            'adminName',
            'adminEmail',
            'adminPassword',
          ]),
        ),
      );
    }
  };

  const openFeaturesModal = (tenant: SchoolTenantSummary) => {
    setFeatureTarget(tenant);
    setLocalFeatures({});
  };

  const handleSaveFeatures = async () => {
    if (!featureTarget) return;
    try {
      await featuresMutation.mutateAsync({ tenantId: featureTarget.id, features: changedFeatures });
      toast({
        title: 'Feature Toggles Updated',
        description: `Modules saved for ${featureTarget.name}.`,
        variant: 'success',
      });
      setFeatureTarget(null);
    } catch (err) {
      toast({
        title: 'Failed to update features',
        description: getSafeErrorMessage(err),
        variant: 'error',
      });
    }
  };

  const handleStatusSubmit = async (values: UpdateTenantStatusInput) => {
    if (!statusTarget) return;
    setStatusBannerError(null);
    try {
      await statusMutation.mutateAsync({ tenantId: statusTarget.id, payload: values });
      toast({
        title: 'Tenant Status Updated',
        description: `${statusTarget.name} marked as ${values.status}.`,
        variant: 'success',
      });
      setStatusTarget(null);
    } catch (err) {
      setStatusBannerError(
        applyApiErrorsToForm(err, statusForm.setError, new Set(['status', 'reason'])),
      );
    }
  };

  const handleDeleteTenant = async () => {
    if (!deleteTarget) return;
    setDeleteBannerError(null);
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast({
        title: 'School Deleted',
        description: `${deleteTarget.name} (${deleteTarget.slug}) and its isolated schema have been permanently removed.`,
        variant: 'success',
      });
      setDeleteTarget(null);
      setDeleteConfirmSlug('');
    } catch (err) {
      setDeleteBannerError(getSafeErrorMessage(err));
    }
  };

  // A flag the API does not return is off, so never assume a module is enabled.
  const activeFeatureMap: Record<string, boolean> = { ...featuresQuery.data, ...localFeatures };
  const changedFeatures = Object.fromEntries(
    Object.entries(localFeatures).filter(
      ([key, enabled]) => enabled !== Boolean(featuresQuery.data?.[key]),
    ),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tenant Directory"
        title="Schools & Feature Modules"
        subtitle="Onboard institutions, configure enabled capabilities, and manage workspace status."
        actions={
          <Button onClick={() => { setCreatedResult(null); setOnboardOpen(true); }}>
            <Plus className="h-4 w-4" />
            Onboard New School
          </Button>
        }
      />

      {tenantsQuery.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(tenantsQuery.error)} />
      ) : null}

      <Card>
        <CardHeader
          title="Registered Schools"
          description="Manage active institutions, module toggles, and subscription plans."
        />
        <CardContent className="p-0">
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-3">
            <Input
              type="search"
              aria-label="Search schools"
              placeholder="Search name or slug"
              className="max-w-64"
              maxLength={100}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <SelectInput
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as TenantListQuery['status']);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="archived">Archived</option>
              <option value="provisioning">Provisioning</option>
            </SelectInput>
            <SelectInput
              aria-label="Filter by plan"
              value={planFilter}
              onChange={(e) => {
                setPlanFilter(e.target.value as TenantListQuery['planTier']);
                setPage(1);
              }}
            >
              <option value="">All plans</option>
              <option value="basic">Basic</option>
              <option value="standard">Standard</option>
              <option value="premium">Premium</option>
            </SelectInput>
          </div>
          {tenantsQuery.isLoading ? (
            <div className="space-y-3 p-5">
              <SkeletonBlock className="h-14" />
              <SkeletonBlock className="h-14" />
              <SkeletonBlock className="h-14" />
            </div>
          ) : tenantsQuery.error ? null : tenantRows.length === 0 && isFiltered ? (
            <p className="p-6 text-center text-sm text-slate-500">No schools match these filters.</p>
          ) : tenantRows.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Building2 className="h-5 w-5" />}
                title="No schools onboarded yet"
                description="Create your first school tenant to automatically provision its database schema and admin credentials."
                action={
                  <Button onClick={() => setOnboardOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Onboard First School
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-hairline bg-surface-subtle text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">School</th>
                    <th className="px-5 py-3">Plan &amp; Fee</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tenantRows.map((tenant) => (
                    <tr key={tenant.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{tenant.name}</p>
                        <p className="font-mono text-xs text-slate-500">{tenant.slug}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-xs font-semibold text-slate-800 uppercase">
                          {tenant.subscription?.planTier ?? tenant.planTier ?? 'basic'}
                        </span>
                        {tenant.subscription ? (
                          <p className="text-xs text-slate-500">
                            {formatCurrencyMinor(
                              tenant.subscription.amountMinorUnits,
                              tenant.subscription.currency,
                            )}{' '}
                            / {tenant.subscription.billingCycle}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          tone={
                            tenant.status === 'active'
                              ? 'emerald'
                              : tenant.status === 'suspended'
                                ? 'rose'
                                : 'amber'
                          }
                        >
                          {tenant.status}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDetailTargetId(tenant.id)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Details
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openFeaturesModal(tenant)}
                          >
                            <Sliders className="h-3.5 w-3.5" />
                            Features
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setStatusTarget(tenant);
                              setStatusBannerError(null);
                              statusForm.reset({
                                status: tenant.status === 'suspended' ? 'active' : 'suspended',
                                reason: '',
                              });
                            }}
                          >
                            <Power className="h-3.5 w-3.5" />
                            Status
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() => {
                              setDeleteTarget(tenant);
                              setDeleteConfirmSlug('');
                              setDeleteBannerError(null);
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {tenantsQuery.data ? (
            <Pager pagination={tenantsQuery.data.pagination} noun="schools" onPage={setPage} />
          ) : null}
        </CardContent>
      </Card>

      {/* School Onboarding Modal */}
      <Modal
        open={onboardOpen}
        // Closing mid-request would lose the one-time password in the response.
        onOpenChange={(open) => !onboardMutation.isPending && setOnboardOpen(open)}
        title="Onboard New School"
        description="Auto-creates an isolated database schema and provisions the primary School Admin account."
      >
        {createdResult ? (
          <div className="space-y-4">
            <AlertBanner
              variant="success"
              title="School Schema Provisioned"
              message={`${createdResult.tenant?.name ?? 'School'} is ready. Share the login details securely with the School Admin.`}
            />
            {createdResult.adminCredentials ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
                <p className="font-semibold text-slate-700">Initial School Admin Credentials</p>
                <p className="mt-1.5">
                  School Slug:{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    {createdResult.tenant?.slug}
                  </span>
                </p>
                <p className="mt-1">
                  Email:{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    {createdResult.adminCredentials.email}
                  </span>
                </p>
                {createdResult.adminCredentials.temporaryPassword ? (
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <p>
                      Temporary Password:{' '}
                      <span className="font-mono font-semibold text-teal-800 select-all">
                        {createdResult.adminCredentials.temporaryPassword}
                      </span>
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void copyValue(createdResult.adminCredentials!.temporaryPassword!)}
                    >
                      {copiedText === createdResult.adminCredentials.temporaryPassword ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      Copy
                    </Button>
                  </div>
                ) : (
                  <p className="mt-1.5 text-amber-700">
                    The API did not return a password for this account.
                  </p>
                )}
              </div>
            ) : null}
            <div className="flex flex-col gap-2 sm:flex-row">
              {createdResult.adminCredentials ? (
                <Button
                  type="button"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => {
                    const text = [
                      `School: ${createdResult.tenant?.name ?? ''}`,
                      `School Slug: ${createdResult.tenant?.slug ?? ''}`,
                      `Admin Email: ${createdResult.adminCredentials?.email ?? ''}`,
                      ...(createdResult.adminCredentials?.temporaryPassword
                        ? [`Temporary Password: ${createdResult.adminCredentials.temporaryPassword}`]
                        : []),
                    ].join('\n');
                    void copyValue(text).then((copied) => {
                      if (copied) toast({ title: 'All Credentials Copied', variant: 'success' });
                    });
                  }}
                >
                  <Copy className="h-4 w-4" /> Copy All Credentials
                </Button>
              ) : null}
              <Button className="flex-1" onClick={() => setOnboardOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={onboardForm.handleSubmit(handleOnboardSubmit)} className="space-y-4" noValidate>
            {onboardBannerError ? <AlertBanner variant="error" message={onboardBannerError} /> : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrapper
                label="School Name"
                required
                error={onboardForm.formState.errors.name?.message}
              >
                <Input
                  placeholder="Sunrise Academy"
                  hasError={Boolean(onboardForm.formState.errors.name)}
                  {...onboardForm.register('name')}
                />
              </FieldWrapper>
              <FieldWrapper
                label="Workspace Slug"
                required
                error={onboardForm.formState.errors.slug?.message}
              >
                <Input
                  placeholder="sunrise-academy"
                  hasError={Boolean(onboardForm.formState.errors.slug)}
                  {...onboardForm.register('slug')}
                />
              </FieldWrapper>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FieldWrapper
                label="Plan Tier"
                required
                error={onboardForm.formState.errors.planTier?.message}
              >
                <SelectInput {...onboardForm.register('planTier')}>
                  <option value="basic">Basic</option>
                  <option value="standard">Standard</option>
                  <option value="premium">Premium</option>
                </SelectInput>
              </FieldWrapper>
              <FieldWrapper
                label="Billing Cycle"
                required
                error={onboardForm.formState.errors.billingCycle?.message}
              >
                <SelectInput {...onboardForm.register('billingCycle')}>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </SelectInput>
              </FieldWrapper>
              <FieldWrapper
                label="Fee"
                required
                error={onboardForm.formState.errors.feeAmount?.message}
              >
                <Input
                  type="number"
                  min={0}
                  step="any"
                  placeholder="12000"
                  hasError={Boolean(onboardForm.formState.errors.feeAmount)}
                  {...onboardForm.register('feeAmount', { valueAsNumber: true })}
                />
              </FieldWrapper>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FieldWrapper
                label="Primary Admin Name"
                required
                error={onboardForm.formState.errors.adminName?.message}
              >
                <Input
                  placeholder="Principal Rao"
                  hasError={Boolean(onboardForm.formState.errors.adminName)}
                  {...onboardForm.register('adminName')}
                />
              </FieldWrapper>
              <FieldWrapper
                label="Primary Admin Email"
                required
                error={onboardForm.formState.errors.adminEmail?.message}
              >
                <Input
                  type="email"
                  placeholder="principal@sunrise.edu.in"
                  hasError={Boolean(onboardForm.formState.errors.adminEmail)}
                  {...onboardForm.register('adminEmail')}
                />
              </FieldWrapper>
            </div>

            <FieldWrapper
              label="Admin Password (Optional)"
              error={onboardForm.formState.errors.adminPassword?.message}
              hint="Leave blank to generate a temporary password, shown once after creation."
            >
              <PasswordInput
                placeholder="Optional initial password (min 8 chars)"
                hasError={Boolean(onboardForm.formState.errors.adminPassword)}
                {...onboardForm.register('adminPassword')}
              />
            </FieldWrapper>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={onboardMutation.isPending}
                onClick={() => setOnboardOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" isLoading={onboardMutation.isPending}>
                Create School Schema
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Feature Toggles Modal */}
      <Modal
        open={Boolean(featureTarget)}
        onOpenChange={(open) => !open && setFeatureTarget(null)}
        title={`Module Toggles — ${featureTarget?.name ?? ''}`}
        description="Enable or disable SaaS capabilities per school plan."
      >
        {featuresQuery.isLoading ? (
          <div className="space-y-3">
            <SkeletonBlock className="h-12" />
            <SkeletonBlock className="h-12" />
          </div>
        ) : !featuresQuery.data ? (
          <div className="space-y-3">
            <AlertBanner variant="error" message={getSafeErrorMessage(featuresQuery.error)} />
            <Button
              variant="outline"
              isLoading={featuresQuery.isFetching}
              onClick={() => void featuresQuery.refetch()}
            >
              Try Again
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {(Object.keys(TENANT_FEATURE_LABELS) as TenantFeatureKey[]).map((key) => {
              const meta = TENANT_FEATURE_LABELS[key];
              const Icon = meta.icon;
              const checked = Boolean(activeFeatureMap[key]);
              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 rounded-lg bg-teal-50 p-2 text-teal-700">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{meta.label}</p>
                      <p className="text-xs text-slate-500">{meta.description}</p>
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={checked}
                    ariaLabel={meta.label}
                    onCheckedChange={(val) =>
                      setLocalFeatures((prev) => ({ ...prev, [key]: val }))
                    }
                  />
                </div>
              );
            })}
            <div className="flex justify-end gap-2 pt-3">
              <Button variant="outline" onClick={() => setFeatureTarget(null)}>
                Cancel
              </Button>
              <Button
                onClick={() => void handleSaveFeatures()}
                disabled={Object.keys(changedFeatures).length === 0}
                isLoading={featuresMutation.isPending}
              >
                Save Module Toggles
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Status Modal */}
      <Modal
        open={Boolean(statusTarget)}
        onOpenChange={(open) => !open && setStatusTarget(null)}
        title={`Update Status — ${statusTarget?.name ?? ''}`}
        description="Suspend, reactivate, or archive tenant access."
      >
        <form onSubmit={statusForm.handleSubmit(handleStatusSubmit)} className="space-y-4" noValidate>
          {statusBannerError ? <AlertBanner variant="error" message={statusBannerError} /> : null}
          <FieldWrapper label="Target Status" required>
            <SelectInput {...statusForm.register('status')}>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="archived">Archived</option>
            </SelectInput>
          </FieldWrapper>
          <FieldWrapper
            label="Audit Reason"
            required
            error={statusForm.formState.errors.reason?.message}
          >
            <Input
              placeholder="e.g. SaaS subscription overdue"
              hasError={Boolean(statusForm.formState.errors.reason)}
              {...statusForm.register('reason')}
            />
          </FieldWrapper>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setStatusTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={statusMutation.isPending}>
              Apply Status
            </Button>
          </div>
        </form>
      </Modal>
      {/* Tenant Detail Modal */}
      <Modal
        open={Boolean(detailTargetId)}
        onOpenChange={(open) => !open && setDetailTargetId(null)}
        title="School Workspace Details"
        description="Workspace, subscription and active modules."
      >
        {detailQuery.isLoading ? (
          <SkeletonBlock className="h-28" />
        ) : detailQuery.error ? (
          <AlertBanner variant="error" message={getSafeErrorMessage(detailQuery.error)} />
        ) : detailQuery.data ? (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
              <p>School Name: <strong className="text-slate-900">{detailQuery.data.name}</strong></p>
              <p>Workspace Slug: <span className="font-mono font-semibold">{detailQuery.data.slug}</span></p>
              <p>Created: {formatDateShort(detailQuery.data.createdAt)}</p>
              <p>Status: <Badge tone={detailQuery.data.status === 'active' ? 'emerald' : 'amber'}>{detailQuery.data.status}</Badge></p>
            </div>
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-semibold text-slate-900">Subscription</p>
              {detailQuery.data.subscription ? (
                <>
                  <p>
                    {detailQuery.data.subscription.planTier.toUpperCase()} •{' '}
                    {detailQuery.data.subscription.status.replace('_', ' ')} •{' '}
                    {formatCurrencyMinor(
                      detailQuery.data.subscription.amountMinorUnits,
                      detailQuery.data.subscription.currency,
                    )}{' '}
                    / {detailQuery.data.subscription.billingCycle}
                  </p>
                  <p>
                    {formatDateShort(detailQuery.data.subscription.currentPeriodStart)} to{' '}
                    {formatDateShort(detailQuery.data.subscription.currentPeriodEnd)}
                  </p>
                </>
              ) : (
                <p>No subscription on record.</p>
              )}
            </div>
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-semibold text-slate-900">Modules</p>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(TENANT_FEATURE_LABELS) as TenantFeatureKey[]).map((key) => {
                  const enabled = Boolean(detailQuery.data.features?.[key]);
                  return (
                    <Badge key={key} tone={enabled ? 'emerald' : 'slate'}>
                      {TENANT_FEATURE_LABELS[key].label}: {enabled ? 'on' : 'off'}
                    </Badge>
                  );
                })}
              </div>
            </div>
            <Button className="w-full" onClick={() => setDetailTargetId(null)}>Close</Button>
          </div>
        ) : null}
      </Modal>

      {/* Delete School Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
            setDeleteConfirmSlug('');
          }
        }}
        title={`Delete School — ${deleteTarget?.name ?? ''}`}
        description="This permanently deletes the school workspace, its isolated PostgreSQL schema, all user accounts, and school records."
      >
        <div className="space-y-4">
          {deleteBannerError ? <AlertBanner variant="error" message={deleteBannerError} /> : null}
          <AlertBanner
            variant="warning"
            title="Irreversible Action"
            message={`Type the school slug "${deleteTarget?.slug ?? ''}" below to confirm permanent deletion.`}
          />
          <FieldWrapper label="Confirm School Slug" required>
            <Input
              value={deleteConfirmSlug}
              onChange={(e) => setDeleteConfirmSlug(e.target.value)}
              placeholder={deleteTarget?.slug ?? ''}
            />
          </FieldWrapper>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDeleteTarget(null);
                setDeleteConfirmSlug('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={deleteConfirmSlug.trim() !== (deleteTarget?.slug ?? '')}
              isLoading={deleteMutation.isPending}
              onClick={() => void handleDeleteTenant()}
            >
              <Trash2 className="h-4 w-4" />
              Delete School Permanently
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
