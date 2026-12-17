import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Coins, IndianRupee, MessagesSquare, TrendingUp } from 'lucide-react';
import { getSafeErrorMessage } from '@/api/errors';
import { RangePicker, RankedBars } from '@/shared/components/charts/UsageCharts';
import { formatCalendarDate, formatCount } from '@/shared/components/charts/usageFormat';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Badge } from '@/shared/components/ui/Badge';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { PageHeader, SkeletonBlock, StatCard } from '@/shared/components/ui/DataDisplay';
import { FEATURE_LABELS, formatRupees, rangeOptions, STATUS } from '../aiDisplay';
import { ApiKeyCard } from '../components/ApiKeyCard';
import { PlanCard } from '../components/PlanCard';
import { SchoolAiSwitch } from '../components/SchoolAiSwitch';
import { SetupChecklist } from '../components/SetupChecklist';
import { UsageTrendCard } from '../components/UsageTrendCard';
import { useSchoolAi, useTestSchoolAi, useUpdateSchoolAi } from '../hooks/useAi';
import { useRangeParam } from '../hooks/useRangeParam';
import type { SchoolAiAnalytics } from '../types/aiTypes';

export function AiSchoolPage() {
  const { tenantId = '' } = useParams();
  const [range, setRange] = useRangeParam();
  const query = useSchoolAi(tenantId, range);
  const data = query.data;

  return (
    <div className="space-y-6">
      <Link
        to={`/super-admin/ai?range=${range}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> All schools
      </Link>
      {query.error ? <AlertBanner variant="error" message={getSafeErrorMessage(query.error)} /> : null}
      {data ? (
        <>
          <PageHeader
            title={data.school.name}
            subtitle={`AI key, switch, plan and usage. Showing ${formatCalendarDate(data.window.from)} to ${formatCalendarDate(data.window.to)}.`}
            badge={<Badge tone={STATUS[data.school.aiStatus].tone}>{STATUS[data.school.aiStatus].label}</Badge>}
            actions={
              <>
                <span className="mr-2 flex items-center gap-2 text-sm text-slate-700">
                  AI
                  <SchoolAiSwitch tenantId={tenantId} name={data.school.name} enabled={data.school.settings.enabled} />
                </span>
                <RangePicker value={range} options={rangeOptions('This contract')} onChange={setRange} />
              </>
            }
          />
          <SchoolAiDetails data={data} />
        </>
      ) : query.isLoading ? (
        <SkeletonBlock className="h-96" />
      ) : null}
    </div>
  );
}

function SchoolAiDetails({ data }: { data: SchoolAiAnalytics }) {
  const { school, platform } = data;
  const { settings } = school;
  const update = useUpdateSchoolAi(school.tenantId);
  const test = useTestSchoolAi(school.tenantId);

  return (
    <>
      {school.aiStatus === 'live' ? null : <SetupChecklist data={data} />}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="AI cost"
          value={formatRupees(school.period.costInr)}
          subtext="Paid to Google in this period"
          icon={<IndianRupee className="h-4 w-4" />}
        />
        <StatCard
          label="Credits used"
          value={formatCount(school.period.credits)}
          subtext="In this period"
          icon={<Coins className="h-4 w-4" />}
        />
        <StatCard
          label="AI requests"
          value={formatCount(school.period.requests)}
          subtext="In this period"
          icon={<MessagesSquare className="h-4 w-4" />}
        />
        <StatCard
          label="Margin to date"
          value={formatRupees(school.marginToDateInr)}
          subtext={school.plan ? 'Net price minus cost, this contract' : 'Set a plan to see this'}
          icon={<TrendingUp className="h-4 w-4" />}
          tone={school.marginToDateInr !== null && school.marginToDateInr < 0 ? 'rose' : 'teal'}
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ApiKeyCard
          id="school-api-key"
          title="API key for this school"
          description="With its own key, this school's use shows separately in your Google account."
          hint={settings.apiKeyHint}
          badge={
            settings.keySource === 'school'
              ? { label: `Own key ••••${settings.apiKeyHint}`, tone: 'emerald' }
              : settings.keySource === 'platform'
                ? { label: 'Uses the default key', tone: 'teal' }
                : { label: 'No key', tone: 'amber' }
          }
          canTest={settings.keySource !== 'none'}
          lastCheck={settings.lastCheck}
          encryptionKeyConfigured={platform.encryptionKeyConfigured}
          removeWarning={
            platform.apiKeyConfigured
              ? `${school.name} will use your default key instead, and its cost moves to that key.`
              : `There is no default key, so AI stops for ${school.name} until you add one.`
          }
          onSave={(apiKey) => update.mutateAsync({ apiKey })}
          onTest={() => test.mutateAsync(undefined)}
          onRemove={() => update.mutateAsync({ apiKey: null })}
        />
        <PlanCard school={school} forecast={data.forecast} />
      </div>

      <UsageTrendCard trend={data.trend} window={data.window} />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Cost by feature" description="What the AI was used for." />
          <CardContent>
            <RankedBars
              items={data.byFeature.map((row) => ({
                key: row.feature,
                label: FEATURE_LABELS[row.feature] ?? row.feature,
                value: row.costInr,
                hint: `${formatCount(row.requests)} requests, ${formatCount(row.credits)} credits`,
              }))}
              format={formatRupees}
              emptyText="No AI use in this period."
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader title="Cost by model" description="Tokens are the units Google bills in." />
          <CardContent>
            <RankedBars
              items={data.byModel.map((row) => ({
                key: row.model,
                label: row.model,
                value: row.costInr,
                hint: `${formatCount(row.inputTokens)} tokens in, ${formatCount(row.outputTokens)} out`,
              }))}
              format={formatRupees}
              emptyText="No AI use in this period."
            />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
