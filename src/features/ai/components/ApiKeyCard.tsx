import { useState, type FormEvent } from 'react';
import { KeyRound, Plug } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { FieldWrapper, PasswordInput } from '@/shared/components/ui/FormControls';
import { formatDateTime } from '@/shared/lib/formatters';
import type { KeyCheck } from '../types/aiTypes';
import { ConfirmModal } from './ConfirmModal';

const MIN_KEY_LENGTH = 20;

/** Save, test or remove a Gemini key. Used for one school's key and for the default key. */
export function ApiKeyCard({
  id,
  title,
  description,
  hint,
  badge,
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
  badge: { label: string; tone: 'emerald' | 'teal' | 'amber' };
  canTest: boolean;
  lastCheck?: KeyCheck | null;
  encryptionKeyConfigured: boolean;
  removeWarning: string;
  onSave: (apiKey: string) => Promise<unknown>;
  onTest: () => Promise<unknown>;
  onRemove: () => Promise<unknown>;
}) {
  const { toast } = useToast();
  const [apiKey, setApiKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'save' | 'test' | 'remove' | null>(null);
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  const run = async (action: 'save' | 'test' | 'remove', work: () => Promise<unknown>, done: string) => {
    setError(null);
    setBusy(action);
    try {
      await work();
      if (action === 'save') setApiKey('');
      toast({ title: done, variant: 'success' });
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
    setBusy(null);
    setConfirmingRemove(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void run('save', () => onSave(apiKey.trim()), 'API key saved');
  };

  return (
    <Card>
      <CardHeader title={title} description={description} action={<Badge tone={badge.tone}>{badge.label}</Badge>} />
      <CardContent className="space-y-4">
        {error ? <AlertBanner variant="error" message={error} /> : null}
        {!encryptionKeyConfigured ? (
          <AlertBanner
            variant="error"
            message="The server has no AI_SETTINGS_ENCRYPTION_KEY, so keys cannot be saved yet. Add it to the server settings first."
          />
        ) : null}
        <form onSubmit={submit} className="space-y-3">
          <FieldWrapper
            label={hint ? 'Replace the key' : 'Gemini API key'}
            htmlFor={id}
            hint="The key is checked with Gemini, then stored encrypted. It is never shown again."
          >
            <PasswordInput
              id={id}
              autoComplete="off"
              value={apiKey}
              placeholder={hint ? `Saved key ends in ${hint}` : 'Paste the key from Google AI Studio'}
              onChange={(event) => setApiKey(event.target.value)}
            />
          </FieldWrapper>
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              isLoading={busy === 'save'}
              disabled={busy !== null || !encryptionKeyConfigured || apiKey.trim().length < MIN_KEY_LENGTH}
            >
              <KeyRound className="h-4 w-4" /> Save key
            </Button>
            <Button
              type="button"
              variant="outline"
              isLoading={busy === 'test'}
              disabled={busy !== null || !canTest}
              onClick={() => void run('test', onTest, 'Connection works: answers and note search are ready')}
            >
              <Plug className="h-4 w-4" /> Test connection
            </Button>
            {hint ? (
              <Button type="button" variant="ghost" disabled={busy !== null} onClick={() => setConfirmingRemove(true)}>
                Remove key
              </Button>
            ) : null}
          </div>
        </form>
        {lastCheck ? (
          <p className="text-xs text-slate-600">
            <Badge tone={lastCheck.ok ? 'emerald' : 'rose'} className="mr-2">
              {lastCheck.ok ? 'Working' : 'Failed'}
            </Badge>
            {lastCheck.message} Checked {formatDateTime(lastCheck.at)}.
          </p>
        ) : null}
      </CardContent>
      <ConfirmModal
        open={confirmingRemove}
        title="Remove this API key?"
        description={removeWarning}
        confirmLabel="Remove key"
        isLoading={busy === 'remove'}
        onConfirm={() => void run('remove', onRemove, 'API key removed')}
        onClose={() => setConfirmingRemove(false)}
      />
    </Card>
  );
}
