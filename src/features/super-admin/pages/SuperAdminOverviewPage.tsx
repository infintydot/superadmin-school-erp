import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { EmptyLine, Figure, Panel, Split } from '@/shared/components/ui/Kit';
import { formatCurrencyMinor, formatDateShort, formatDateTime } from '@/shared/lib/formatters';
import { plural } from '@/shared/lib/labels';
import { billingState, eventLabel } from '../billing';
import { useAllTenants, useAuditLogs, useSuperAdminOverview, useSystemReadiness } from '../hooks/useSuperAdmin';

export function SuperAdminOverviewPage() {
  const overview = useSuperAdminOverview();
  const schools = useAllTenants();
  const readiness = useSystemReadiness();
  const log = useAuditLogs({ page: 1, limit: 5 });

  const all = schools.data ?? [];
  const nameOf = new Map(all.map((s) => [s.id, s.name]));
  const late = all.filter((s) => billingState(s).label === 'Late');
  const currencies = new Set(late.map((s) => s.subscription?.currency));
  const lateTotal = late.reduce((sum, s) => sum + (s.subscription?.amountMinorUnits ?? 0), 0);
  const database = readiness.isError ? false : readiness.data?.database?.ok;
  const blocked = overview.data?.unauthorizedAttemptsLast24h ?? 0;

  const attention = all
    .map((school) => ({ school, state: billingState(school) }))
    .filter(({ state }) => state.rank >= 3)
    .sort((a, b) => b.state.rank - a.state.rank)
    .map(({ school, state }) => {
      const plan = school.subscription;
      const amount = plan ? formatCurrencyMinor(plan.amountMinorUnits, plan.currency) : '';
      const end = formatDateShort(plan?.currentPeriodEnd);
      const text: Record<string, [string, string]> = {
        Late: ['has not paid', `${amount} was due on ${end}`],
        Ended: ['reached the end of its plan', `${amount}, ended on ${end}`],
        Suspended: ['is suspended', plan ? `${amount}, paid until ${end}` : 'No one there can sign in'],
        'Renews soon': ['renews soon', `${amount} on ${end}`],
        'No plan': ['has no plan', 'Set its plan and payment'],
      };
      const [what, detail] = text[state.label] ?? ['needs a look', state.label];
      return { id: school.id, title: `${school.name} ${what}`, detail, to: `/super-admin/subscriptions?school=${school.id}`, action: 'Open billing' };
    });
  if (blocked > 0) attention.push({ id: 'blocked', title: `${plural(blocked, 'blocked attempt')} to open something`, detail: 'In the last 24 hours', to: '/super-admin/audit?failed=1', action: 'See the log' });

  return (
    <div className="space-y-5">
      <PageHeader
        title={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
        actions={
          <Link to="/super-admin/tenants?add=1" className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-brand-700 px-5 text-sm font-semibold text-white hover:bg-brand-800">
            <Plus className="size-4" /> Add a school
          </Link>
        }
      />
      {overview.error ? <AlertBanner variant="error" message={getSafeErrorMessage(overview.error)} /> : null}
      {schools.error ? <AlertBanner variant="error" message={getSafeErrorMessage(schools.error)} /> : null}
      <Panel>
        <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
          <Big label="Schools" value={overview.data?.totalSchools} detail={overview.data ? `${overview.data.activeSchools} active, ${overview.data.suspendedSchools} suspended` : ''} />
          <Big
            label="Income each month"
            value={overview.data ? formatCurrencyMinor(overview.data.monthlyRecurringRevenueMinor) : undefined}
            detail="From plans that are paid. Yearly plans count as 12 months."
          />
          <Big
            label="Late payments"
            value={schools.data ? (late.length > 0 && currencies.size === 1 ? formatCurrencyMinor(lateTotal, [...currencies][0]) : String(late.length)) : undefined}
            detail={plural(late.length, 'school')}
            warn={late.length > 0}
          />
          <Big
            label="Database"
            value={readiness.isLoading ? undefined : database ? 'Working' : 'Not working'}
            detail={database ? (readiness.data?.database?.latencyMs ? `Answers in ${readiness.data.database.latencyMs} ms` : 'Checked every 30 seconds') : 'Ask your developer to look now'}
            warn={!readiness.isLoading && !database}
          />
        </div>
      </Panel>
      <Split className="lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
        <Panel flush title="Needs your attention">
          {schools.isLoading ? <SkeletonBlock className="m-5 h-32" /> : null}
          {schools.data && attention.length === 0 ? <EmptyLine>Nothing now. All schools are paid.</EmptyLine> : null}
          {attention.map((item) => (
            <div key={item.id} className="flex min-h-[68px] flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-hairline px-5 py-2.5 sm:px-6">
              <div>
                <p className="font-semibold">{item.title}</p>
                <p className="text-[13px] text-slate-600">{item.detail}</p>
              </div>
              <Link to={item.to} aria-label={`${item.action}: ${item.title}`} className="inline-flex h-10 items-center rounded-[10px] border border-slate-300 px-4 font-semibold text-brand-700 hover:bg-slate-50">
                {item.action}
              </Link>
            </div>
          ))}
        </Panel>
        <Panel
          flush
          title="Latest changes"
          action={
            <Link to="/super-admin/audit" className="inline-flex min-h-10 items-center font-semibold text-brand-700 underline">
              See all
            </Link>
          }
        >
          {log.error ? (
            <div className="p-5">
              <AlertBanner variant="error" message={getSafeErrorMessage(log.error)} />
            </div>
          ) : null}
          {log.data?.items.length === 0 ? <EmptyLine>Nothing has changed yet.</EmptyLine> : null}
          {(log.data?.items ?? []).map((event) => (
            <div key={event.id} className="border-t border-hairline px-5 py-3 sm:px-6">
              <p className="font-semibold">{eventLabel(event.action)}</p>
              <p className="text-[13px] text-slate-600">
                {event.tenantId || event.tenantSlug ? `${nameOf.get(event.tenantId ?? '') ?? event.tenantSlug}, ` : ''}
                {formatDateTime(event.createdAt)}
              </p>
            </div>
          ))}
        </Panel>
      </Split>
    </div>
  );
}

function Big({ label, value, detail, warn }: { label: string; value?: string | number; detail: string; warn?: boolean }) {
  return (
    <div>
      <p className={warn ? 'text-amber-800' : 'text-slate-600'}>{label}</p>
      <Figure value={value ?? '…'} className={warn ? '[&>p:first-child]:text-amber-800' : undefined}>
        {detail}
      </Figure>
    </div>
  );
}
