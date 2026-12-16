import { Activity, Building2, CalendarClock, CreditCard, Database, ShieldAlert, TrendingUp } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import { formatCurrencyMinor, formatDateTime } from '@/shared/lib/formatters';
import {
  useAuditLogs,
  useSuperAdminOverview,
  useSystemReadiness,
  useTenantsList,
} from '../hooks/useSuperAdmin';

export function SuperAdminOverviewPage() {
  const overview = useSuperAdminOverview();
  const tenants = useTenantsList();
  const readiness = useSystemReadiness();
  const audit = useAuditLogs();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Platform Control"
        title="Platform Overview"
        subtitle="Health, revenue, and operational visibility across all onboarded school workspaces."
        badge={<Badge tone="teal">Super Admin</Badge>}
      />

      {overview.error ? (
        <AlertBanner variant="error" message={getSafeErrorMessage(overview.error)} />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {overview.isLoading ? (
          Array.from({ length: 6 }).map((_, i) => <SkeletonBlock key={i} className="h-28" />)
        ) : (
          <>
            <StatCard
              label="Total Schools Onboarded"
              value={overview.data?.totalSchools ?? '—'}
              subtext={overview.data ? `${overview.data.activeSchools} active workspaces` : undefined}
              icon={<Building2 className="h-5 w-5" />}
              tone="teal"
            />
            <StatCard
              label="Monthly Recurring Revenue"
              value={overview.data ? formatCurrencyMinor(overview.data.monthlyRecurringRevenueMinor) : '—'}
              subtext="Active SaaS subscriptions"
              icon={<TrendingUp className="h-5 w-5" />}
              tone="emerald"
            />
            <StatCard
              label="Overdue / Suspended"
              value={overview.data ? `${overview.data.overdueCount} / ${overview.data.suspendedSchools}` : '—'}
              subtext="Past-due plans / suspended schools"
              icon={<CreditCard className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard
              label="Renewals Due in 7 Days"
              value={overview.data?.expiringWithin7Days ?? '—'}
              subtext="Active plans ending soon"
              icon={<CalendarClock className="h-5 w-5" />}
              tone="amber"
            />
            <StatCard
              label="Blocked Access Attempts"
              value={overview.data?.unauthorizedAttemptsLast24h ?? '—'}
              subtext="Last 24 hours"
              icon={<ShieldAlert className="h-5 w-5" />}
              tone="indigo"
            />
            <StatCard
              label="Database Readiness"
              value={readiness.data?.database?.ok ? 'Healthy' : readiness.isLoading ? 'Checking…' : 'Attention'}
              subtext={
                readiness.data?.database?.latencyMs
                  ? `Latency ${readiness.data.database.latencyMs} ms`
                  : 'Primary data store'
              }
              icon={<Database className="h-4.5 w-4.5" />}
              tone={readiness.data?.database?.ok ? 'emerald' : 'rose'}
            />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Recent School Workspaces"
            description="Active and newly provisioned client institutions."
          />
          <CardContent className="divide-y divide-slate-100 p-0">
            {tenants.isLoading ? (
              <div className="space-y-3 p-5">
                <SkeletonBlock className="h-12" />
                <SkeletonBlock className="h-12" />
              </div>
            ) : tenants.error ? (
              <div className="p-5">
                <AlertBanner variant="error" message={getSafeErrorMessage(tenants.error)} />
              </div>
            ) : (tenants.data?.items ?? []).length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">No schools onboarded yet.</p>
            ) : (
              (tenants.data?.items ?? []).slice(0, 6).map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{t.name}</p>
                    <p className="truncate text-xs text-slate-500">
                      Slug: <span className="font-mono">{t.slug}</span>
                      {t.subscription ? ` • ${t.subscription.planTier.toUpperCase()}` : ''}
                    </p>
                  </div>
                  <Badge
                    tone={
                      t.status === 'active'
                        ? 'emerald'
                        : t.status === 'suspended'
                          ? 'rose'
                          : t.status === 'provisioning'
                            ? 'teal'
                            : 'slate'
                    }
                  >
                    {t.status}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Security & Audit Stream"
            description="Cross-tenant login & administrative events."
            action={<Activity className="h-4 w-4 text-teal-700" />}
          />
          <CardContent className="divide-y divide-slate-100 p-0">
            {audit.isLoading ? (
              <div className="space-y-3 p-5">
                <SkeletonBlock className="h-10" />
                <SkeletonBlock className="h-10" />
              </div>
            ) : audit.error ? (
              <div className="p-5">
                <AlertBanner variant="error" message={getSafeErrorMessage(audit.error)} />
              </div>
            ) : (audit.data?.items ?? []).length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">No audit events recorded.</p>
            ) : (
              (audit.data?.items ?? []).slice(0, 6).map((log) => (
                <div key={log.id} className="flex items-start gap-3 px-5 py-3">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-900">{log.action}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {log.actorEmail ?? 'System'} • {formatDateTime(log.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
