import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { formatCount } from '@/shared/components/charts/usageFormat';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, Input } from '@/shared/components/ui/FormControls';
import { DataTable, EmptyLine, ListFoot, NameCell, Panel, Row } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { costPerCredit, CREDITS_PER_QUESTION, formatRupees, netPrice, questionsFor } from '../aiDisplay';
import { useDeletePackage, useSavePackage } from '../hooks/useAi';
import { packageSchema, type PackageInput } from '../schemas/aiSchemas';
import type { AiPackage, ModelRate } from '../types/aiTypes';
import { ConfirmModal } from './ConfirmModal';

const PACKAGE_FIELDS = new Set(Object.keys(packageSchema.shape));

/** The packages schools can buy. `chatRate` is the price of the model that answers, used to estimate the cost. */
export function PackagesCard({ packages, chatRate }: { packages: AiPackage[]; chatRate: ModelRate | undefined }) {
  const { toast } = useToast();
  const remove = useDeletePackage();
  const [editing, setEditing] = useState<AiPackage | 'new' | null>(null);
  const [removing, setRemoving] = useState<AiPackage | null>(null);
  const perCredit = costPerCredit(chatRate);

  const confirmRemove = async (item: AiPackage) => {
    try {
      await remove.mutateAsync(item.id);
      toast({ title: `${item.name} removed`, variant: 'success' });
    } catch (error) {
      toast({ title: `${item.name} was not removed`, description: getSafeErrorMessage(error), variant: 'error' });
    }
    setRemoving(null);
  };

  return (
    <Panel
      flush
      title="Packages"
      sub="What schools can buy. Open a school to give it one."
      action={
        <Button size="lg" variant="outline" onClick={() => setEditing('new')}>
          Add a package
        </Button>
      }
    >
      {packages.length === 0 ? <EmptyLine>No packages yet.</EmptyLine> : null}
      {packages.length > 0 ? (
        <DataTable
          min={800}
          columns={[
            { label: 'Package', width: 20 },
            { label: 'Questions a year', width: 18, align: 'right' },
            { label: 'School pays', width: 15, align: 'right' },
            { label: 'Costs you up to', width: 14, align: 'right' },
            { label: 'Left over', width: 13, align: 'right' },
            { label: '', width: 20, align: 'right' },
          ]}
        >
          {packages.map((item) => {
            const cost = perCredit === null ? null : Math.round(item.creditAllowance * perCredit);
            const left = cost === null ? null : Math.round(netPrice(item)) - cost;
            return (
              <Row key={item.id}>
                <NameCell name={item.name} detail={`Up to ${formatCount(item.maxUsers)} users`} />
                <td className="text-right">
                  About {formatCount(questionsFor(item.creditAllowance))}
                  <span className="block text-[13px] text-slate-600">{formatCount(item.creditAllowance)} credits</span>
                </td>
                <td className="text-right">
                  {formatRupees(item.priceAmountInr)}
                  <span className="block text-[13px] text-slate-600">{item.priceIncludesTax ? 'with tax' : `plus ${item.taxPercent}% tax`}</span>
                </td>
                <td className="text-right">{formatRupees(cost)}</td>
                <td className={`text-right ${left !== null && left < 0 ? 'font-semibold text-rose-700' : ''}`}>{formatRupees(left)}</td>
                <td>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" aria-label={`Change ${item.name}`} onClick={() => setEditing(item)}>
                      Change
                    </Button>
                    <Button variant="outline" aria-label={`Remove ${item.name}`} onClick={() => setRemoving(item)}>
                      Remove
                    </Button>
                  </div>
                </td>
              </Row>
            );
          })}
        </DataTable>
      ) : null}
      <ListFoot>
        {perCredit === null
          ? 'The cost shows here once the prices of the answer model are right. See Model prices below.'
          : 'An estimate, if a school uses every credit. “Left over” is the price without tax, minus that cost.'}
      </ListFoot>
      <Modal
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editing === 'new' ? 'Add a package' : `Change ${editing?.name ?? 'package'}`}
        description="Schools that already have a package keep what they bought."
      >
        {editing ? <PackageForm item={editing === 'new' ? null : editing} perCredit={perCredit} onDone={() => setEditing(null)} /> : null}
      </Modal>
      <ConfirmModal
        open={removing !== null}
        title={`Remove ${removing?.name ?? 'this package'}?`}
        description="You can no longer give it to a school. Schools that already have it keep what they bought."
        confirmLabel="Remove"
        isLoading={remove.isPending}
        onConfirm={() => removing && void confirmRemove(removing)}
        onClose={() => setRemoving(null)}
      />
    </Panel>
  );
}

function PackageForm({ item, perCredit, onDone }: { item: AiPackage | null; perCredit: number | null; onDone: () => void }) {
  const { toast } = useToast();
  const save = useSavePackage();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<PackageInput>({
    resolver: zodResolver(packageSchema),
    defaultValues: item
      ? {
          name: item.name,
          maxUsers: item.maxUsers,
          questions: Math.max(1, questionsFor(item.creditAllowance)),
          priceAmountInr: item.priceAmountInr,
          taxPercent: item.taxPercent,
          priceIncludesTax: item.priceIncludesTax,
        }
      : { taxPercent: 18, priceIncludesTax: true },
  });
  const { errors } = form.formState;
  const { questions } = useWatch({ control: form.control });
  const credits = questions ? questions * CREDITS_PER_QUESTION : 0;

  const submit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await save.mutateAsync({ ...values, id: item?.id });
      toast({ title: `${values.name} saved`, variant: 'success' });
      onDone();
    } catch (error) {
      setFormError(applyApiErrorsToForm(error, form.setError, PACKAGE_FIELDS));
    }
  });

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4" noValidate>
      {formError ? <AlertBanner variant="error" message={formError} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldWrapper label="Name" htmlFor="package-name" required error={errors.name?.message}>
          <Input id="package-name" hasError={Boolean(errors.name)} {...form.register('name')} />
        </FieldWrapper>
        <FieldWrapper label="For schools with up to (users)" htmlFor="package-users" required error={errors.maxUsers?.message}>
          <Input id="package-users" type="number" min={1} step={1} hasError={Boolean(errors.maxUsers)} {...form.register('maxUsers', { valueAsNumber: true })} />
        </FieldWrapper>
        <FieldWrapper
          label="Questions a year"
          htmlFor="package-questions"
          required
          error={errors.questions?.message}
          hint={credits > 0 ? `${formatCount(credits)} credits${perCredit === null ? '' : `, costs you up to ${formatRupees(Math.round(credits * perCredit))}`}` : undefined}
        >
          <Input id="package-questions" type="number" min={1} step={1} hasError={Boolean(errors.questions)} {...form.register('questions', { valueAsNumber: true })} />
        </FieldWrapper>
        <FieldWrapper label="School pays a year, in ₹" htmlFor="package-price" required error={errors.priceAmountInr?.message}>
          <Input id="package-price" type="number" min={0} step="0.01" hasError={Boolean(errors.priceAmountInr)} {...form.register('priceAmountInr', { valueAsNumber: true })} />
        </FieldWrapper>
        <FieldWrapper label="Tax in %" htmlFor="package-tax" required error={errors.taxPercent?.message}>
          <Input id="package-tax" type="number" min={0} max={100} step="0.01" hasError={Boolean(errors.taxPercent)} {...form.register('taxPercent', { valueAsNumber: true })} />
        </FieldWrapper>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 self-end">
          <input type="checkbox" className="size-5 accent-brand-700" {...form.register('priceIncludesTax')} />
          The price already includes tax
        </label>
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" disabled={save.isPending} onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" isLoading={save.isPending}>
          Save package
        </Button>
      </div>
    </form>
  );
}
