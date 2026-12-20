import { useState } from 'react';
import { SelectInput } from '@/shared/components/ui/FormControls';
import { Panel } from '@/shared/components/ui/Kit';
import { UsageTrendChart } from '@/shared/components/charts/UsageCharts';
import { METRICS, type Metric } from '../aiDisplay';
import type { TrendPoint, UsageWindow } from '../types/aiTypes';

export function UsageTrendCard({ trend, window }: { trend: TrendPoint[]; window: UsageWindow }) {
  const [metric, setMetric] = useState<Metric>('costInr');
  return (
    <Panel
        title={window.bucket === 'month' ? 'Each month' : 'Each day'}
        action={
          <SelectInput aria-label="Show" value={metric} onChange={(event) => setMetric(event.target.value as Metric)}>
            {Object.entries(METRICS).map(([key, { label }]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </SelectInput>
        }
      >
        <UsageTrendChart points={trend} metric={metric} label={METRICS[metric].label} format={METRICS[metric].format} />
    </Panel>
  );
}
