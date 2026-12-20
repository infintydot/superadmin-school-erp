import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatAxisCount, formatBucket } from './usageFormat';

const SERIES = '#2c5deb';
const GRID = '#e4e7f2';
const AXIS_TICK = { fontSize: 12, fill: '#5f6685' };

type NumberKey<T> = { [K in keyof T]: T[K] extends number ? K : never }[keyof T] & string;

/** One measure per day or month. The same numbers are in the table below the chart. */
export function UsageTrendChart<T extends { date: string }>({
  points,
  metric,
  label,
  format,
  emptyText = 'No AI use in this period.',
}: {
  points: T[];
  metric: NumberKey<T>;
  label: string;
  format: (value: number) => string;
  emptyText?: string;
}) {
  const data = points.map((point) => ({ date: point.date, value: Number(point[metric]) }));
  if (data.every((point) => point.value === 0)) {
    return <p className="flex h-60 items-center justify-center text-sm text-slate-500">{emptyText}</p>;
  }
  return (
    <div>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} accessibilityLayer>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis
            dataKey="date"
            tick={AXIS_TICK}
            tickFormatter={formatBucket}
            tickLine={false}
            axisLine={{ stroke: GRID }}
            minTickGap={28}
          />
          <YAxis
            tick={AXIS_TICK}
            tickFormatter={formatAxisCount}
            tickLine={false}
            axisLine={false}
            width={48}
            // Counts get whole-number ticks. Small rupee amounts need decimals.
            allowDecimals={data.some((point) => !Number.isInteger(point.value))}
          />
          <Tooltip
            cursor={{ fill: 'rgb(36 80 214 / 6%)' }}
            contentStyle={{ borderRadius: 8, borderColor: GRID, fontSize: 13 }}
            itemStyle={{ color: '#14182b' }}
            labelFormatter={(date) => formatBucket(String(date))}
            formatter={(value) => [format(Number(value)), label]}
          />
          <Bar dataKey="value" name={label} fill={SERIES} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
      <details className="mt-2 text-xs text-slate-600">
        <summary className="w-fit cursor-pointer rounded font-medium hover:text-slate-900">Show as table</summary>
        <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-hairline">
          <table className="w-full">
            <thead className="sticky top-0 text-left">
              <tr>
                <th className="px-3 py-2 font-medium">Date</th>
                <th className="px-3 py-2 text-right font-medium">{label}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...data].reverse().map((point) => (
                <tr key={point.date}>
                  <td className="px-3 py-1.5">{formatBucket(point.date)}</td>
                  <td className="px-3 py-1.5 text-right">{format(point.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

