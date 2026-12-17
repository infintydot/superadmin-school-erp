import { useState } from 'react';
import { Card, CardContent, CardHeader } from '@/shared/components/ui/Card';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { UsageTrendChart } from '@/shared/components/charts/UsageCharts';
import { METRICS, type Metric } from '../aiDisplay';
import type { TrendPoint, UsageWindow } from '../types/aiTypes';

export function UsageTrendCard({ trend, window }: { trend: TrendPoint[]; window: UsageWindow }) {
  const [metric, setMetric] = useState<Metric>('costInr');
  return (
    <Card>
      <CardHeader
        title="Usage over time"
        description={window.bucket === 'month' ? 'Total for each month' : 'Total for each day'}
        action={
          <SelectInput aria-label="Show" value={metric} onChange={(event) => setMetric(event.target.value as Metric)}>
            {Object.entries(METRICS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </SelectInput>
        }
      />
      <CardContent>
        <UsageTrendChart points={trend} metric={metric} label={METRICS[metric].label} format={METRICS[metric].format} />
      </CardContent>
    </Card>
  );
}
