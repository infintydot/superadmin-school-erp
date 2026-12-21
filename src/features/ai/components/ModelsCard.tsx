import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, SelectInput } from '@/shared/components/ui/FormControls';
import { Panel } from '@/shared/components/ui/Kit';
import { useAiModels, useUpdatePlatformAi } from '../hooks/useAi';
import type { ModelOption, PlatformAiSettings } from '../types/aiTypes';

/** Keeps the saved model in the list even when Claude no longer offers it. */
function withSaved(options: ModelOption[], saved: string): ModelOption[] {
  return options.some((option) => option.id === saved)
    ? options
    : [{ id: saved, displayName: `${saved} (saved)` }, ...options];
}

/** The model every school uses. */
export function ModelsCard({ platform }: { platform: PlatformAiSettings }) {
  const { toast } = useToast();
  const models = useAiModels();
  const update = useUpdatePlatformAi();
  const [chatModel, setChatModel] = useState(platform.chatModel);

  const save = async () => {
    try {
      await update.mutateAsync({ chatModel });
      toast({ title: 'Model saved', variant: 'success' });
    } catch (error) {
      toast({ title: 'Not saved', description: getSafeErrorMessage(error), variant: 'error' });
    }
  };

  return (
    <Panel title="Model" sub="Every school uses this one. Bigger models cost much more.">
      <FieldWrapper label="For answers and reading PDFs" htmlFor="chat-model">
        <SelectInput id="chat-model" value={chatModel} onChange={(event) => setChatModel(event.target.value)}>
          {withSaved(models.data?.chat ?? [], chatModel).map((model) => (
            <option key={model.id} value={model.id}>
              {model.displayName}
            </option>
          ))}
        </SelectInput>
      </FieldWrapper>
      <Button size="lg" variant="outline" disabled={chatModel === platform.chatModel} isLoading={update.isPending} onClick={() => void save()}>
        Save model
      </Button>
    </Panel>
  );
}
