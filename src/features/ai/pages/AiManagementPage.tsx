import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Coins, IndianRupee, MessagesSquare } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { AllowanceMeter, RangePicker } from '@/shared/components/charts/UsageCharts';
import { formatCount } from '@/shared/components/charts/usageFormat';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import { Input } from '@/shared/components/ui/FormControls';
import { formatRupees, rangeOptions, STATUS } from '../aiDisplay';
import { ApiKeyCard } from '../components/ApiKeyCard';
import { ModelPricesCard } from '../components/ModelPricesCard';
import { ModelsCard } from '../components/ModelsCard';
import { SchoolAiSwitch } from '../components/SchoolAiSwitch';
import { UsageTrendCard } from '../components/UsageTrendCard';
import { useAiOverview, useTestPlatformAi, useUpdatePlatformAi } from '../hooks/useAi';
import { useRangeParam } from '../hooks/useRangeParam';
import type { AiOverview, SchoolAiRow, UsageRange } from '../types/aiTypes';

export function AiManagementPage() {
  const [range, setRange] = useRangeParam();
  const overview = useAiOverview(range);
  const data = overview.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Management"
        subtitle="Set each school's API key and plan, turn AI on or off, and see what it uses and costs."
        actions={<RangePicker value={range} options={rangeOptions('12 months')} onChange={setRange} />}
      />
      {overview.error ? <AlertBanner variant="error" message={getSafeErrorMessage(overview.error)} /> : null}
      {data ? (
        <AiOverviewContent data={data} range={range} />
      ) : overview.isLoading ? (
        <SkeletonBlock className="h-96" />
      ) : null}
    </div>
  );
}

function AiOverviewContent({ data, range }: { data: AiOverview; range: UsageRange }) {
  const { platform, totals } = data;
  const update = useUpdatePlatformAi();
  const test = useTestPlatformAi();

  return (
    <>
      {platform.enabled ? null : (
        <AlertBanner
          variant="warning"
          title="AI is off for every school"
          message="Turn on “AI for all schools” under Defaults for all schools, at the bottom of this page."
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Schools with live AI"
          value={`${totals.live} of ${totals.schools}`}
          subtext="Key, plan and switch all ready"
          icon={<Building2 className="h-4 w-4" />}
        />
        <StatCard
          label="AI cost"
          value={formatRupees(totals.costInr)}
          subtext="Paid to Google in this period"
          icon={<IndianRupee className="h-4 w-4" />}
        />
        <StatCard
          label="AI requests"
          value={formatCount(totals.requests)}
          subtext="In this period"
          icon={<MessagesSquare className="h-4 w-4" />}
        />
        <StatCard
          label="Credits used"
          value={formatCount(totals.credits)}
          subtext="In this period"
          icon={<Coins className="h-4 w-4" />}
        />
      </div>

      <SchoolsCard schools={data.schools} range={range} />
      <UsageTrendCard trend={data.trend} window={data.window} />

      <section className="space-y-4 pt-2">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Defaults for all schools</h2>
          <p className="mt-0.5 text-sm text-slate-500">These apply to every school.</p>
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {/* A new save gives the form new starting values, so it is mounted again. */}
          <ModelsCard key={platform.updatedAt ?? 'new'} platform={platform} />
          <ApiKeyCard
            id="default-api-key"
            title="Default API key"
            description="Used by schools that do not have their own key. Optional if every school has one."
            hint={platform.apiKeyHint}
            badge={
              platform.apiKeyConfigured
                ? { label: `Saved ••••${platform.apiKeyHint}`, tone: 'emerald' }
                : { label: 'No default key', tone: 'amber' }
            }
            canTest={platform.apiKeyConfigured}
            encryptionKeyConfigured={platform.encryptionKeyConfigured}
            removeWarning="AI stops for every school that does not have its own key."
            onSave={(apiKey) => update.mutateAsync({ apiKey })}
            onTest={() => test.mutateAsync()}
            onRemove={() => update.mutateAsync({ apiKey: null })}
          />
        </div>
        <ModelPricesCard rates={data.rates} missingRates={data.missingRates} platform={platform} />
      </section>
    </>
  );
}

function SchoolsCard({ schools, range }: { schools: SchoolAiRow[]; range: UsageRange }) {
  const [search, setSearch] = useState('');
  const term = search.trim().toLowerCase();
  const visible = schools
    .filter((school) => `${school.name} ${school.slug}`.toLowerCase().includes(term))
    .sort((a, b) => b.period.costInr - a.period.costInr || a.name.localeCompare(b.name));

  return (
    <Card>
      <CardHeader
        title="Schools"
        description="Highest cost first. Open a school to set its key and plan and see its charts."
        action={
          <Input
            type="search"
            aria-label="Search schools"
            placeholder="Search name or slug"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        }
      />
      <CardContent className="p-0">
        {visible.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">
            {term ? 'No schools match your search.' : 'No schools onboarded yet.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-hairline text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">School</th>
                  <th className="px-3 py-3 font-medium">AI</th>
                  <th className="px-3 py-3 font-medium">API key</th>
                  <th className="px-3 py-3 font-medium">Yearly allowance</th>
                  <th className="px-3 py-3 text-right font-medium">Requests</th>
                  <th className="px-3 py-3 text-right font-medium">Cost</th>
                  <th className="px-3 py-3 text-right font-medium">Margin to date</th>
                  <th className="px-5 py-3">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((school) => (
                  <SchoolRow
                    key={school.tenantId}
                    school={school}
                    href={`/super-admin/ai/schools/${school.tenantId}?range=${range}`}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const KEY_LABELS = { platform: 'Default key', none: 'No key' } as const;

function SchoolRow({ school, href }: { school: SchoolAiRow; href: string }) {
  const { plan, settings, marginToDateInr: margin } = school;
  const status = STATUS[school.aiStatus];
  return (
    <tr>
      <td className="px-5 py-3">
        <Link to={href} className="font-medium text-slate-900 hover:text-brand-700 hover:underline">
          {school.name}
        </Link>
        <p className="text-xs text-slate-500">{school.slug}</p>
      </td>
      <td className="px-3 py-3">
        <div className="flex items-center gap-2.5">
          <SchoolAiSwitch tenantId={school.tenantId} name={school.name} enabled={settings.enabled} />
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
      </td>
      <td className="px-3 py-3 whitespace-nowrap text-slate-700">
        {settings.keySource === 'school' ? `Own ••••${settings.apiKeyHint}` : KEY_LABELS[settings.keySource]}
      </td>
      <td className="px-3 py-3">
        {plan ? (
          <div className="w-44 space-y-1.5">
            <p className="text-xs text-slate-600">
              {formatCount(plan.creditsUsed)} of {formatCount(plan.creditAllowance)} ({plan.percentUsed}%)
            </p>
            <AllowanceMeter percentUsed={plan.percentUsed} label={`Yearly allowance used by ${school.name}`} />
          </div>
        ) : (
          <span className="text-slate-500">No plan</span>
        )}
      </td>
      <td className="px-3 py-3 text-right text-slate-700">{formatCount(school.period.requests)}</td>
      <td className="px-3 py-3 text-right font-medium text-slate-900">{formatRupees(school.period.costInr)}</td>
      <td className={`px-3 py-3 text-right ${margin !== null && margin < 0 ? 'text-rose-700' : 'text-slate-700'}`}>
        {formatRupees(margin)}
      </td>
      <td className="px-5 py-3 text-right">
        <Link
          to={href}
          aria-label={`Manage AI for ${school.name}`}
          className="inline-flex items-center gap-1 text-[13px] font-medium whitespace-nowrap text-brand-700 hover:underline"
        >
          Manage <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </td>
    </tr>
  );
}
