import { useDeferredValue, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Copy, Plus } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, PasswordInput, SelectInput } from '@/shared/components/ui/FormControls';
import { Chip, Choice, DataTable, EmptyLine, Fact, NameCell, Note, Panel, RemoveButton, Row, Split } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { Pager } from '@/shared/components/ui/Pager';
import { TENANT_FEATURE_LABELS } from '@/shared/layouts/navigation';
import { formatCurrencyMinor, formatDateShort } from '@/shared/lib/formatters';
import { plainLabel } from '@/shared/lib/labels';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import type { TenantFeatureKey } from '@/shared/types/auth';
import { billingState, CYCLES, PLANS, SCHOOL_STATUS } from '../billing';
import { useDeleteTenant, useOnboardTenant, useTenantDetail, useTenantsList, useUpdateTenantFeatures, useUpdateTenantStatus } from '../hooks/useSuperAdmin';
import { onboardSchoolSchema, updateTenantStatusSchema, type OnboardSchoolInput, type UpdateTenantStatusInput } from '../schemas/superAdminSchemas';
import type { OnboardSchoolResult, SchoolTenantSummary, TenantListQuery } from '../types/superAdminTypes';

/** The state a person cares about first: late payment, or else whether the school is open. */
function stateOf(school: SchoolTenantSummary) {
  return school.status === 'active' && billingState(school).label === 'Late'
    ? { label: 'Payment late', tone: 'amber' as const }
    : (SCHOOL_STATUS[school.status] ?? { label: plainLabel(school.status), tone: 'grey' as const });
}

export function TenantsOnboardingPage() {
  const [params, setParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<TenantListQuery['status']>('');
  const [plan, setPlan] = useState<TenantListQuery['planTier']>('');
  const schools = useTenantsList({ page, limit: 20, search: useDeferredValue(search.trim()), status, planTier: plan });
  const rows = schools.data?.items ?? [];
  // Deleting or filtering can leave the current page past the end.
  const lastPage = schools.data?.pagination.totalPages ?? page;
  if (!schools.isPlaceholderData && page > lastPage) setPage(lastPage);

  const pickedId = params.get('school') ?? rows[0]?.id ?? null;
  const adding = params.get('add') === '1';
  const setAdding = (open: boolean) => setParams(open ? { add: '1' } : {}, { replace: true });
  const pick = (id: string) => {
    setParams({ school: id }, { replace: true });
    window.setTimeout(() => document.getElementById('school-details')?.scrollIntoView({ block: 'nearest' }));
  };
  const filter = (change: () => void) => {
    change();
    setPage(1);
    if (params.has('school')) setParams({}, { replace: true });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Schools"
        actions={
          <Button size="lg" onClick={() => setAdding(true)}>
            <Plus className="size-4" /> Add a school
          </Button>
        }
      />
      {schools.error ? <AlertBanner variant="error" message={getSafeErrorMessage(schools.error)} /> : null}
      <Split className="lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)]">
        <Panel flush>
          <div className="grid gap-3 p-5 sm:grid-cols-[minmax(0,1fr)_140px_130px] sm:px-6">
            <Input type="search" aria-label="Find a school" placeholder="Find a school" className="h-11" maxLength={100} value={search} onChange={(e) => filter(() => setSearch(e.target.value))} />
            <SelectInput aria-label="Status" className="h-11" value={status} onChange={(e) => filter(() => setStatus(e.target.value as TenantListQuery['status']))}>
              <option value="">All schools</option>
              {Object.entries(SCHOOL_STATUS).map(([value, s]) => (
                <option key={value} value={value}>
                  {s.label}
                </option>
              ))}
            </SelectInput>
            <SelectInput aria-label="Plan" className="h-11" value={plan} onChange={(e) => filter(() => setPlan(e.target.value as TenantListQuery['planTier']))}>
              <option value="">All plans</option>
              {PLANS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </SelectInput>
          </div>
          {schools.isLoading ? <SkeletonBlock className="m-5 h-48" /> : null}
          {schools.data && rows.length === 0 ? <EmptyLine>{search || status || plan ? 'No school matches.' : 'No schools yet. Add the first one.'}</EmptyLine> : null}
          {rows.length > 0 ? (
            <DataTable
              min={420}
              columns={[
                { label: 'School', width: 48 },
                { label: 'Plan', width: 24 },
                { label: 'Status', width: 28, align: 'right' },
              ]}
            >
              {rows.map((school) => {
                const state = stateOf(school);
                const selected = school.id === pickedId;
                return (
                  <Row key={school.id} selected={selected}>
                    <NameCell name={school.name} detail={school.slug} selected={selected} onSelect={() => pick(school.id)} />
                    <td>{plainLabel(school.subscription?.planTier ?? school.planTier ?? 'basic')}</td>
                    <td className="text-right">
                      <Chip tone={state.tone}>{state.label}</Chip>
                    </td>
                  </Row>
                );
              })}
            </DataTable>
          ) : null}
          {schools.data ? <Pager pagination={schools.data.pagination} noun="schools" onPage={setPage} /> : null}
        </Panel>
        {pickedId ? <SchoolDetails key={pickedId} id={pickedId} onDeleted={() => setParams({}, { replace: true })} /> : null}
      </Split>
      {adding ? <AddSchool onClose={() => setAdding(false)} /> : null}
    </div>
  );
}

function SchoolDetails({ id, onDeleted }: { id: string; onDeleted: () => void }) {
  const { toast } = useToast();
  const detail = useTenantDetail(id);
  const save = useUpdateTenantFeatures();
  const [edits, setEdits] = useState<Record<string, boolean>>({});
  const [dialog, setDialog] = useState<'status' | 'delete' | null>(null);

  if (detail.isLoading) return <SkeletonBlock className="h-96 rounded-2xl" />;
  if (!detail.data) {
    return (
      <Panel id="school-details">
        <AlertBanner variant="error" message={getSafeErrorMessage(detail.error)} />
        <Button variant="outline" isLoading={detail.isFetching} onClick={() => void detail.refetch()}>
          Try again
        </Button>
      </Panel>
    );
  }
  const school = detail.data;
  const plan = school.subscription;
  const state = stateOf(school);
  // A switch the server does not return is off.
  const isOn = (key: string) => edits[key] ?? Boolean(school.features?.[key as TenantFeatureKey]);
  const changed = Object.fromEntries(Object.entries(edits).filter(([key, on]) => on !== Boolean(school.features?.[key as TenantFeatureKey])));

  const saveSwitches = async () => {
    try {
      await save.mutateAsync({ tenantId: id, features: changed });
      setEdits({});
      toast({ title: `Saved for ${school.name}`, variant: 'success' });
    } catch (err) {
      toast({ title: 'Not saved', description: getSafeErrorMessage(err), variant: 'error' });
    }
  };

  return (
    <Panel
      id="school-details"
      title={<span className="text-xl">{school.name}</span>}
      sub={school.createdAt ? `Since ${formatDateShort(school.createdAt)}` : undefined}
      action={<Chip tone={state.tone}>{state.label}</Chip>}
    >
      <Fact label="School code">{school.slug}</Fact>
      <Fact label="Plan">{plan ? `${plainLabel(plan.planTier)}, ${formatCurrencyMinor(plan.amountMinorUnits, plan.currency)} a ${plan.billingCycle === 'yearly' ? 'year' : 'month'}` : 'None'}</Fact>
      {plan ? <Fact label="Paid until">{formatDateShort(plan.currentPeriodEnd)}</Fact> : null}
      <div className="flex flex-wrap gap-x-5">
        <Link to={`/super-admin/subscriptions?school=${id}`} className="inline-flex min-h-10 items-center font-semibold text-brand-700 underline">
          Open billing
        </Link>
        <Link to={`/super-admin/ai/schools/${id}`} className="inline-flex min-h-10 items-center font-semibold text-brand-700 underline">
          Open AI
        </Link>
      </div>
      <fieldset className="border-t border-hairline pt-3.5">
        <legend className="sr-only">What is switched on</legend>
        <p aria-hidden="true" className="mb-1 font-semibold">
          What is switched on
        </p>
        {(Object.keys(TENANT_FEATURE_LABELS) as TenantFeatureKey[]).map((key) => (
          <label key={key} className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
            {TENANT_FEATURE_LABELS[key].label}
            <input type="checkbox" className="size-[22px] accent-brand-700" checked={isOn(key)} onChange={(e) => setEdits((now) => ({ ...now, [key]: e.target.checked }))} />
          </label>
        ))}
      </fieldset>
      <Button size="lg" className="w-full" disabled={Object.keys(changed).length === 0} isLoading={save.isPending} onClick={() => void saveSwitches()}>
        Save changes
      </Button>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => setDialog('status')} className="min-h-10 cursor-pointer px-1 font-semibold text-brand-700 hover:underline">
          {school.status === 'active' ? 'Suspend school' : 'Open school again'}
        </button>
        <RemoveButton onClick={() => setDialog('delete')}>Delete school</RemoveButton>
      </div>
      {dialog === 'status' ? <ChangeStatus school={school} onClose={() => setDialog(null)} /> : null}
      {dialog === 'delete' ? <DeleteSchool school={school} onClose={() => setDialog(null)} onDeleted={onDeleted} /> : null}
    </Panel>
  );
}

const STATUS_CHOICES = [
  { value: 'active', label: 'Open' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'archived', label: 'Closed' },
] as const;

function ChangeStatus({ school, onClose }: { school: SchoolTenantSummary; onClose: () => void }) {
  const { toast } = useToast();
  const change = useUpdateTenantStatus();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<UpdateTenantStatusInput>({
    resolver: zodResolver(updateTenantStatusSchema),
    defaultValues: { status: school.status === 'active' ? 'suspended' : 'active', reason: '' },
  });
  const status = useWatch({ control: form.control, name: 'status' });
  const save = async (values: UpdateTenantStatusInput) => {
    setError(null);
    try {
      await change.mutateAsync({ tenantId: school.id, payload: values });
      toast({ title: `${school.name} is now ${STATUS_CHOICES.find((s) => s.value === values.status)!.label.toLowerCase()}`, variant: 'success' });
      onClose();
    } catch (err) {
      setError(applyApiErrorsToForm(err, form.setError, new Set(['status', 'reason'])));
    }
  };
  return (
    <Modal open onOpenChange={(open) => !open && !change.isPending && onClose()} title={school.name}>
      <form onSubmit={form.handleSubmit(save)} className="space-y-4" noValidate>
        <Choice label="Status" grow options={STATUS_CHOICES} value={status} onChange={(value) => form.setValue('status', value)} />
        {status !== 'active' ? <Note tone="amber">Staff, students and parents cannot use the app until you open the school again. Nothing is deleted.</Note> : null}
        <FieldWrapper label="Reason" htmlFor="sc-reason" required error={form.formState.errors.reason?.message}>
          <Input id="sc-reason" className="h-11" placeholder="Payment is late" hasError={Boolean(form.formState.errors.reason)} {...form.register('reason')} />
        </FieldWrapper>
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <Button type="submit" size="lg" className="w-full" isLoading={change.isPending}>
          Save
        </Button>
      </form>
    </Modal>
  );
}

function DeleteSchool({ school, onClose, onDeleted }: { school: SchoolTenantSummary; onClose: () => void; onDeleted: () => void }) {
  const { toast } = useToast();
  const remove = useDeleteTenant();
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const run = async () => {
    setError(null);
    try {
      await remove.mutateAsync(school.id);
      toast({ title: `${school.name} is deleted`, variant: 'success' });
      onClose();
      onDeleted();
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };
  return (
    <Modal open onOpenChange={(open) => !open && !remove.isPending && onClose()} title={`Delete ${school.name}?`}>
      <div className="space-y-4">
        <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          This removes every student, login, mark and payment of this school for good. You cannot get them back. To pause a school, suspend it instead.
        </p>
        <FieldWrapper label={`Type ${school.slug} to delete it`} htmlFor="sc-confirm" required>
          <Input id="sc-confirm" className="h-11" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </FieldWrapper>
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <div className="grid grid-cols-2 gap-2">
          <Button size="lg" variant="outline" disabled={remove.isPending} onClick={onClose}>
            Keep it
          </Button>
          <Button size="lg" variant="danger" disabled={typed.trim() !== school.slug} isLoading={remove.isPending} onClick={() => void run()}>
            Delete for good
          </Button>
        </div>
      </div>
    </Modal>
  );
}

const ADD_FIELDS = new Set(Object.keys(onboardSchoolSchema.shape));

function AddSchool({ onClose }: { onClose: () => void }) {
  const { toast } = useToast();
  const add = useOnboardTenant();
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<OnboardSchoolResult | null>(null);
  const form = useForm<OnboardSchoolInput>({
    resolver: zodResolver(onboardSchoolSchema),
    defaultValues: { name: '', slug: '', planTier: 'standard', billingCycle: 'monthly', adminName: '', adminEmail: '', adminPassword: '' },
  });
  const { errors } = form.formState;
  const planTier = useWatch({ control: form.control, name: 'planTier' });
  const billingCycle = useWatch({ control: form.control, name: 'billingCycle' });
  const save = async (values: OnboardSchoolInput) => {
    setError(null);
    try {
      setCreated(await add.mutateAsync(values));
    } catch (err) {
      setError(applyApiErrorsToForm(err, form.setError, ADD_FIELDS));
    }
  };
  const login = created?.adminCredentials;
  const copy = async () => {
    const text = [`School: ${created?.tenant.name ?? ''}`, `School code: ${created?.tenant.slug ?? ''}`, `Email: ${login?.email ?? ''}`, ...(login?.temporaryPassword ? [`Password: ${login.temporaryPassword}`] : [])].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: 'Login copied', variant: 'success' });
    } catch {
      toast({ title: 'Could not copy', description: 'Select the text and copy it yourself.', variant: 'error' });
    }
  };

  return (
    // Closing while it saves would lose the password, which is shown only once.
    <Modal open onOpenChange={(open) => !open && !add.isPending && onClose()} title={created ? `${created.tenant.name} is ready` : 'Add a school'}>
      {created ? (
        <div className="space-y-4 text-sm">
          <Note tone="amber">Copy this now. The password is not shown again.</Note>
          <div className="space-y-2.5 rounded-xl bg-slate-100 p-4 select-text">
            <Fact label="School code">{created.tenant.slug}</Fact>
            <Fact label="Email">{login?.email}</Fact>
            <Fact label="Password">{login?.temporaryPassword ? <strong className="font-semibold">{login.temporaryPassword}</strong> : 'The one you typed'}</Fact>
          </div>
          <p className="text-slate-600">Give it only to the school admin. They can change the password under Settings.</p>
          <div className="grid grid-cols-2 gap-2">
            <Button size="lg" variant="outline" onClick={onClose}>
              Done
            </Button>
            <Button size="lg" onClick={() => void copy()}>
              <Copy className="size-4" /> Copy login
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={form.handleSubmit(save)} className="space-y-4" noValidate>
          <FieldWrapper label="Name of the school" htmlFor="as-name" required error={errors.name?.message}>
            <Input id="as-name" className="h-11" hasError={Boolean(errors.name)} {...form.register('name')} />
          </FieldWrapper>
          <FieldWrapper label="School code" htmlFor="as-slug" required hint="Short, in small letters, like sunrise-academy. It cannot be changed later." error={errors.slug?.message}>
            <Input id="as-slug" className="h-11" autoCapitalize="none" hasError={Boolean(errors.slug)} {...form.register('slug')} />
          </FieldWrapper>
          <Choice label="Plan" grow options={PLANS} value={planTier} onChange={(value) => form.setValue('planTier', value)} />
          <Choice label="Paid" grow options={CYCLES} value={billingCycle} onChange={(value) => form.setValue('billingCycle', value)} />
          <FieldWrapper label={billingCycle === 'yearly' ? 'Amount a year, in ₹' : 'Amount a month, in ₹'} htmlFor="as-fee" required error={errors.feeAmount?.message}>
            <Input id="as-fee" type="number" min={0} step="any" className="h-11" hasError={Boolean(errors.feeAmount)} {...form.register('feeAmount', { valueAsNumber: true })} />
          </FieldWrapper>
          <div className="grid gap-3 sm:grid-cols-2">
            <FieldWrapper label="School admin’s name" htmlFor="as-admin" required error={errors.adminName?.message}>
              <Input id="as-admin" className="h-11" hasError={Boolean(errors.adminName)} {...form.register('adminName')} />
            </FieldWrapper>
            <FieldWrapper label="School admin’s email" htmlFor="as-email" required error={errors.adminEmail?.message}>
              <Input id="as-email" type="email" className="h-11" autoComplete="off" hasError={Boolean(errors.adminEmail)} {...form.register('adminEmail')} />
            </FieldWrapper>
          </div>
          <FieldWrapper label="Password" htmlFor="as-password" hint="Leave empty and we make one for you." error={errors.adminPassword?.message}>
            <PasswordInput id="as-password" className="h-11" autoComplete="new-password" hasError={Boolean(errors.adminPassword)} {...form.register('adminPassword')} />
          </FieldWrapper>
          {error ? <AlertBanner variant="error" message={error} /> : null}
          <Button type="submit" size="lg" className="w-full" isLoading={add.isPending}>
            Add school
          </Button>
        </form>
      )}
    </Modal>
  );
}
