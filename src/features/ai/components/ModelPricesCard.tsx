import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, Input } from '@/shared/components/ui/FormControls';
import { Chip, DataTable, EmptyLine, Note, Panel, Row } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { formatRupees, ratesLookSwapped, SUGGESTED_RATES } from '../aiDisplay';
import { useSaveRate } from '../hooks/useAi';
import { rateSchema, type RateInput } from '../schemas/aiSchemas';
import type { ModelRate, PlatformAiSettings } from '../types/aiTypes';

const RATE_FIELDS = new Set(Object.keys(rateSchema.shape));

export function ModelPricesCard({
  rates,
  missingRates,
  platform,
}: {
  rates: ModelRate[];
  missingRates: string[];
  platform: PlatformAiSettings;
}) {
  const [editing, setEditing] = useState<Partial<RateInput> | null>(null);
  return (
    <Panel
      flush
      title="Model prices"
      sub="Credits are what a school uses up. The ₹ prices are what Claude charges you."
      action={
        <Button size="lg" variant="outline" onClick={() => setEditing({ kind: 'chat' })}>
          Add a model
        </Button>
      }
    >
      {missingRates.map((model) => (
        <div key={model} className="px-5 pb-4 sm:px-6">
          <Note tone="amber" className="flex flex-wrap items-center justify-between gap-3">
            <span>
              <strong className="font-semibold">{model} has no price.</strong> AI does not work at any school until you add it.
            </span>
            <Button variant="outline" onClick={() => setEditing({ model, kind: 'chat', ...SUGGESTED_RATES[model] })}>
              Add price
            </Button>
          </Note>
        </div>
      ))}
      {rates.filter(ratesLookSwapped).map((rate) => (
        <div key={rate.model} className="px-5 pb-4 sm:px-6">
          <Note tone="amber" className="flex flex-wrap items-center justify-between gap-3">
            <span>
              <strong className="font-semibold">Check the numbers for {rate.model}.</strong> The credits and the ₹ prices look swapped, so each question uses far too many credits.
            </span>
            <Button variant="outline" onClick={() => setEditing(rate)}>
              Check
            </Button>
          </Note>
        </div>
      ))}
      {rates.length === 0 ? <EmptyLine>No prices yet.</EmptyLine> : null}
      {rates.length > 0 ? (
        <DataTable
          min={760}
          columns={[
            { label: 'Model', width: 30 },
            { label: 'Credits, 1,000 tokens in', width: 15, align: 'right' },
            { label: 'Credits, 1,000 tokens out', width: 15, align: 'right' },
            { label: '₹, 1 million in', width: 15, align: 'right' },
            { label: '₹, 1 million out', width: 15, align: 'right' },
            { label: '', width: 10, align: 'right' },
          ]}
        >
          {rates.map((rate) => (
            <Row key={rate.model}>
              <th scope="row" className="text-left font-semibold">
                {rate.model} {rate.model === platform.chatModel ? <Chip tone="blue" className="ml-1">In use</Chip> : null}
              </th>
              <td className="text-right">{rate.creditsPerThousandInput}</td>
              <td className="text-right">{rate.creditsPerThousandOutput}</td>
              <td className="text-right">{formatRupees(rate.pricePerMillionInputInr)}</td>
              <td className="text-right">{formatRupees(rate.pricePerMillionOutputInr)}</td>
              <td className="text-right">
                <Button variant="outline" aria-label={`Change the price of ${rate.model}`} onClick={() => setEditing(rate)}>
                  Change
                </Button>
              </td>
            </Row>
          ))}
        </DataTable>
      ) : null}
      <Modal
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editing?.model ? `Price for ${editing.model}` : 'Add a model price'}
        description="A change applies to new AI calls only. Past cost and credits stay as they were."
      >
        {editing ? <RateForm initial={editing} onDone={() => setEditing(null)} /> : null}
      </Modal>
    </Panel>
  );
}

type NumberField =
  | 'creditsPerThousandInput'
  | 'creditsPerThousandOutput'
  | 'pricePerMillionInputInr'
  | 'pricePerMillionOutputInr';

function RateForm({ initial, onDone }: { initial: Partial<RateInput>; onDone: () => void }) {
  const { toast } = useToast();
  const save = useSaveRate();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<RateInput>({ resolver: zodResolver(rateSchema), defaultValues: initial });
  const { errors } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      await save.mutateAsync(values);
      toast({ title: `Price saved for ${values.model}`, variant: 'success' });
      onDone();
    } catch (error) {
      setFormError(applyApiErrorsToForm(error, form.setError, RATE_FIELDS));
    }
  });

  const numberField = (name: NumberField, label: string) => (
    <FieldWrapper label={label} htmlFor={name} required error={errors[name]?.message}>
      <Input
        id={name}
        type="number"
        min={0}
        step="any"
        hasError={Boolean(errors[name])}
        {...form.register(name, { valueAsNumber: true })}
      />
    </FieldWrapper>
  );

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4" noValidate>
      {formError ? <AlertBanner variant="error" message={formError} /> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <FieldWrapper label="Model name" htmlFor="rate-model" required error={errors.model?.message}>
          <Input
            id="rate-model"
            placeholder="claude-haiku-5-5"
            readOnly={Boolean(initial.model)}
            hasError={Boolean(errors.model)}
            {...form.register('model')}
          />
        </FieldWrapper>
        {numberField('creditsPerThousandInput', 'Credits per 1K input tokens')}
        {numberField('creditsPerThousandOutput', 'Credits per 1K output tokens')}
        {numberField('pricePerMillionInputInr', 'Claude price per 1M input (₹)')}
        {numberField('pricePerMillionOutputInr', 'Claude price per 1M output (₹)')}
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" disabled={save.isPending} onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" isLoading={save.isPending}>
          Save price
        </Button>
      </div>
    </form>
  );
}
