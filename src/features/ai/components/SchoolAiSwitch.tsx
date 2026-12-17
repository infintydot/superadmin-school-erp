import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { ToggleSwitch } from '@/shared/components/ui/Primitives';
import { useUpdateSchoolAi } from '../hooks/useAi';
import { ConfirmModal } from './ConfirmModal';

/** Turns AI on or off for one school. Turning it off asks first, because students lose it at once. */
export function SchoolAiSwitch({ tenantId, name, enabled }: { tenantId: string; name: string; enabled: boolean }) {
  const { toast } = useToast();
  const update = useUpdateSchoolAi(tenantId);
  const [confirming, setConfirming] = useState(false);

  const save = async (next: boolean) => {
    try {
      await update.mutateAsync({ enabled: next });
      toast({ title: next ? `AI is on for ${name}` : `AI is off for ${name}`, variant: 'success' });
    } catch (error) {
      toast({ title: 'The switch was not changed', description: getSafeErrorMessage(error), variant: 'error' });
    }
    setConfirming(false);
  };

  return (
    <>
      <ToggleSwitch
        checked={enabled}
        disabled={update.isPending}
        ariaLabel={`AI for ${name}`}
        onCheckedChange={(next) => (next ? void save(true) : setConfirming(true))}
      />
      <ConfirmModal
        open={confirming}
        title={`Turn off AI for ${name}?`}
        description="Students cannot ask the doubt helper, and teachers cannot publish notes or read PDFs with AI, until you turn it on again. The API key, plan and usage are kept."
        confirmLabel="Turn off AI"
        isLoading={update.isPending}
        onConfirm={() => void save(false)}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
