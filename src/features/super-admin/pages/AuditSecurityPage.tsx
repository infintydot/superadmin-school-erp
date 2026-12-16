import { useDeferredValue, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Megaphone, ShieldCheck } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { Modal } from '@/shared/components/ui/Modal';
import { Pager } from '@/shared/components/ui/Pager';
import { formatDateTime } from '@/shared/lib/formatters';
import {
  useAuditLogs,
  useCreateMaintenanceNotice,
  useMaintenanceNotices,
  useSystemReadiness,
} from '../hooks/useSuperAdmin';
import {
  maintenanceNoticeSchema,
  type MaintenanceNoticeInput,
} from '../schemas/superAdminSchemas';

export function AuditSecurityPage() {
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const [failuresOnly, setFailuresOnly] = useState(false);
  const auditQuery = useAuditLogs({
    page,
    limit: 25,
    action: useDeferredValue(action.trim()),
    minStatusCode: failuresOnly ? 400 : undefined,
  });
  const readinessQuery = useSystemReadiness();
  const noticesQuery = useMaintenanceNotices();
  const createNotice = useCreateMaintenanceNotice();
  const [noticeError, setNoticeError] = useState<string | null>(null);
  const [pendingNotice, setPendingNotice] = useState<MaintenanceNoticeInput | null>(null);

  const form = useForm<MaintenanceNoticeInput>({
    resolver: zodResolver(maintenanceNoticeSchema),
    defaultValues: { title: '', message: '', severity: 'info' },
  });

  const publishNotice = async () => {
    if (!pendingNotice) return;
    setNoticeError(null);
    try {
      await createNotice.mutateAsync(pendingNotice);
      form.reset();
      toast({
        title: 'Maintenance Notice Published',
        description: 'Added to the announcements of every active school.',
        variant: 'success',
      });
    } catch (err) {
      setNoticeError(getSafeErrorMessage(err));
    }
    setPendingNotice(null);
  };

  const databaseOk = !readinessQuery.isError && Boolean(readinessQuery.data?.database?.ok);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Governance"
        title="Security & Audit Logs"
        subtitle="Cross-tenant administrative activity, security events, and global platform notices."
        badge={
          <Badge tone={databaseOk ? 'emerald' : readinessQuery.isPending ? 'amber' : 'rose'}>
            System {databaseOk ? 'Operational' : readinessQuery.isPending ? 'Checking' : 'Unavailable'}
          </Badge>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Audit Trail"
            description="Chronological log of authentication and administrative changes."
            action={<ShieldCheck className="h-4 w-4 text-brand-700" />}
          />
          <CardContent className="p-0">
            <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-3">
              <Input
                type="search"
                aria-label="Filter by action"
                placeholder="Filter by action, e.g. STATUS"
                className="max-w-64"
                maxLength={100}
                value={action}
                onChange={(e) => {
                  setAction(e.target.value);
                  setPage(1);
                }}
              />
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={failuresOnly}
                  onChange={(e) => {
                    setFailuresOnly(e.target.checked);
                    setPage(1);
                  }}
                />
                Failed requests only
              </label>
            </div>
            {auditQuery.isLoading ? (
              <div className="space-y-3 p-5">
                <SkeletonBlock className="h-12" />
                <SkeletonBlock className="h-12" />
              </div>
            ) : auditQuery.error ? (
              <div className="p-5">
                <AlertBanner variant="error" message={getSafeErrorMessage(auditQuery.error)} />
              </div>
            ) : (auditQuery.data?.items ?? []).length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">No audit entries found.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {(auditQuery.data?.items ?? []).map((log) => (
                  <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">{log.action}</p>
                      <p className="text-xs text-slate-500">
                        {log.actorEmail ?? 'System'} • {log.tenantSlug ?? 'platform'} •{' '}
                        {formatDateTime(log.createdAt)}
                      </p>
                    </div>
                    <Badge
                      tone={
                        log.severity === 'critical'
                          ? 'rose'
                          : log.severity === 'warning'
                            ? 'amber'
                            : 'slate'
                      }
                    >
                      {log.severity ?? 'info'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
            {auditQuery.data ? (
              <Pager pagination={auditQuery.data.pagination} noun="events" onPage={setPage} />
            ) : null}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Platform Maintenance Notices"
            description="Publish scheduled maintenance or operational advisories to schools."
            action={<Megaphone className="h-4 w-4 text-brand-700" />}
          />
          <CardContent className="space-y-4">
            <form onSubmit={form.handleSubmit((values) => setPendingNotice(values))} className="space-y-3" noValidate>
              {noticeError ? <AlertBanner variant="error" message={noticeError} /> : null}
              <FieldWrapper
                label="Notice Title"
                required
                error={form.formState.errors.title?.message}
              >
                <Input
                  placeholder="Scheduled Upgrade Window"
                  hasError={Boolean(form.formState.errors.title)}
                  {...form.register('title')}
                />
              </FieldWrapper>
              <FieldWrapper label="Severity" required>
                <SelectInput {...form.register('severity')}>
                  <option value="info">Info</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="critical">Critical</option>
                </SelectInput>
              </FieldWrapper>
              <FieldWrapper
                label="Message"
                required
                error={form.formState.errors.message?.message}
              >
                <Textarea
                  placeholder="Details sent across all school workspaces..."
                  hasError={Boolean(form.formState.errors.message)}
                  {...form.register('message')}
                />
              </FieldWrapper>
              <Button type="submit" className="w-full">
                Publish Global Notice
              </Button>
            </form>

            <div className="space-y-2 border-t border-slate-100 pt-4">
              {noticesQuery.isLoading ? (
                <SkeletonBlock className="h-14" />
              ) : noticesQuery.error ? (
                <AlertBanner variant="error" message={getSafeErrorMessage(noticesQuery.error)} />
              ) : (noticesQuery.data ?? []).length === 0 ? (
                <p className="text-center text-xs text-slate-500">No notices published yet.</p>
              ) : null}
              {(noticesQuery.data ?? []).map((n) => (
                <div key={n.id} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                    <Badge tone={n.severity === 'critical' ? 'rose' : 'teal'}>{n.severity}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{formatDateTime(n.createdAt)}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Modal
        open={Boolean(pendingNotice)}
        onOpenChange={(open) => !open && !createNotice.isPending && setPendingNotice(null)}
        title="Publish to every active school?"
        description="All staff, students and parents will see this in their announcements. It cannot be recalled from here."
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <p className="font-semibold text-slate-900">{pendingNotice?.title}</p>
            <p className="mt-1 whitespace-pre-wrap text-slate-600">{pendingNotice?.message}</p>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={createNotice.isPending}
              onClick={() => setPendingNotice(null)}
            >
              Cancel
            </Button>
            <Button isLoading={createNotice.isPending} onClick={() => void publishNotice()}>
              Publish Notice
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
