import {
  forwardRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import * as LabelPrimitive from '@radix-ui/react-label';
import { ChevronDown, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

export function FieldWrapper({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <LabelPrimitive.Root
        htmlFor={htmlFor}
        className="block text-[13px] font-semibold text-slate-900"
      >
        {label}
        {required ? <span className="ml-0.5 text-rose-600">*</span> : null}
      </LabelPrimitive.Root>
      {children}
      {error ? (
        <p role="alert" className="text-[13px] font-medium text-rose-600">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[13px] leading-snug text-slate-600">{hint}</p>
      ) : null}
    </div>
  );
}

const controlBase =
  'flex w-full rounded-[10px] border bg-white text-sm text-slate-900 placeholder:text-slate-500 transition focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500';

const controlValid =
  'border-slate-400 focus:border-brand-700 focus:ring-brand-700/20 hover:border-slate-500';
const controlError = 'border-rose-400 focus:border-rose-500 focus:ring-rose-200';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasError, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(controlBase, 'h-10 px-3 py-1.5', hasError ? controlError : controlValid, className)}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';

export const PasswordInput = forwardRef<HTMLInputElement, Omit<InputProps, 'type'>>(
  ({ className, hasError, ...props }, ref) => {
    const [visible, setVisible] = useState(false);
    return (
      <div className="relative">
        <input
          ref={ref}
          type={visible ? 'text' : 'password'}
          className={cn(
            controlBase,
            'h-10 py-1.5 pr-11 pl-3',
            hasError ? controlError : controlValid,
            className,
          )}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute top-1/2 right-1 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    );
  },
);
PasswordInput.displayName = 'PasswordInput';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          controlBase,
          'min-h-22 px-3 py-2',
          hasError ? controlError : controlValid,
          className,
        )}
        {...props}
      />
    );
  },
);
Textarea.displayName = 'Textarea';

export interface SelectInputProps extends SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const SelectInput = forwardRef<HTMLSelectElement, SelectInputProps>(
  ({ className, hasError, children, ...props }, ref) => {
    return (
      <div className="relative">
        <select
          ref={ref}
          className={cn(
            controlBase,
            'h-10 appearance-none pr-8 pl-3 py-1.5 cursor-pointer',
            hasError ? controlError : controlValid,
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      </div>
    );
  },
);
SelectInput.displayName = 'SelectInput';
