import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { formatCalendarDate, formatCount } from '@/shared/components/charts/usageFormat';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Chip, DataTable, EmptyLine, Fact, ListFoot, Meter, NameCell, Panel, Row, Split } from '@/shared/components/ui/Kit';
import { FEATURE_LABELS, formatRupees, STATUS } from '../aiDisplay';
import { ApiKeyCard } from '../components/ApiKeyCard';
import { PlanCard } from '../components/PlanCard';
import { RangeSelect } from '../components/RangeSelect';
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
    <div className="space-y-5">
      <PageHeader
        title={data?.school.name ?? 'AI for this school'}
        badge={data && data.school.aiStatus !== 'live' ? <Chip tone={STATUS[data.school.aiStatus].tone}>{STATUS[data.school.aiStatus].label}</Chip> : undefined}
        actions={
          <>
            <Link to={`/super-admin/ai?range=${range}`} className="inline-flex h-11 items-center rounded-[10px] border border-slate-300 bg-white px-4 text-sm font-semibold text-brand-700 hover:bg-slate-50">
              All schools
            </Link>
            <RangeSelect value={range} contractLabel="This plan" onChange={setRange} />
          </>
        }
      />
      {query.error ? <AlertBanner variant="error" message={getSafeErrorMessage(query.error)} /> : null}
      {data ? <Details data={data} /> : query.isLoading ? <SkeletonBlock className="h-96 rounded-2xl" /> : null}
    </div>
  );
}

function Details({ data }: { data: SchoolAiAnalytics }) {
  const { school, platform, forecast } = data;
  const { settings, plan } = school;
  const update = useUpdateSchoolAi(school.tenantId);
  const test = useTestSchoolAi(school.tenantId);
  const left = school.marginToDateInr;
  const period = `${formatCalendarDate(data.window.from)} to ${formatCalendarDate(data.window.to)}`;

  return (
    <>
      {school.aiStatus === 'live' ? null : <SetupChecklist data={data} />}
      <Split className="lg:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)]">
        <div className="min-w-0 space-y-6">
          {plan ? (
            <Panel title={plan.packageName ? `${plan.packageName} package` : 'Yearly credits'}>
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="font-display text-[40px] leading-tight font-bold tracking-tight">{plan.percentUsed}% used</span>
                <span className="text-slate-600">
                  {formatCount(plan.creditsUsed)} of {formatCount(plan.creditAllowance)} credits, until {formatCalendarDate(plan.contractEnd)}
                </span>
              </p>
              <Meter className="h-4" percent={plan.percentUsed} warn={plan.percentUsed >= 80} label={`${plan.percentUsed} percent of the yearly credits are used`} />
              {forecast ? (
                <p className={forecast.runsOutOn ? 'font-semibold text-amber-800' : 'text-slate-600'}>
                  {forecast.runsOutOn
                    ? `At this pace the credits run out on ${formatCalendarDate(forecast.runsOutOn)}, before the year ends.`
                    : 'At this pace the credits last until the end of the year.'}
                </p>
              ) : null}
            </Panel>
          ) : null}
          <UsageTrendCard trend={data.trend} window={data.window} />
          <CostTable
            title="Cost by feature"
            sub={period}
            first="Used for"
            rows={data.byFeature.map((row) => ({ key: row.feature, name: FEATURE_LABELS[row.feature] ?? row.feature, cells: [formatCount(row.requests), formatCount(row.credits), formatRupees(row.costInr)] }))}
            headings={['Requests', 'Credits', 'Cost']}
            total={formatRupees(school.period.costInr)}
          />
          <CostTable
            title="Cost by model"
            sub="Tokens are the units Claude charges for."
            first="Model"
            rows={data.byModel.map((row) => ({ key: row.model, name: row.model, cells: [formatCount(row.inputTokens), formatCount(row.outputTokens), formatRupees(row.costInr)] }))}
            headings={['Tokens in', 'Tokens out', 'Cost']}
          />
        </div>
        <div className="min-w-0 space-y-6">
          <Panel title="This school">
            <SchoolAiSwitch tenantId={school.tenantId} name={school.name} enabled={settings.enabled} />
            {plan ? (
              <div className="space-y-3 border-t border-hairline pt-3.5">
                <Fact label="Price without tax">{formatRupees(plan.netInr)}</Fact>
                <Fact label={`Tax, ${plan.taxPercent}%`}>{formatRupees(plan.taxInr)}</Fact>
                <Fact label="AI cost so far">{formatRupees(school.contract.costInr)}</Fact>
                <div className="flex items-baseline justify-between gap-3">
                  <strong className="font-semibold">Left over</strong>
                  <span className={`font-display text-2xl font-bold ${left !== null && left < 0 ? 'text-rose-700' : ''}`}>{formatRupees(left)}</span>
                </div>
              </div>
            ) : null}
          </Panel>
          {/* Saved values become the form's new starting values. */}
          <PlanCard key={JSON.stringify(plan && [plan.packageName, plan.creditAllowance, plan.priceAmountInr, plan.contractStart, plan.contractEnd, plan.status])} tenantId={school.tenantId} plan={plan} packages={data.packages} />
          <ApiKeyCard
            id="school-api-key"
            title="Key"
            description={
              settings.keySource === 'school'
                ? 'This school uses its own key.'
                : settings.keySource === 'platform'
                  ? 'Uses the default key. Add one only if this school pays for AI itself.'
                  : 'There is no key yet. Add one here, or a default key for all schools.'
            }
            hint={settings.apiKeyHint}
            canTest={settings.keySource !== 'none'}
            lastCheck={settings.lastCheck}
            encryptionKeyConfigured={platform.encryptionKeyConfigured}
            removeWarning={platform.apiKeyConfigured ? `${school.name} then uses your default key, and you pay for it.` : `There is no default key, so AI stops for ${school.name} until you add one.`}
            onSave={(apiKey) => update.mutateAsync({ apiKey })}
            onTest={() => test.mutateAsync(undefined)}
            onRemove={() => update.mutateAsync({ apiKey: null })}
          />
        </div>
      </Split>
    </>
  );
}

function CostTable({
  title,
  sub,
  first,
  headings,
  rows,
  total,
}: {
  title: string;
  sub: string;
  first: string;
  headings: [string, string, string];
  rows: Array<{ key: string; name: string; cells: ReactNode[] }>;
  total?: string;
}) {
  return (
    <Panel flush title={title} sub={sub}>
      {rows.length === 0 ? <EmptyLine>No AI use in this period.</EmptyLine> : null}
      {rows.length > 0 ? (
        <DataTable min={480} columns={[{ label: first, width: 40 }, ...headings.map((label) => ({ label, width: 20, align: 'right' as const }))]}>
          {rows.map((row) => (
            <Row key={row.key}>
              <NameCell name={row.name} />
              {row.cells.map((cell, i) => (
                <td key={headings[i]} className="text-right">
                  {cell}
                </td>
              ))}
            </Row>
          ))}
        </DataTable>
      ) : null}
      {total && rows.length > 0 ? <ListFoot action={<strong className="font-semibold text-slate-900">{total}</strong>}>Total</ListFoot> : null}
    </Panel>
  );
}
