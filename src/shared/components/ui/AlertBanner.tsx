import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

type AlertVariant = 'error' | 'success' | 'warning' | 'info';

export function AlertBanner({
  variant = 'info',
  title,
  message,
  action,
  className,
}: {
  variant?: AlertVariant;
  title?: string;
  message: string;
  action?: ReactNode;
  className?: string;
}) {
  const styles: Record<AlertVariant, string> = {
    error: 'border-transparent bg-rose-50 text-rose-700',
    success: 'border-transparent bg-brand-50 text-brand-900',
    warning: 'border-transparent bg-amber-100 text-amber-800',
    info: 'border-transparent bg-slate-100 text-slate-700',
  };

  const iconTone: Record<AlertVariant, string> = {
    error: 'text-rose-600',
    success: 'text-brand-600',
    warning: 'text-amber-600',
    info: 'text-brand-700',
  };

  const Icon =
    variant === 'error'
      ? AlertCircle
      : variant === 'success'
        ? CheckCircle2
        : variant === 'warning'
          ? AlertTriangle
          : Info;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm',
        styles[variant],
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', iconTone[variant])} />
        <div>
          {title ? <p className="text-[13px] font-semibold">{title}</p> : null}
          <p className={cn('text-xs leading-relaxed', title ? 'mt-0.5 opacity-90' : 'text-[13px]')}>
            {message}
          </p>
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
