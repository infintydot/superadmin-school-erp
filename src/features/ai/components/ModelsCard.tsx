import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, SelectInput } from '@/shared/components/ui/FormControls';
import { Panel } from '@/shared/components/ui/Kit';
import { useAiModels, useUpdatePlatformAi } from '../hooks/useAi';
import { EMBEDDING_SIZES } from '../schemas/aiSchemas';
import type { ModelOption, PlatformAiSettings, UpdatePlatformAiInput } from '../types/aiTypes';

/** Keeps the saved model in the list even when Gemini no longer offers it. */
function withSaved(options: ModelOption[], saved: string): ModelOption[] {
  return options.some((option) => option.id === saved)
    ? options
    : [{ id: saved, displayName: `${saved} (saved)` }, ...options];
}

/** The models every school uses. */
export function ModelsCard({ platform }: { platform: PlatformAiSettings }) {
  const { toast } = useToast();
  const models = useAiModels();
  const update = useUpdatePlatformAi();
  const [chatModel, setChatModel] = useState(platform.chatModel);
  const [embeddingModel, setEmbeddingModel] = useState(platform.embeddingModel);
  const [embeddingDimensions, setEmbeddingDimensions] = useState(platform.embeddingDimensions);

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
  };

  return (
    <Panel title="Models" sub="Every school uses these.">
        <FieldWrapper label="For answers" htmlFor="chat-model">
          <SelectInput id="chat-model" value={chatModel} onChange={(event) => setChatModel(event.target.value)}>
            {withSaved(models.data?.chat ?? [], chatModel).map((model) => (
              <option key={model.id} value={model.id}>
                {model.displayName}
              </option>
            ))}
          </SelectInput>
        </FieldWrapper>
        <div className="grid gap-3 sm:grid-cols-2">
          <FieldWrapper label="For searching notes" htmlFor="embedding-model">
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
            message="If you change this, teachers in every school must save their notes again before the AI can use them."
          />
        ) : null}
        <Button
          size="lg"
          variant="outline"
          disabled={!changed}
          isLoading={update.isPending}
          onClick={() => void save({ chatModel, embeddingModel, embeddingDimensions }, 'Models saved')}
        >
          Save models
        </Button>
    </Panel>
  );
}
