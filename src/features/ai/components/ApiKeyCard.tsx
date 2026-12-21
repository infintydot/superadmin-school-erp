import { useState, type FormEvent } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { FieldWrapper, PasswordInput } from '@/shared/components/ui/FormControls';
import { Fact, Panel, RemoveButton } from '@/shared/components/ui/Kit';
import { formatDateTime } from '@/shared/lib/formatters';
import type { KeyCheck } from '../types/aiTypes';
import { ConfirmModal } from './ConfirmModal';

const MIN_KEY_LENGTH = 20;

/** Save, test or remove a Claude key. Used for one school's key and for the default key. */
export function ApiKeyCard({
  id,
  title,
  description,
  hint,
  canTest,
  lastCheck,
  encryptionKeyConfigured,
  removeWarning,
  onSave,
  onTest,
  onRemove,
}: {
  id: string;
  title: string;
  description: string;
  /** The last four characters of the saved key, or null when no key is saved here. */
  hint: string | null;
  canTest: boolean;
  lastCheck?: KeyCheck | null;
  encryptionKeyConfigured: boolean;
  removeWarning: string;
  onSave: (apiKey: string) => Promise<unknown>;
  onTest: () => Promise<unknown>;
  onRemove: () => Promise<unknown>;
}) {
  const { toast } = useToast();
  const [typing, setTyping] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'save' | 'test' | 'remove' | null>(null);
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  const run = async (action: 'save' | 'test' | 'remove', work: () => Promise<unknown>, done: string) => {
    setError(null);
    setBusy(action);
    try {
      await work();
      if (action === 'save') {
        setApiKey('');
        setTyping(false);
      }
      toast({ title: done, variant: 'success' });
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
    setBusy(null);
    setConfirmingRemove(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run('save', () => onSave(apiKey.trim()), 'Key saved');
  };

  return (
    <Panel title={title}>
      <Fact label="Saved key">{hint ? `Ends in ${hint}` : 'None'}</Fact>
      <p className="text-slate-600">{description}</p>
      {!encryptionKeyConfigured ? (
        <AlertBanner variant="error" message="Keys cannot be saved yet. Ask your developer to add AI_SETTINGS_ENCRYPTION_KEY to the server settings." />
      ) : null}
      {error ? <AlertBanner variant="error" message={error} /> : null}
      {lastCheck ? (
        <p className={lastCheck.ok ? 'text-slate-600' : 'text-rose-700'}>
          {lastCheck.ok ? 'Working. ' : 'Not working. '}
          {lastCheck.message} Checked {formatDateTime(lastCheck.at)}.
        </p>
      ) : null}
      {typing ? (
        <form onSubmit={submit} className="space-y-3">
          <FieldWrapper label="Claude key" htmlFor={id} hint="From the Claude Console, platform.claude.com. It starts with sk-ant-. It is tested first, then stored safely. It is never shown again.">
            <PasswordInput id={id} autoFocus autoComplete="off" className="h-11" value={apiKey} onChange={(event) => setApiKey(event.target.value)} />
          </FieldWrapper>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="lg" isLoading={busy === 'save'} disabled={busy !== null || !encryptionKeyConfigured || apiKey.trim().length < MIN_KEY_LENGTH}>
              Save key
            </Button>
            <Button size="lg" variant="outline" type="button" disabled={busy !== null} onClick={() => setTyping(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {canTest ? (
            <Button size="lg" variant="outline" isLoading={busy === 'test'} disabled={busy !== null} onClick={() => void run('test', onTest, 'The key works')}>
              Test the key
            </Button>
          ) : null}
          <Button size="lg" variant="outline" disabled={busy !== null || !encryptionKeyConfigured} onClick={() => setTyping(true)}>
            {hint ? 'Replace' : 'Add a key'}
          </Button>
          {hint ? (
            <RemoveButton disabled={busy !== null} onClick={() => setConfirmingRemove(true)}>
              Remove
            </RemoveButton>
          ) : null}
        </div>
      )}
      <ConfirmModal
        open={confirmingRemove}
        title="Remove this key?"
        description={removeWarning}
        confirmLabel="Remove key"
        isLoading={busy === 'remove'}
        onConfirm={() => void run('remove', onRemove, 'Key removed')}
        onClose={() => setConfirmingRemove(false)}
      />
    </Panel>
  );
}
