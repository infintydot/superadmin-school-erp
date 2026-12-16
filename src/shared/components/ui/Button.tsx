import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium tracking-[-0.01em] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-700/30 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99] cursor-pointer select-none',
  {
    variants: {
      variant: {
        primary:
          'bg-brand-700 text-white shadow-[0_1px_2px_rgba(9,45,39,0.22),inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-brand-800',
        secondary:
          'bg-brand-50 text-brand-700 border border-brand-200 hover:bg-brand-100',
        outline:
          'border border-slate-200 bg-white text-slate-700 shadow-[0_1px_2px_rgba(16,24,40,0.03)] hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300',
        ghost: 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900',
        danger:
          'bg-rose-600 text-white shadow-[0_1px_2px_rgba(190,18,60,0.2)] hover:bg-rose-700',
      },
      size: {
        sm: 'h-8 px-2.5 text-xs',
        md: 'h-9 px-3.5 text-[13px]',
        lg: 'h-10 px-4 text-sm',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, isLoading, children, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';
