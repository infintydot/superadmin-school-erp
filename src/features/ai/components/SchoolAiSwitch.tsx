import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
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
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-semibold">
        {enabled ? 'AI is on for this school' : 'AI is off for this school'}
        <input type="checkbox" className="size-6 accent-brand-700" checked={enabled} disabled={update.isPending} onChange={(e) => (e.target.checked ? void save(true) : setConfirming(true))} />
      </label>
      <ConfirmModal
        open={confirming}
        title={`Turn off AI for ${name}?`}
        description="Students cannot ask the AI helper and teachers cannot add notes for it, until you turn it on again. The key, plan and usage are kept."
        confirmLabel="Turn off AI"
        isLoading={update.isPending}
        onConfirm={() => void save(false)}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
