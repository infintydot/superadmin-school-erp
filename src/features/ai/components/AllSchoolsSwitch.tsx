import { useState } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { useUpdatePlatformAi } from '../hooks/useAi';
import type { PlatformAiSettings } from '../types/aiTypes';
import { ConfirmModal } from './ConfirmModal';

/** Stops or starts AI everywhere. Turning it off asks first. */
export function AllSchoolsSwitch({ platform }: { platform: PlatformAiSettings }) {
  const { toast } = useToast();
  const update = useUpdatePlatformAi();
  const [confirming, setConfirming] = useState(false);
  const save = async (enabled: boolean) => {
    try {
      await update.mutateAsync({ enabled });
      toast({ title: enabled ? 'AI is on' : 'AI is off for every school', variant: 'success' });
    } catch (error) {
      toast({ title: 'Not changed', description: getSafeErrorMessage(error), variant: 'error' });
    }
    setConfirming(false);
  };
  return (
    <>
      <label className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl ${platform.enabled ? '' : 'bg-amber-100 px-4 py-3 text-amber-800'}`}>
        <span>
          <strong className="block font-semibold">AI for all schools</strong>
          {platform.enabled ? <span className="text-slate-600">Turn off to stop it everywhere</span> : 'It is off now, for every school'}
        </span>
        <input type="checkbox" className="size-6 shrink-0 accent-brand-700" checked={platform.enabled} disabled={update.isPending} onChange={(e) => (e.target.checked ? void save(true) : setConfirming(true))} />
      </label>
      <ConfirmModal
        open={confirming}
        title="Turn off AI for every school?"
        description="Students and teachers in all schools lose AI help until you turn it on again. Keys, plans and usage are kept."
        confirmLabel="Turn off"
        isLoading={update.isPending}
        onConfirm={() => void save(false)}
        onClose={() => setConfirming(false)}
      />
    </>
  );
}
