import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { FieldWrapper, Input, SelectInput } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { applyApiErrorsToForm } from '@/shared/lib/validation';
import { formatRupees } from '../aiDisplay';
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
  const inUse = [platform.chatModel, platform.embeddingModel];
  return (
    <Card>
      <CardHeader
        title="Model prices"
        description="Credits are what a school's allowance counts in. The ₹ prices are what Google charges you, used for cost and margin."
        action={
          <Button size="sm" variant="outline" onClick={() => setEditing({ kind: 'chat' })}>
            <Plus className="h-3.5 w-3.5" /> Add model
          </Button>
        }
      />
      <CardContent className="space-y-4">
        {missingRates.map((model) => (
          <AlertBanner
            key={model}
            variant="warning"
            message={`${model} is in use but has no price. AI is blocked for every school until you add it.`}
            action={
              <Button
                size="sm"
                onClick={() => setEditing({ model, kind: model === platform.embeddingModel ? 'embedding' : 'chat' })}
              >
                Add price
              </Button>
            }
          />
        ))}
        {rates.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-500">No prices yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-medium">Model</th>
                  <th className="px-3 py-2 text-right font-medium">Credits / 1K input</th>
                  <th className="px-3 py-2 text-right font-medium">Credits / 1K output</th>
                  <th className="px-3 py-2 text-right font-medium">₹ / 1M input</th>
                  <th className="px-3 py-2 text-right font-medium">₹ / 1M output</th>
                  <th className="px-3 py-2">
                    <span className="sr-only">Edit</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rates.map((rate) => (
                  <tr key={rate.model}>
                    <td className="px-3 py-2">
                      <span className="font-medium text-slate-900">{rate.model}</span>
                      {inUse.includes(rate.model) ? (
                        <Badge tone="teal" className="ml-2">
                          In use
                        </Badge>
                      ) : null}
                    </td>
                    <td className="px-3 py-2 text-right">{rate.creditsPerThousandInput}</td>
                    <td className="px-3 py-2 text-right">{rate.creditsPerThousandOutput}</td>
                    <td className="px-3 py-2 text-right">{formatRupees(rate.pricePerMillionInputInr)}</td>
                    <td className="px-3 py-2 text-right">{formatRupees(rate.pricePerMillionOutputInr)}</td>
                    <td className="px-3 py-2 text-right">
                      <Button size="sm" variant="ghost" aria-label={`Edit ${rate.model}`} onClick={() => setEditing(rate)}>
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
      <Modal
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editing?.model ? `Price for ${editing.model}` : 'Add a model price'}
        description="A change applies to new AI calls only. Past cost and credits stay as they were."
      >
        {editing ? <RateForm initial={editing} onDone={() => setEditing(null)} /> : null}
      </Modal>
    </Card>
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
            placeholder="gemini-2.5-flash"
            readOnly={Boolean(initial.model)}
            hasError={Boolean(errors.model)}
            {...form.register('model')}
          />
        </FieldWrapper>
        <FieldWrapper label="Used for" htmlFor="rate-kind">
          <SelectInput id="rate-kind" {...form.register('kind')}>
            <option value="chat">Answers</option>
            <option value="embedding">Note search</option>
          </SelectInput>
        </FieldWrapper>
        {numberField('creditsPerThousandInput', 'Credits per 1K input tokens')}
        {numberField('creditsPerThousandOutput', 'Credits per 1K output tokens')}
        {numberField('pricePerMillionInputInr', 'Google price per 1M input (₹)')}
        {numberField('pricePerMillionOutputInr', 'Google price per 1M output (₹)')}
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
