import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useSearchParams } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Chip, Choice, DataTable, EmptyLine, NameCell, Panel, Row, Split } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { formatCurrencyMinor, formatDateShort } from '@/shared/lib/formatters';
import { addMonths, dayLabel, plainLabel, plural, todayIso } from '@/shared/lib/labels';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { billingState, canSuspendNow, CYCLES, daysLate, PLANS } from '../billing';
import { useAllTenants, useEnforceOverdue, useUpdateSubscription } from '../hooks/useSuperAdmin';
import { updateSubscriptionSchema, type UpdateSubscriptionInput } from '../schemas/superAdminSchemas';
import type { SchoolTenantSummary } from '../types/superAdminTypes';

const FIELDS = new Set(Object.keys(updateSubscriptionSchema.shape));
const moneyOf = (s: SchoolTenantSummary) => (s.subscription ? formatCurrencyMinor(s.subscription.amountMinorUnits, s.subscription.currency) : '–');

export function SubscriptionsPage() {
  const [params, setParams] = useSearchParams();
  const schools = useAllTenants();
  const [search, setSearch] = useState('');
  const [suspending, setSuspending] = useState(false);

  const text = search.trim().toLowerCase();
  const sorted = [...(schools.data ?? [])].sort((a, b) => billingState(b).rank - billingState(a).rank || a.name.localeCompare(b.name));
  const shown = sorted.filter((s) => `${s.name} ${s.slug}`.toLowerCase().includes(text));
  const late = sorted.filter((s) => billingState(s).label === 'Late');
  const picked = sorted.find((s) => s.id === params.get('school')) ?? shown[0];
  const pick = (id: string) => {
    setParams({ school: id }, { replace: true });
    window.setTimeout(() => document.getElementById('plan-form')?.scrollIntoView({ block: 'nearest' }));
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Billing" />
      {schools.error ? <AlertBanner variant="error" message={getSafeErrorMessage(schools.error)} /> : null}
      {late.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-800">
          <ul className="space-y-1">
            {late.map((s) => {
              const from = s.subscription?.autoSuspendAt;
              return (
                <li key={s.id}>
                  <strong className="font-semibold">
                    {s.name} is {daysLate(s) > 0 ? `${plural(daysLate(s), 'day')} late` : 'late'} with {moneyOf(s)}.
                  </strong>{' '}
                  {canSuspendNow(s) ? 'It can be suspended now.' : from ? `It can be suspended from ${dayLabel(from, { day: 'numeric', month: 'long' })}.` : 'It has no day to suspend from.'}
                </li>
              );
            })}
          </ul>
          <Button variant="outline" className="text-slate-900" disabled={!late.some(canSuspendNow)} onClick={() => setSuspending(true)}>
            Suspend late schools
          </Button>
        </div>
      ) : null}
      <Split className="lg:grid-cols-[minmax(0,1.75fr)_minmax(300px,1fr)]">
        <Panel flush title="All schools" action={<Input type="search" aria-label="Find a school" placeholder="Find a school" className="h-11 w-52" value={search} onChange={(e) => setSearch(e.target.value)} />}>
          {schools.isLoading ? <SkeletonBlock className="m-5 h-48" /> : null}
          {schools.data && shown.length === 0 ? <EmptyLine>{text ? 'No school matches.' : 'No schools yet.'}</EmptyLine> : null}
          {shown.length > 0 ? (
            <DataTable
              min={640}
              columns={[
                { label: 'School', width: 28 },
                { label: 'Plan', width: 22 },
                { label: 'Amount', width: 15, align: 'right' },
                { label: 'Paid until', width: 17 },
                { label: 'Status', width: 18, align: 'right' },
              ]}
            >
              {shown.map((s) => {
                const state = billingState(s);
                const selected = s.id === picked?.id;
                return (
                  <Row key={s.id} selected={selected}>
                    <NameCell name={s.name} selected={selected} onSelect={() => pick(s.id)} />
                    <td>{s.subscription ? `${plainLabel(s.subscription.planTier)}, ${s.subscription.billingCycle}` : '–'}</td>
                    <td className="text-right">{moneyOf(s)}</td>
                    <td>{s.subscription?.currentPeriodEnd ? formatDateShort(s.subscription.currentPeriodEnd) : '–'}</td>
                    <td className="text-right">
                      <Chip tone={state.tone}>{state.label}</Chip>
                    </td>
                  </Row>
                );
              })}
            </DataTable>
          ) : null}
        </Panel>
        {picked ? <PlanForm key={`${picked.id}-${JSON.stringify(picked.subscription)}`} school={picked} /> : null}
      </Split>
      {suspending ? <SuspendLate names={late.filter(canSuspendNow).map((s) => s.name)} onClose={() => setSuspending(false)} /> : null}
    </div>
  );
}

function PlanForm({ school }: { school: SchoolTenantSummary }) {
  const { toast } = useToast();
  const update = useUpdateSubscription();
  const [error, setError] = useState<string | null>(null);
  const plan = school.subscription;
  const today = todayIso();
  const form = useForm<UpdateSubscriptionInput>({
    resolver: zodResolver(updateSubscriptionSchema),
    defaultValues: {
      planTier: plan?.planTier ?? school.planTier ?? 'basic',
      billingCycle: plan?.billingCycle ?? 'monthly',
      status: (plan?.status as UpdateSubscriptionInput['status']) ?? 'active',
      feeAmount: plan ? plan.amountMinorUnits / 100 : undefined,
      currency: plan?.currency ?? 'INR',
      currentPeriodStart: plan?.currentPeriodStart?.slice(0, 10) ?? today,
      currentPeriodEnd: plan?.currentPeriodEnd?.slice(0, 10) ?? `${addMonths(today.slice(0, 7), 1)}-${today.slice(8) > '28' ? '28' : today.slice(8)}`,
      autoSuspendAt: plan?.autoSuspendAt?.slice(0, 10) ?? '',
    },
  });
  const { errors } = form.formState;
  const planTier = useWatch({ control: form.control, name: 'planTier' });
  const billingCycle = useWatch({ control: form.control, name: 'billingCycle' });
  const save = async (values: UpdateSubscriptionInput) => {
    setError(null);
    try {
      await update.mutateAsync({ tenantId: school.id, payload: values });
      toast({ title: `Saved for ${school.name}`, variant: 'success' });
    } catch (err) {
      setError(applyApiErrorsToForm(err, form.setError, FIELDS));
    }
  };
  return (
    <Panel id="plan-form" title={school.name} sub={school.status === 'suspended' ? 'This school is suspended. Open it again under Schools.' : undefined}>
      <form onSubmit={form.handleSubmit(save)} className="space-y-3.5" noValidate>
        <Choice label="Plan" grow options={PLANS} value={planTier} onChange={(value) => form.setValue('planTier', value)} />
        <Choice label="Paid" grow options={CYCLES} value={billingCycle} onChange={(value) => form.setValue('billingCycle', value)} />
        <div className="grid grid-cols-2 gap-3">
          <FieldWrapper label="Amount" htmlFor="pf-fee" required error={errors.feeAmount?.message}>
            <Input id="pf-fee" type="number" min={0} step="any" className="h-11" hasError={Boolean(errors.feeAmount)} {...form.register('feeAmount', { valueAsNumber: true })} />
          </FieldWrapper>
          <FieldWrapper label="Currency" htmlFor="pf-currency" required error={errors.currency?.message}>
            <Input id="pf-currency" maxLength={3} className="h-11 uppercase" hasError={Boolean(errors.currency)} {...form.register('currency')} />
          </FieldWrapper>
          <FieldWrapper label="Paid from" htmlFor="pf-start" required error={errors.currentPeriodStart?.message}>
            <Input id="pf-start" type="date" className="h-11" hasError={Boolean(errors.currentPeriodStart)} {...form.register('currentPeriodStart')} />
          </FieldWrapper>
          <FieldWrapper label="Paid until" htmlFor="pf-end" required error={errors.currentPeriodEnd?.message}>
            <Input id="pf-end" type="date" className="h-11" hasError={Boolean(errors.currentPeriodEnd)} {...form.register('currentPeriodEnd')} />
          </FieldWrapper>
          <FieldWrapper label="Status" htmlFor="pf-status">
            <SelectInput id="pf-status" className="h-11" {...form.register('status')}>
              <option value="active">Paid</option>
              <option value="trialing">Trial</option>
              <option value="past_due">Late</option>
              <option value="cancelled">Cancelled</option>
            </SelectInput>
          </FieldWrapper>
          <FieldWrapper label="Suspend from" htmlFor="pf-suspend" error={errors.autoSuspendAt?.message}>
            <Input id="pf-suspend" type="date" className="h-11" {...form.register('autoSuspendAt')} />
          </FieldWrapper>
        </div>
        <p className="text-slate-600">A late school is suspended only when you press Suspend late schools, on or after this day. Leave it empty to never suspend this school.</p>
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <Button type="submit" size="lg" className="w-full" isLoading={update.isPending}>
          Save
        </Button>
      </form>
    </Panel>
  );
}

function SuspendLate({ names, onClose }: { names: string[]; onClose: () => void }) {
  const { toast } = useToast();
  const enforce = useEnforceOverdue();
  const [error, setError] = useState<string | null>(null);
  const run = async () => {
    setError(null);
    try {
      const { suspendedCount } = await enforce.mutateAsync();
      toast({ title: suspendedCount > 0 ? `${plural(suspendedCount, 'school')} suspended` : 'No school was suspended', variant: 'success' });
      onClose();
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };
  return (
    <Modal open onOpenChange={(open) => !open && !enforce.isPending && onClose()} title={`Suspend ${names.length === 1 ? names[0] : `${names.length} schools`}?`}>
      <div className="space-y-4 text-sm">
        {names.length > 1 ? <p className="font-semibold">{names.join(', ')}</p> : null}
        <p>Staff, students and parents there cannot use the app from this moment. Nothing is deleted, and you can open the school again.</p>
        {error ? <AlertBanner variant="error" message={error} /> : null}
        <div className="grid grid-cols-2 gap-2">
          <Button size="lg" variant="outline" disabled={enforce.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button size="lg" variant="danger" isLoading={enforce.isPending} onClick={() => void run()}>
            Suspend
          </Button>
        </div>
      </div>
    </Modal>
  );
}
