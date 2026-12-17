import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { FieldWrapper, SelectInput } from '@/shared/components/ui/FormControls';
import { ToggleSwitch } from '@/shared/components/ui/Primitives';
import { useAiModels, useUpdatePlatformAi } from '../hooks/useAi';
import { EMBEDDING_SIZES } from '../schemas/aiSchemas';
import type { ModelOption, PlatformAiSettings, UpdatePlatformAiInput } from '../types/aiTypes';
import { ConfirmModal } from './ConfirmModal';

/** Keeps the saved model in the list even when Gemini no longer offers it. */
function withSaved(options: ModelOption[], saved: string): ModelOption[] {
  return options.some((option) => option.id === saved)
    ? options
    : [{ id: saved, displayName: `${saved} (saved)` }, ...options];
}

/** The switch for every school, and the models every school uses. */
export function ModelsCard({ platform }: { platform: PlatformAiSettings }) {
  const { toast } = useToast();
  const models = useAiModels();
  const update = useUpdatePlatformAi();
  const [chatModel, setChatModel] = useState(platform.chatModel);
  const [embeddingModel, setEmbeddingModel] = useState(platform.embeddingModel);
  const [embeddingDimensions, setEmbeddingDimensions] = useState(platform.embeddingDimensions);
  const [confirmingOff, setConfirmingOff] = useState(false);

  const searchChanged =
    embeddingModel !== platform.embeddingModel || embeddingDimensions !== platform.embeddingDimensions;
  const changed = searchChanged || chatModel !== platform.chatModel;

  const save = async (input: UpdatePlatformAiInput, done: string) => {
    try {
      await update.mutateAsync(input);
      toast({ title: done, variant: 'success' });
    } catch (error) {
      toast({ title: 'Not saved', description: getSafeErrorMessage(error), variant: 'error' });
    }
    setConfirmingOff(false);
  };

  return (
    <Card>
      <CardHeader title="Models for all schools" description="Every school uses these models, with its own key or the default key." />
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between gap-4 rounded-lg border border-hairline px-4 py-3">
          <div>
            <p className="text-sm font-medium text-slate-900">AI for all schools</p>
            <p className="text-xs text-slate-500">Turning this off stops AI everywhere, whatever each school's switch says.</p>
          </div>
          <ToggleSwitch
            checked={platform.enabled}
            disabled={update.isPending}
            ariaLabel="AI for all schools"
            onCheckedChange={(next) =>
              next ? void save({ enabled: true }, 'AI is on for the platform') : setConfirmingOff(true)
            }
          />
        </div>
        <FieldWrapper label="Model for answers" htmlFor="chat-model">
          <SelectInput id="chat-model" value={chatModel} onChange={(event) => setChatModel(event.target.value)}>
            {withSaved(models.data?.chat ?? [], chatModel).map((model) => (
              <option key={model.id} value={model.id}>
                {model.displayName}
              </option>
            ))}
          </SelectInput>
        </FieldWrapper>
        <div className="grid gap-4 sm:grid-cols-2">
          <FieldWrapper label="Model for note search" htmlFor="embedding-model">
            <SelectInput
              id="embedding-model"
              value={embeddingModel}
              onChange={(event) => setEmbeddingModel(event.target.value)}
            >
              {withSaved(models.data?.embedding ?? [], embeddingModel).map((model) => (
                <option key={model.id} value={model.id}>
                  {model.displayName}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
          <FieldWrapper label="Search detail" htmlFor="embedding-size">
            <SelectInput
              id="embedding-size"
              value={embeddingDimensions}
              onChange={(event) => setEmbeddingDimensions(Number(event.target.value))}
            >
              {EMBEDDING_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size} dimensions
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
        </div>
        {searchChanged ? (
          <AlertBanner
            variant="warning"
            message="Changing note search means teachers in every school must publish their notes again before answers can use them."
          />
        ) : null}
        <Button
          disabled={!changed}
          isLoading={update.isPending && !confirmingOff}
          onClick={() => void save({ chatModel, embeddingModel, embeddingDimensions }, 'Models saved')}
        >
          Save models
        </Button>
      </CardContent>
      <ConfirmModal
        open={confirmingOff}
        title="Turn off AI for every school?"
        description="Students and teachers in all schools lose AI help until you turn it on again. Keys, plans and usage are kept."
        confirmLabel="Turn off for all schools"
        isLoading={update.isPending}
        onConfirm={() => void save({ enabled: false }, 'AI is off for the platform')}
        onClose={() => setConfirmingOff(false)}
      />
    </Card>
  );
}
