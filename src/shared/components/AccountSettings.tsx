import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { apiRequest } from '@/api/client';
import { API_ENDPOINTS } from '@/api/endpoints';
import { ApiError, getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, PasswordInput } from '@/shared/components/ui/FormControls';
import { formatDateTime } from '@/shared/lib/formatters';

const auth = API_ENDPOINTS.auth;

const nameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter at least 2 characters')
    .max(100, 'Use at most 100 characters'),
});

export function DisplayNameCard({
  name,
  onSaved,
}: {
  name: string;
  onSaved: () => Promise<unknown>;
}) {
  const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<z.infer<typeof nameSchema>>({
    resolver: zodResolver(nameSchema),
    values: { name },
  });
  const { errors, isDirty, isSubmitting } = form.formState;

  const save = async (values: z.infer<typeof nameSchema>) => {
    setError(null);
    try {
      await apiRequest(auth.updateUser, { method: 'POST', body: values });
      await onSaved();
      toast({ title: 'Display name updated', variant: 'success' });
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };

  return (
    <Card>
      <CardHeader title="Display Name" description="The name shown on your own account." />
      <CardContent>
        <form onSubmit={form.handleSubmit(save)} className="max-w-md space-y-4" noValidate>
          {error ? <AlertBanner variant="error" message={error} /> : null}
          <FieldWrapper
            label="Display name"
            htmlFor="display-name"
            error={errors.name?.message}
            hint="Official records and your sign-in email do not change. Ask an administrator to correct those."
          >
            <Input
              id="display-name"
              autoComplete="name"
              hasError={Boolean(errors.name)}
              {...form.register('name')}
            />
          </FieldWrapper>
          <Button type="submit" disabled={!isDirty} isLoading={isSubmitting}>
            Save Name
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: z
      .string()
      .min(8, 'Use at least 8 characters')
      .max(128, 'Use at most 128 characters'),
    confirmPassword: z.string(),
    revokeOtherSessions: z.boolean(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'The new passwords do not match',
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ['newPassword'],
    message: 'Choose a password different from your current one',
  });

type PasswordInputs = z.infer<typeof passwordSchema>;

export function ChangePasswordCard({ userId }: { userId: string }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const form = useForm<PasswordInputs>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
      revokeOtherSessions: true,
    },
  });
  const { errors, isSubmitting } = form.formState;

  const save = async ({ currentPassword, newPassword, revokeOtherSessions }: PasswordInputs) => {
    setError(null);
    try {
      await apiRequest(auth.changePassword, {
        method: 'POST',
        body: { currentPassword, newPassword, revokeOtherSessions },
      });
      form.reset();
      void queryClient.invalidateQueries({ queryKey: sessionsKey(userId) });
      toast({
        title: 'Password changed',
        description: revokeOtherSessions ? 'Your other devices are being signed out.' : undefined,
        variant: 'success',
      });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INVALID_PASSWORD') {
        form.setError('currentPassword', { message: 'Your current password is incorrect' });
      } else {
        setError(getSafeErrorMessage(err));
      }
    }
  };

  return (
    <Card>
      <CardHeader
        title="Change Password"
        description="Replace any temporary password you were given with one only you know."
      />
      <CardContent>
        <form onSubmit={form.handleSubmit(save)} className="max-w-md space-y-4" noValidate>
          {error ? <AlertBanner variant="error" message={error} /> : null}
          <FieldWrapper
            label="Current password"
            htmlFor="current-password"
            error={errors.currentPassword?.message}
          >
            <PasswordInput
              id="current-password"
              autoComplete="current-password"
              hasError={Boolean(errors.currentPassword)}
              {...form.register('currentPassword')}
            />
          </FieldWrapper>
          <FieldWrapper
            label="New password"
            htmlFor="new-password"
            error={errors.newPassword?.message}
            hint="At least 8 characters."
          >
            <PasswordInput
              id="new-password"
              autoComplete="new-password"
              hasError={Boolean(errors.newPassword)}
              {...form.register('newPassword')}
            />
          </FieldWrapper>
          <FieldWrapper
            label="Confirm new password"
            htmlFor="confirm-password"
            error={errors.confirmPassword?.message}
          >
            <PasswordInput
              id="confirm-password"
              autoComplete="new-password"
              hasError={Boolean(errors.confirmPassword)}
              {...form.register('confirmPassword')}
            />
          </FieldWrapper>
          <label className="flex items-center gap-2 text-[13px] text-slate-700">
            <input type="checkbox" {...form.register('revokeOtherSessions')} />
            Sign out my other devices
          </label>
          <Button type="submit" isLoading={isSubmitting}>
            Change Password
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

interface DeviceSession {
  id: string;
  token: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}

const sessionsKey = (userId: string) => ['account-sessions', userId] as const;

function describeDevice(userAgent: string | null | undefined): string {
  if (!userAgent) return 'Unknown device';
  const browser =
    /Edg(?:e|A|iOS)?\//.test(userAgent) ? 'Edge'
    : /OPR\//.test(userAgent) ? 'Opera'
    : /SamsungBrowser\//.test(userAgent) ? 'Samsung Internet'
    : /Firefox\/|FxiOS\//.test(userAgent) ? 'Firefox'
    : /Chrome\/|CriOS\//.test(userAgent) ? 'Chrome'
    : /Safari\//.test(userAgent) ? 'Safari'
    : 'Browser';
  const system =
    /iPhone|iPad/.test(userAgent) ? 'iOS'
    : /Android/.test(userAgent) ? 'Android'
    : /Windows/.test(userAgent) ? 'Windows'
    : /Mac OS X/.test(userAgent) ? 'macOS'
    : /Linux/.test(userAgent) ? 'Linux'
    : null;
  return system ? `${browser} on ${system}` : browser;
}

export function SignedInDevicesCard({ userId }: { userId: string }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const devices = useQuery({
    queryKey: sessionsKey(userId),
    queryFn: async () => {
      const [current, all] = await Promise.all([
        apiRequest<{ session: { id: string } } | null>(auth.getSession),
        apiRequest<DeviceSession[]>(auth.listSessions),
      ]);
      return all
        .map((s) => ({ ...s, isCurrent: s.id === current?.session.id }))
        .sort(
          (a, b) =>
            Number(b.isCurrent) - Number(a.isCurrent) || b.createdAt.localeCompare(a.createdAt),
        );
    },
    staleTime: 0,
    retry: false,
  });

  // No token means every device except this one.
  const revoke = useMutation({
    mutationFn: (token?: string) =>
      apiRequest(token ? auth.revokeSession : auth.revokeOtherSessions, {
        method: 'POST',
        body: token ? { token } : {},
      }),
    onSuccess: (_data, token) => {
      toast({ title: token ? 'Device signed out' : 'Other devices signed out', variant: 'success' });
      void queryClient.invalidateQueries({ queryKey: sessionsKey(userId) });
    },
    onError: (err) =>
      toast({ title: 'Sign out failed', description: getSafeErrorMessage(err), variant: 'error' }),
  });

  // The server only lists devices for a sign-in less than a day old.
  const needsRecentSignIn =
    devices.error instanceof ApiError && devices.error.code === 'SESSION_NOT_FRESH';
  const onlyThisDevice = devices.data !== undefined && devices.data.length <= 1;

  return (
    <Card>
      <CardHeader
        title="Signed-in Devices"
        description="A signed-out device can keep working for up to 5 minutes."
        action={
          <Button
            size="sm"
            variant="outline"
            disabled={revoke.isPending || onlyThisDevice}
            onClick={() => revoke.mutate(undefined)}
          >
            Sign Out Other Devices
          </Button>
        }
      />
      <CardContent>
        {devices.isLoading ? (
          <SkeletonBlock className="h-14" />
        ) : needsRecentSignIn ? (
          <AlertBanner
            variant="info"
            message="To see your devices, sign out and sign in again. You can still sign out all other devices now."
          />
        ) : devices.error ? (
          <AlertBanner variant="error" message={getSafeErrorMessage(devices.error)} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {(devices.data ?? []).map((device) => (
              <li
                key={device.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-slate-900">
                    {describeDevice(device.userAgent)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {device.ipAddress ? `${device.ipAddress} • ` : ''}Signed in{' '}
                    {formatDateTime(device.createdAt)}
                  </p>
                </div>
                {device.isCurrent ? (
                  <Badge tone="emerald">This device</Badge>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={revoke.isPending}
                    onClick={() => revoke.mutate(device.token)}
                  >
                    Sign Out
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
