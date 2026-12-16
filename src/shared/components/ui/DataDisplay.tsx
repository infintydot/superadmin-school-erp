import type { ReactNode } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

export function StatCard({
  label,
  value,
  subtext,
  icon,
  tone = 'teal',
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: ReactNode;
  tone?: 'teal' | 'emerald' | 'amber' | 'rose' | 'indigo';
}) {
  const accentColor = {
    teal: 'text-brand-700 bg-brand-50 ring-brand-700/15',
    emerald: 'text-brand-700 bg-brand-50 ring-brand-700/10',
    amber: 'text-amber-700 bg-amber-50 ring-amber-600/20',
    rose: 'text-rose-700 bg-rose-50 ring-rose-600/15',
    indigo: 'text-slate-700 bg-slate-100 ring-slate-300/60',
  }[tone];

  return (
    <div className="rounded-xl border border-hairline bg-white p-4 shadow-panel sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        {icon ? (
          <div
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset',
              accentColor,
            )}
          >
            {icon}
          </div>
        ) : null}
      </div>
      <p className="tabular-nums mt-2 font-display text-2xl font-semibold tracking-[-0.025em] text-slate-900">
        {value}
      </p>
      {subtext ? (
        <p className="mt-1 truncate text-xs text-slate-500">{subtext}</p>
      ) : null}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  badge,
  actions,
  eyebrow,
}: {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 border-b border-hairline pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-brand-700">
            {eyebrow}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle ? (
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-slate-500">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-hairline bg-surface-subtle px-6 py-12 text-center">
      <div className="relative mb-4 flex size-14 items-center justify-center rounded-full bg-brand-100 text-brand-700 after:absolute after:top-0 after:right-0 after:size-2.5 after:rounded-full after:bg-accent">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-slate-500">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-lg bg-slate-200/70', className)} />;
}

export function StarRating({
  value,
  onChange,
  readOnly = false,
}: {
  value: number;
  onChange?: (val: number) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-1" role={readOnly ? undefined : 'radiogroup'}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= value;
        return (
          <button
            key={star}
            type="button"
            disabled={readOnly}
            onClick={() => onChange?.(star)}
            className={cn(
              'rounded p-0.5 transition',
              readOnly ? 'cursor-default' : 'cursor-pointer hover:scale-110',
            )}
            aria-label={`${star} star`}
          >
            <Star
              className={cn(
                'h-4 w-4',
                filled ? 'fill-amber-400 text-amber-400' : 'text-slate-300',
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
