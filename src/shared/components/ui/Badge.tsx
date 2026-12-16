import type { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium whitespace-nowrap tracking-[-0.005em]',
  {
    variants: {
      tone: {
        teal: 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-700/15',
        emerald: 'bg-emerald-50/90 text-emerald-800 ring-1 ring-inset ring-emerald-600/15',
        amber: 'bg-amber-50/90 text-amber-800 ring-1 ring-inset ring-amber-600/20',
        rose: 'bg-rose-50/90 text-rose-700 ring-1 ring-inset ring-rose-600/15',
        indigo: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-300/60',
        slate: 'bg-slate-100/80 text-slate-600 ring-1 ring-inset ring-slate-200',
      },
    },
    defaultVariants: {
      tone: 'slate',
    },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
