import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/app/providers/ToastContext';
import { formatCount } from '@/shared/components/charts/usageFormat';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Note, Panel } from '@/shared/components/ui/Kit';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { formatRupees, questionsFor } from '../aiDisplay';
import { useSaveSchoolPlan } from '../hooks/useAi';
import { planSchema, type PlanInput } from '../schemas/aiSchemas';
import type { AiPackage, SchoolAiPlan } from '../types/aiTypes';

const CUSTOM = 'custom';
const PLAN_FIELDS = new Set(Object.keys(planSchema.shape));

function defaultValues(plan: SchoolAiPlan | null): Partial<PlanInput> {
  if (plan) {
    const { packageName, creditAllowance, contractStart, contractEnd, priceAmountInr, taxPercent, priceIncludesTax, status } = plan;
    return { packageName, creditAllowance, contractStart, contractEnd, priceAmountInr, taxPercent, priceIncludesTax, status };
  }
  const start = new Date();
  const end = new Date(start);
  end.setFullYear(end.getFullYear() + 1);
  end.setDate(end.getDate() - 1);
  const iso = (date: Date) => date.toLocaleDateString('en-CA');
  return { packageName: null, contractStart: iso(start), contractEnd: iso(end), taxPercent: 18, priceIncludesTax: true, status: 'active' };
}

export function PlanCard({ tenantId, plan, packages }: { tenantId: string; plan: SchoolAiPlan | null; packages: AiPackage[] }) {
  const { toast } = useToast();
  const save = useSaveSchoolPlan(tenantId);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<PlanInput>({ resolver: zodResolver(planSchema), defaultValues: defaultValues(plan) });
  const { errors } = form.formState;
  const values = useWatch({ control: form.control });
  const { contractStart } = values;
  const [choice, setChoice] = useState(() => {
    const current = packages.find((p) => p.name === plan?.packageName);
    return current?.id ?? (plan || packages.length === 0 ? CUSTOM : '');
  });
  const chosen = packages.find((p) => p.id === choice);
  const outdated =
    chosen !== undefined &&
    (chosen.creditAllowance !== values.creditAllowance ||
      chosen.priceAmountInr !== values.priceAmountInr ||
      chosen.taxPercent !== values.taxPercent ||
      chosen.priceIncludesTax !== values.priceIncludesTax);

  const choose = (next: string) => {
    setChoice(next);
    setFormError(null);
    const picked = packages.find((p) => p.id === next);
    form.setValue('packageName', picked?.name ?? null);
    if (!picked) return;
    form.setValue('creditAllowance', picked.creditAllowance);
    form.setValue('priceAmountInr', picked.priceAmountInr);
    form.setValue('taxPercent', picked.taxPercent);
    form.setValue('priceIncludesTax', picked.priceIncludesTax);
    form.clearErrors();
  };

  const submit = form.handleSubmit(async (input) => {
    setFormError(null);
    try {
      await save.mutateAsync(input);
      toast({ title: 'AI plan saved', variant: 'success' });
    } catch (error) {
      setFormError(applyApiErrorsToForm(error, form.setError, PLAN_FIELDS));
    }
  });

  return (
    <Panel id="ai-plan" title="AI plan">
      {plan ? null : <Note tone="amber">No plan yet. AI does not work for this school until you save one.</Note>}
      <form onSubmit={(event) => void submit(event)} className="space-y-3.5" noValidate>
        <FieldWrapper label="Package" htmlFor="plan-package" required>
          <SelectInput id="plan-package" className="h-11" value={choice} onChange={(event) => choose(event.target.value)}>
            {choice === '' ? <option value="">Choose a package</option> : null}
            {packages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}, up to {formatCount(p.maxUsers)} users
              </option>
            ))}
            <option value={CUSTOM}>Custom numbers</option>
          </SelectInput>
        </FieldWrapper>
        {chosen && values.creditAllowance !== undefined && values.priceAmountInr !== undefined ? (
          <Note tone="blue">
            <strong className="font-semibold">{formatRupees(values.priceAmountInr)} a year</strong>
            {values.priceIncludesTax ? ', with tax' : `, plus ${values.taxPercent}% tax`}. About {formatCount(questionsFor(values.creditAllowance))} questions ({formatCount(values.creditAllowance)} credits).
          </Note>
        ) : null}
        {outdated ? (
          <Note tone="amber" className="flex flex-wrap items-center justify-between gap-3">
            <span>You changed this package after the school got it. The school keeps the numbers above.</span>
            <Button type="button" variant="outline" onClick={() => choose(choice)}>
              Use the new numbers
            </Button>
          </Note>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          {choice === CUSTOM ? (
            <>
              <FieldWrapper
                label="Credits a year"
                htmlFor="plan-credits"
                required
                error={errors.creditAllowance?.message}
                hint={values.creditAllowance ? `About ${formatCount(questionsFor(values.creditAllowance))} questions` : undefined}
              >
                <Input id="plan-credits" type="number" min={0} step={1} className="h-11" hasError={Boolean(errors.creditAllowance)} {...form.register('creditAllowance', { valueAsNumber: true })} />
              </FieldWrapper>
              <FieldWrapper label="Price in ₹" htmlFor="plan-price" required error={errors.priceAmountInr?.message}>
                <Input id="plan-price" type="number" min={0} step="0.01" className="h-11" hasError={Boolean(errors.priceAmountInr)} {...form.register('priceAmountInr', { valueAsNumber: true })} />
              </FieldWrapper>
            </>
          ) : null}
          <FieldWrapper label="Starts" htmlFor="plan-start" required error={errors.contractStart?.message}>
            <Input id="plan-start" type="date" className="h-11" hasError={Boolean(errors.contractStart)} {...form.register('contractStart')} />
          </FieldWrapper>
          <FieldWrapper label="Ends" htmlFor="plan-end" required error={errors.contractEnd?.message}>
            <Input id="plan-end" type="date" className="h-11" hasError={Boolean(errors.contractEnd)} {...form.register('contractEnd')} />
          </FieldWrapper>
          {choice === CUSTOM ? (
            <FieldWrapper label="Tax in %" htmlFor="plan-tax" required error={errors.taxPercent?.message}>
              <Input id="plan-tax" type="number" min={0} max={100} step="0.01" className="h-11" hasError={Boolean(errors.taxPercent)} {...form.register('taxPercent', { valueAsNumber: true })} />
            </FieldWrapper>
          ) : null}
          <FieldWrapper label="Status" htmlFor="plan-status">
            <SelectInput id="plan-status" className="h-11" {...form.register('status')}>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </SelectInput>
          </FieldWrapper>
        </div>
        {choice === CUSTOM ? (
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" className="size-5 accent-brand-700" {...form.register('priceIncludesTax')} />
            The price already includes tax
          </label>
        ) : null}
        {plan && contractStart && contractStart !== plan.contractStart ? <Note tone="amber">A new start date begins a new year. Only use from that day counts against the credits.</Note> : null}
        {formError ? <AlertBanner variant="error" message={formError} /> : null}
        <Button type="submit" size="lg" className="w-full" disabled={choice === ''} isLoading={save.isPending}>
          Save plan
        </Button>
      </form>
    </Panel>
  );
}
