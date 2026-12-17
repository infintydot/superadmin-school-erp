import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatAxisCount, formatBucket } from './usageFormat';

const SERIES = '#13685a';
const GRID = '#e2e8e5';
const AXIS_TICK = { fontSize: 12, fill: '#5c7069' };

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
            cursor={{ fill: 'rgb(16 72 63 / 6%)' }}
            contentStyle={{ borderRadius: 8, borderColor: GRID, fontSize: 13 }}
            itemStyle={{ color: '#172b27' }}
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

export interface RankedItem {
  key: string;
  label: string;
  value: number;
  /** A short note under the label, such as how many students asked. */
  hint?: string;
}

/** A ranked list with a bar for each item. Every value is printed, so it needs no axis. */
export function RankedBars({
  items,
  format,
  emptyText,
}: {
  items: RankedItem[];
  format: (value: number) => string;
  emptyText: string;
}) {
  if (items.length === 0) return <p className="py-6 text-center text-sm text-slate-500">{emptyText}</p>;
  const largest = Math.max(...items.map((item) => item.value), 0);
  return (
    <ol className="space-y-3.5">
      {items.map((item) => (
        <li key={item.key}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 text-slate-800">
              {item.label}
              {item.hint ? <span className="ml-2 text-xs text-slate-500">{item.hint}</span> : null}
            </span>
            <span className="tabular-nums shrink-0 font-medium text-slate-900">{format(item.value)}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-r bg-brand-50" aria-hidden>
            <div
              className="h-full rounded-r bg-brand-600"
              style={{ width: `${largest > 0 ? Math.max(1, (item.value / largest) * 100) : 0}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

/** How much of a yearly allowance is used. The colour follows how close it is to the limit; the text says it too. */
export function AllowanceMeter({ percentUsed, label }: { percentUsed: number; label: string }) {
  const [track, fill] =
    percentUsed >= 95
      ? ['bg-rose-100', 'bg-rose-600']
      : percentUsed >= 80
        ? ['bg-amber-100', 'bg-amber-500']
        : ['bg-brand-100', 'bg-brand-600'];
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(100, percentUsed)}
      aria-valuetext={`${percentUsed}% used`}
      className={`h-2 overflow-hidden rounded-full ${track}`}
    >
      <div className={`h-full rounded-full ${fill}`} style={{ width: `${Math.min(100, percentUsed)}%` }} />
    </div>
  );
}

/** One row of buttons that sets the period for everything below it. */
export function RangePicker<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label="Period" className="inline-flex flex-wrap gap-1 rounded-lg border border-hairline bg-slate-100/70 p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:text-slate-900 aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-brand-700 aria-pressed:shadow-[0_1px_2px_rgba(16,24,40,0.06)]"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
