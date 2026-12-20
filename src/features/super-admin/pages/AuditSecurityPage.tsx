import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Send } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { useToast } from '@/app/providers/ToastContext';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { FieldWrapper, Input, SelectInput, Textarea } from '@/shared/components/ui/FormControls';
import { Chip, Choice, DataTable, EmptyLine, NameCell, Note, Panel, Row, Split } from '@/shared/components/ui/Kit';
import { Modal } from '@/shared/components/ui/Modal';
import { Pager } from '@/shared/components/ui/Pager';
import { formatDateShort, formatDateTime } from '@/shared/lib/formatters';
import { plainLabel, plural } from '@/shared/lib/labels';
import { EVENT_FILTERS, eventLabel } from '../billing';
import { useAllTenants, useAuditLogs, useCreateMaintenanceNotice, useMaintenanceNotices, useSuperAdminOverview } from '../hooks/useSuperAdmin';
import { maintenanceNoticeSchema, type MaintenanceNoticeInput } from '../schemas/superAdminSchemas';
import type { AuditLogEntry } from '../types/superAdminTypes';

const KINDS = [
  { value: 'info', label: 'Info' },
  { value: 'maintenance', label: 'Planned work' },
  { value: 'critical', label: 'Critical' },
] as const;

function doneBy(event: AuditLogEntry): string {
  const who = event.actorEmail === 'SUPER_ADMIN' ? 'By owner' : event.actorEmail ? `By ${plainLabel(event.actorEmail.toLowerCase())}` : 'By the system';
  return event.ipAddress ? `${who}, from ${event.ipAddress}` : who;
}

export function AuditSecurityPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Security & notices" />
      <Split className="lg:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]">
        <EventLog />
        <div className="min-w-0 space-y-6">
          <SendNotice />
          <SentNotices />
        </div>
      </Split>
    </div>
  );
}

function EventLog() {
  const [params] = useSearchParams();
  const [page, setPage] = useState(1);
  const [kind, setKind] = useState('');
  const [failed, setFailed] = useState(params.get('failed') === '1');
  const log = useAuditLogs({ page, limit: 25, action: kind || undefined, minStatusCode: failed ? 400 : undefined });
  const schools = useAllTenants();
  const nameOf = new Map((schools.data ?? []).map((s) => [s.id, s.name]));
  const events = log.data?.items ?? [];
  return (
    <Panel flush title="What happened">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 pb-4 sm:px-6">
        <div className="min-w-52 flex-1">
          <SelectInput
            aria-label="Kind of event"
            className="h-11"
            value={kind}
            onChange={(e) => {
              setKind(e.target.value);
              setPage(1);
            }}
          >
            {EVENT_FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </SelectInput>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="size-5 accent-brand-700"
            checked={failed}
            onChange={(e) => {
              setFailed(e.target.checked);
              setPage(1);
            }}
          />
          Only failed
        </label>
      </div>
      {log.error ? (
        <div className="p-5">
          <AlertBanner variant="error" message={getSafeErrorMessage(log.error)} />
        </div>
      ) : null}
      {log.isLoading ? <SkeletonBlock className="m-5 h-64" /> : null}
      {log.data && events.length === 0 ? <EmptyLine>Nothing to show.</EmptyLine> : null}
      {events.length > 0 ? (
        <DataTable
          min={560}
          columns={[
            { label: 'What happened', width: 42 },
            { label: 'School', width: 24 },
            { label: 'When', width: 20 },
            { label: 'Result', width: 14, align: 'right' },
          ]}
        >
          {events.map((event) => {
            const code = event.statusCode ?? 200;
            return (
              <Row key={event.id}>
                <NameCell name={eventLabel(event.action)} detail={doneBy(event)} />
                <td>{nameOf.get(event.tenantId ?? '') ?? event.tenantSlug ?? '–'}</td>
                <td>{formatDateTime(event.createdAt)}</td>
                <td className="text-right">{code === 401 || code === 403 ? <Chip tone="red">Blocked</Chip> : code >= 400 ? <Chip tone="red">Failed</Chip> : 'Done'}</td>
              </Row>
            );
          })}
        </DataTable>
      ) : null}
      {log.data ? <Pager pagination={log.data.pagination} noun="events" onPage={setPage} /> : null}
    </Panel>
  );
}

function SendNotice() {
  const { toast } = useToast();
  const overview = useSuperAdminOverview();
  const send = useCreateMaintenanceNotice();
  const [checking, setChecking] = useState<MaintenanceNoticeInput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<MaintenanceNoticeInput>({ resolver: zodResolver(maintenanceNoticeSchema), defaultValues: { title: '', message: '', severity: 'info' } });
  const { errors } = form.formState;
  const severity = useWatch({ control: form.control, name: 'severity' });
  const active = overview.data?.activeSchools;
  const target = active === undefined ? 'every open school' : active === 1 ? '1 school' : plural(active, 'school');

  const publish = async () => {
    if (!checking) return;
    setError(null);
    try {
      await send.mutateAsync(checking);
      form.reset();
      setChecking(null);
      toast({ title: `Sent to ${target}`, variant: 'success' });
    } catch (err) {
      setError(getSafeErrorMessage(err));
    }
  };
  return (
    <Panel title="Send a notice to every school">
      <form onSubmit={form.handleSubmit((values) => setChecking(values))} className="space-y-3.5" noValidate>
        <Choice label="Kind of notice" grow options={KINDS} value={severity} onChange={(value) => form.setValue('severity', value)} />
        <FieldWrapper label="Title" htmlFor="nt-title" required error={errors.title?.message}>
          <Input id="nt-title" className="h-11" placeholder="Short break on Sunday night" hasError={Boolean(errors.title)} {...form.register('title')} />
        </FieldWrapper>
        <FieldWrapper label="Message" htmlFor="nt-message" required error={errors.message?.message}>
          <Textarea id="nt-message" rows={4} hasError={Boolean(errors.message)} {...form.register('message')} />
        </FieldWrapper>
        <Note tone="amber">Staff, students and parents of {target} see this. You cannot take it back from here.</Note>
        <Button type="submit" size="lg" className="h-12 w-full">
          <Send className="size-4" /> Send to {target}
        </Button>
      </form>
      <Modal open={checking !== null} onOpenChange={(open) => !open && !send.isPending && setChecking(null)} title={`Send this to ${target}?`}>
        <div className="space-y-4 text-sm">
          <div className="rounded-xl bg-slate-100 p-4">
            <p className="font-semibold">{checking?.title}</p>
            <p className="mt-1 break-words whitespace-pre-wrap text-slate-700">{checking?.message}</p>
          </div>
          {error ? <AlertBanner variant="error" message={error} /> : null}
          <div className="grid grid-cols-2 gap-2">
            <Button size="lg" variant="outline" disabled={send.isPending} onClick={() => setChecking(null)}>
              Change it
            </Button>
            <Button size="lg" isLoading={send.isPending} onClick={() => void publish()}>
              Send now
            </Button>
          </div>
        </div>
      </Modal>
    </Panel>
  );
}

function SentNotices() {
  const notices = useMaintenanceNotices();
  return (
    <Panel flush title="Sent">
      {notices.error ? (
        <div className="p-5">
          <AlertBanner variant="error" message={getSafeErrorMessage(notices.error)} />
        </div>
      ) : null}
      {notices.isLoading ? <SkeletonBlock className="m-5 h-16" /> : null}
      {notices.data?.length === 0 ? <EmptyLine>No notices sent yet.</EmptyLine> : null}
      {(notices.data ?? []).map((n) => (
        <details key={n.id} className="border-t border-hairline px-5 py-3 sm:px-6">
          <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <span className="block font-semibold">{n.title}</span>
            <span className="text-[13px] text-slate-600">
              {KINDS.find((k) => k.value === n.severity)?.label ?? 'Info'}, sent {formatDateShort(n.createdAt)}
            </span>
          </summary>
          <p className="mt-2 break-words whitespace-pre-wrap text-slate-700">{n.message}</p>
        </details>
      ))}
    </Panel>
  );
}
