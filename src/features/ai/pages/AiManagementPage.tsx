import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getSafeErrorMessage } from '@/api/errors';
import { formatCount } from '@/shared/components/charts/usageFormat';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { PageHeader, SkeletonBlock } from '@/shared/components/ui/DataDisplay';
import { Input } from '@/shared/components/ui/FormControls';
import { Chip, DataTable, EmptyLine, Figure, ListFoot, Meter, NameCell, Panel, Row } from '@/shared/components/ui/Kit';
import { formatRupees, STATUS } from '../aiDisplay';
import { AllSchoolsSwitch } from '../components/AllSchoolsSwitch';
import { ApiKeyCard } from '../components/ApiKeyCard';
import { ModelPricesCard } from '../components/ModelPricesCard';
import { ModelsCard } from '../components/ModelsCard';
import { PackagesCard } from '../components/PackagesCard';
import { RangeSelect } from '../components/RangeSelect';
import { UsageTrendCard } from '../components/UsageTrendCard';
import { useAiOverview, useTestPlatformAi, useUpdatePlatformAi } from '../hooks/useAi';
import { useRangeParam } from '../hooks/useRangeParam';
import type { AiOverview, SchoolAiRow, UsageRange } from '../types/aiTypes';

export function AiManagementPage() {
  const [range, setRange] = useRangeParam();
  const overview = useAiOverview(range);
  return (
    <div className="space-y-5">
      <PageHeader title="AI management" actions={<RangeSelect value={range} contractLabel="Last 12 months" onChange={setRange} />} />
      {overview.error ? <AlertBanner variant="error" message={getSafeErrorMessage(overview.error)} /> : null}
      {overview.data ? <Content data={overview.data} range={range} /> : overview.isLoading ? <SkeletonBlock className="h-96 rounded-2xl" /> : null}
    </div>
  );
}

function Content({ data, range }: { data: AiOverview; range: UsageRange }) {
  const { platform, totals } = data;
  const update = useUpdatePlatformAi();
  const test = useTestPlatformAi();
  return (
    <>
      <Panel>
        <div className="grid items-center gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_1.3fr]">
          <div>
            <p className="text-slate-600">Schools using AI</p>
            <Figure value={`${totals.live} of ${totals.schools}`}>Key, plan and switch are ready</Figure>
          </div>
          <div>
            <p className="text-slate-600">AI cost</p>
            <Figure value={formatRupees(totals.costInr)}>In this period</Figure>
          </div>
          <div>
            <p className="text-slate-600">Requests</p>
            <Figure value={formatCount(totals.requests)}>{formatCount(totals.credits)} credits</Figure>
          </div>
          <AllSchoolsSwitch platform={platform} />
        </div>
      </Panel>
      <Schools schools={data.schools} range={range} />
      <PackagesCard packages={data.packages} chatRate={data.rates.find((rate) => rate.model === platform.chatModel)} />
      <UsageTrendCard trend={data.trend} window={data.window} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ApiKeyCard
          id="default-api-key"
          title="Default key"
          description="Schools without their own key use this one."
          hint={platform.apiKeyHint}
          canTest={platform.apiKeyConfigured}
          encryptionKeyConfigured={platform.encryptionKeyConfigured}
          removeWarning="AI stops for every school that does not have its own key."
          onSave={(apiKey) => update.mutateAsync({ apiKey })}
          onTest={() => test.mutateAsync()}
          onRemove={() => update.mutateAsync({ apiKey: null })}
        />
        {/* A new save gives the form new starting values, so it is mounted again. */}
        <ModelsCard key={platform.updatedAt ?? 'new'} platform={platform} />
      </div>
      <ModelPricesCard rates={data.rates} missingRates={data.missingRates} platform={platform} />
    </>
  );
}

function Schools({ schools, range }: { schools: SchoolAiRow[]; range: UsageRange }) {
  const [search, setSearch] = useState('');
  const text = search.trim().toLowerCase();
  const shown = schools.filter((s) => `${s.name} ${s.slug}`.toLowerCase().includes(text)).sort((a, b) => b.period.costInr - a.period.costInr || a.name.localeCompare(b.name));
  return (
    <Panel flush title="Schools" action={<Input type="search" aria-label="Find a school" placeholder="Find a school" className="h-11 w-52" value={search} onChange={(e) => setSearch(e.target.value)} />}>
      {shown.length === 0 ? <EmptyLine>{text ? 'No school matches.' : 'No schools yet.'}</EmptyLine> : null}
      {shown.length > 0 ? (
        <DataTable
          min={780}
          columns={[
            { label: 'School', width: 25 },
            { label: 'Package and credits', width: 27 },
            { label: 'Key', width: 14 },
            { label: 'Cost', width: 12, align: 'right' },
            { label: 'Left over', width: 12, align: 'right' },
            { label: '', width: 10, align: 'right' },
          ]}
        >
          {shown.map((s) => {
            const status = STATUS[s.aiStatus];
            const href = `/super-admin/ai/schools/${s.tenantId}?range=${range}`;
            const button = 'inline-flex h-10 items-center rounded-[10px] border border-slate-300 bg-white px-4 font-semibold text-brand-700 hover:bg-slate-50';
            return (
              <Row key={s.tenantId}>
                <NameCell name={s.name} detail={s.aiStatus === 'live' ? 'On' : <Chip tone={status.tone} className="mt-0.5">{status.label}</Chip>} />
                <td>
                  {s.plan ? (
                    <div className="space-y-1.5 pr-4">
                      {s.plan.packageName ? <strong className="block font-semibold">{s.plan.packageName}</strong> : null}
                      {formatCount(s.plan.creditsUsed)} of {formatCount(s.plan.creditAllowance)}
                      <Meter className="h-2" percent={s.plan.percentUsed} warn={s.plan.percentUsed >= 80} label={`${s.plan.percentUsed} percent used`} />
                    </div>
                  ) : (
                    <Link to={href} aria-label={`Choose a package for ${s.name}`} className={button}>
                      Choose a package
                    </Link>
                  )}
                </td>
                <td>{s.settings.keySource === 'school' ? 'Its own' : s.settings.keySource === 'platform' ? 'Default' : 'None'}</td>
                <td className="text-right">{formatRupees(s.period.costInr)}</td>
                <td className={`text-right ${s.marginToDateInr !== null && s.marginToDateInr < 0 ? 'font-semibold text-rose-700' : ''}`}>{formatRupees(s.marginToDateInr)}</td>
                <td className="text-right">
                  <Link to={href} aria-label={`Open ${s.name}`} className={button}>
                    Open
                  </Link>
                </td>
              </Row>
            );
          })}
        </DataTable>
      ) : null}
      <ListFoot>“Left over” is what the school pays for AI without tax, minus what it has cost you since its plan started.</ListFoot>
    </Panel>
  );
}
