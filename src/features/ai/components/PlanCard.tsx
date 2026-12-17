import { useState, type ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { AllowanceMeter } from '@/shared/components/charts/UsageCharts';
import { formatCalendarDate, formatCount } from '@/shared/components/charts/usageFormat';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { formatRupees } from '../aiDisplay';
import { useSaveSchoolPlan } from '../hooks/useAi';
import { planSchema, type PlanInput } from '../schemas/aiSchemas';
import type { AllowanceForecast, SchoolAiPlan, SchoolAiRow } from '../types/aiTypes';

const PLAN_FIELDS = new Set(Object.keys(planSchema.shape));

export function PlanCard({ school, forecast }: { school: SchoolAiRow; forecast: AllowanceForecast | null }) {
  const [editing, setEditing] = useState(false);
  const { plan } = school;
  return (
    <Card>
      <CardHeader
        title="Yearly plan"
        description="The credits this school can use in its contract year, and what it pays."
        action={
          <Button size="sm" variant={plan ? 'outline' : 'primary'} onClick={() => setEditing(true)}>
            {plan ? 'Edit plan' : 'Set plan'}
          </Button>
        }
      />
      <CardContent>
        {plan ? (
          <PlanDetails plan={plan} school={school} forecast={forecast} />
        ) : (
          <p className="py-6 text-center text-sm text-slate-500">
            No plan yet. AI stays blocked for this school until you set one.
          </p>
        )}
      </CardContent>
      <Modal
        open={editing}
        onOpenChange={setEditing}
        title={`AI plan for ${school.name}`}
        description="Student questions, teacher PDFs and published notes all use the same yearly credits."
        maxWidth="max-w-2xl"
      >
        <PlanForm tenantId={school.tenantId} plan={plan} onDone={() => setEditing(false)} />
      </Modal>
    </Card>
  );
}

function PlanDetails({
  plan,
  school,
  forecast,
}: {
  plan: SchoolAiPlan;
  school: SchoolAiRow;
  forecast: AllowanceForecast | null;
}) {
  const margin = school.marginToDateInr;
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
          <span className="text-slate-700">
            <strong className="font-semibold text-slate-900">{formatCount(plan.creditsUsed)}</strong> of{' '}
            {formatCount(plan.creditAllowance)} credits used ({plan.percentUsed}%)
          </span>
          <span className="text-slate-600">{formatCount(plan.creditsRemaining)} left</span>
        </div>
        <AllowanceMeter percentUsed={plan.percentUsed} label="Yearly allowance used" />
        {forecast ? (
          <p className="text-xs text-slate-600">
            About {formatCount(Math.ceil(forecast.averagePerDay))} credits a day recently.{' '}
            {forecast.runsOutOn
              ? `At this pace the allowance runs out on ${formatCalendarDate(forecast.runsOutOn)}, before the contract ends.`
              : 'At this pace the allowance lasts until the contract ends.'}
          </p>
        ) : null}
      </div>
      <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <Detail label="Contract">
          {formatCalendarDate(plan.contractStart)} to {formatCalendarDate(plan.contractEnd)}
        </Detail>
        <Detail label="Price with tax">{formatRupees(plan.totalInr)}</Detail>
        <Detail label="Net price">
          {formatRupees(plan.netInr)} <span className="text-slate-500">+ {formatRupees(plan.taxInr)} tax</span>
        </Detail>
        <Detail label="AI cost this contract">{formatRupees(school.contract.costInr)}</Detail>
        <Detail label="Margin to date">
          <span className={margin !== null && margin < 0 ? 'text-rose-700' : undefined}>{formatRupees(margin)}</span>
        </Detail>
        <Detail label="Plan status">{plan.status === 'active' ? 'Active' : 'Suspended'}</Detail>
      </dl>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-900">{children}</dd>
    </div>
  );
}

function defaultValues(plan: SchoolAiPlan | null): Partial<PlanInput> {
  if (plan) {
    const { creditAllowance, contractStart, contractEnd, priceAmountInr, taxPercent, priceIncludesTax, status } = plan;
    return { creditAllowance, contractStart, contractEnd, priceAmountInr, taxPercent, priceIncludesTax, status };
  }
  const start = new Date();
  const end = new Date(start);
  end.setFullYear(end.getFullYear() + 1);
  end.setDate(end.getDate() - 1);
  const iso = (date: Date) => date.toLocaleDateString('en-CA');
  return { contractStart: iso(start), contractEnd: iso(end), taxPercent: 18, priceIncludesTax: true, status: 'active' };
}

function PlanForm({ tenantId, plan, onDone }: { tenantId: string; plan: SchoolAiPlan | null; onDone: () => void }) {
  const { toast } = useToast();
  const save = useSaveSchoolPlan(tenantId);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<PlanInput>({ resolver: zodResolver(planSchema), defaultValues: defaultValues(plan) });
  const { errors } = form.formState;
  const contractStart = useWatch({ control: form.control, name: 'contractStart' });

  const submit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await save.mutateAsync(values);
      toast({ title: 'AI plan saved', variant: 'success' });
      onDone();
    } catch (error) {
      setFormError(applyApiErrorsToForm(error, form.setError, PLAN_FIELDS));
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4" noValidate>
      {formError ? <AlertBanner variant="error" message={formError} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldWrapper label="Credits for the year" htmlFor="plan-credits" required error={errors.creditAllowance?.message}>
          <Input
            id="plan-credits"
            type="number"
            min={0}
            step={1}
            hasError={Boolean(errors.creditAllowance)}
            {...form.register('creditAllowance', { valueAsNumber: true })}
          />
        </FieldWrapper>
        <FieldWrapper label="Plan status" htmlFor="plan-status">
          <SelectInput id="plan-status" {...form.register('status')}>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </SelectInput>
        </FieldWrapper>
        <FieldWrapper label="Contract start" htmlFor="plan-start" required error={errors.contractStart?.message}>
          <Input id="plan-start" type="date" hasError={Boolean(errors.contractStart)} {...form.register('contractStart')} />
        </FieldWrapper>
        <FieldWrapper label="Contract end" htmlFor="plan-end" required error={errors.contractEnd?.message}>
          <Input id="plan-end" type="date" hasError={Boolean(errors.contractEnd)} {...form.register('contractEnd')} />
        </FieldWrapper>
        <FieldWrapper label="Price for the year (₹)" htmlFor="plan-price" required error={errors.priceAmountInr?.message}>
          <Input
            id="plan-price"
            type="number"
            min={0}
            step="0.01"
            hasError={Boolean(errors.priceAmountInr)}
            {...form.register('priceAmountInr', { valueAsNumber: true })}
          />
        </FieldWrapper>
        <FieldWrapper label="Tax (%)" htmlFor="plan-tax" required error={errors.taxPercent?.message}>
          <Input
            id="plan-tax"
            type="number"
            min={0}
            max={100}
            step="0.01"
            hasError={Boolean(errors.taxPercent)}
            {...form.register('taxPercent', { valueAsNumber: true })}
          />
        </FieldWrapper>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" className="size-4 accent-brand-700" {...form.register('priceIncludesTax')} />
        The price already includes tax
      </label>
      {plan && contractStart && contractStart !== plan.contractStart ? (
        <AlertBanner
          variant="warning"
          message="A new start date begins a new contract. Only usage from that date will count against the credits."
        />
      ) : null}
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" disabled={save.isPending} onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" isLoading={save.isPending}>
          Save plan
        </Button>
      </div>
    </form>
  );
}
