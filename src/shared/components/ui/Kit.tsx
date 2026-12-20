import { useId, useState, type ReactNode } from 'react';
import { getSafeErrorMessage } from '@/api/errors';
import { cn } from '@/shared/lib/cn';
import { getInitials } from '@/shared/lib/formatters';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

/** The building blocks every redesigned page is made of. */

/** A main column with a narrower panel beside it. They stack on a phone. */
export function Split({ children, even, className }: { children: ReactNode; even?: boolean; className?: string }) {
  return (
    <div
      className={cn(
        'grid items-start gap-6 text-sm tabular-nums',
        even ? 'lg:grid-cols-2' : 'lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** A white card with a heading. `flush` is for tables and lists that reach the edges. */
export function Panel({
  title,
  sub,
  action,
  flush,
  className,
  id,
  children,
}: {
  title?: ReactNode;
  sub?: ReactNode;
  action?: ReactNode;
  flush?: boolean;
  className?: string;
  id?: string;
  children?: ReactNode;
}) {
  const headingId = useId();
  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={cn('min-w-0 rounded-2xl border border-hairline bg-white text-sm shadow-panel', flush && 'overflow-hidden', className)}
    >
      {title || action ? (
        <div className={cn('flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-5 pt-4 sm:px-6', flush ? 'pb-3.5' : 'pb-3')}>
          <div className="min-w-0">
            <h2 id={headingId} className="text-base leading-snug font-semibold text-slate-900">
              {title}
            </h2>
            {sub ? <p className="mt-0.5 text-slate-600">{sub}</p> : null}
          </div>
          {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
        </div>
      ) : null}
      {flush ? children : <div className={cn('space-y-3.5 px-5 pb-6 sm:px-6', !title && !action && 'pt-5')}>{children}</div>}
    </section>
  );
}

const CHIP_TONES = {
  blue: 'bg-brand-50 text-brand-700',
  solid: 'bg-brand-700 text-white',
  amber: 'bg-amber-100 text-amber-800',
  red: 'bg-rose-100 text-rose-800',
  alert: 'bg-rose-600 text-white',
  grey: 'bg-slate-100 text-slate-700',
  dark: 'bg-slate-600 text-white',
  violet: 'bg-highlight-soft text-highlight',
  white: 'bg-white text-slate-700',
} as const;
export type ChipTone = keyof typeof CHIP_TONES;

export function Chip({ tone = 'grey', children, className }: { tone?: ChipTone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-block rounded-[7px] px-2.5 py-1 text-[13px] font-semibold whitespace-nowrap', CHIP_TONES[tone], className)}>
      {children}
    </span>
  );
}

const NOTE_TONES = {
  grey: 'bg-slate-100 text-slate-700',
  amber: 'bg-amber-100 text-amber-800',
  blue: 'bg-brand-50 text-brand-900',
  violet: 'bg-highlight-soft text-highlight',
} as const;

/** A tinted box for something worth knowing. Amber means it needs attention. */
export function Note({ tone = 'grey', children, className }: { tone?: keyof typeof NOTE_TONES; children: ReactNode; className?: string }) {
  return <div className={cn('rounded-xl px-4 py-3 text-sm', NOTE_TONES[tone], className)}>{children}</div>;
}

/** A filled bar. `mark` draws a line on it, for a goal or a reorder level. */
export function Meter({
  percent,
  label,
  warn,
  mark,
  className,
}: {
  percent: number;
  label: string;
  warn?: boolean;
  mark?: number | null;
  className?: string;
}) {
  const clamp = (value: number) => Math.min(100, Math.max(0, value));
  return (
    <div className={cn('relative h-2.5 w-full rounded bg-slate-200', className)} role="img" aria-label={label}>
      <div className={cn('h-full rounded', warn ? 'bg-amber-500' : 'bg-brand-600')} style={{ width: `${clamp(percent)}%` }} />
      {mark !== undefined && mark !== null ? (
        <span className="absolute -inset-y-1 w-0.5 -translate-x-1/2 bg-slate-900" style={{ left: `${clamp(mark)}%` }} />
      ) : null}
    </div>
  );
}

/** A row of buttons where one or more are on. */
export function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
  grow,
  className,
}: {
  label: string;
  options: ReadonlyArray<{ value: T; label: ReactNode; disabled?: boolean }>;
  value: T | readonly T[] | null | undefined;
  onChange: (value: T) => void;
  grow?: boolean;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn('flex flex-wrap gap-2', className)}>
      {options.map((option) => {
        const on = Array.isArray(value) ? value.includes(option.value) : value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              'min-h-11 cursor-pointer rounded-[10px] border px-3.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50',
              grow && 'flex-1 px-2',
              on ? 'border-brand-700 bg-brand-50 text-brand-700 ring-1 ring-brand-700' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export interface Column {
  label: string;
  /** Percent of the table. */
  width: number;
  align?: 'right' | 'center';
}

/** A table whose header, lines and padding match on every page. Use `Row` and `Cell` inside. */
export function DataTable({ columns, min = 560, children }: { columns: Column[]; min?: number; children: ReactNode }) {
  return (
    // Positioned, so the hidden heading of the last column cannot widen the page.
    <div className="relative overflow-x-auto">
      <table className="w-full text-left text-sm tabular-nums" style={{ minWidth: min }}>
        <thead>
          <tr>
            {columns.map((column, i) => (
              <th
                key={`${column.label}-${i}`}
                scope="col"
                style={{ width: `${column.width}%` }}
                className={cn(
                  'border-b border-slate-300 bg-white px-2 py-2.5 text-[13px] font-semibold text-slate-600 first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6',
                  column.align === 'right' && 'text-right',
                  column.align === 'center' && 'text-center',
                )}
              >
                {column.label || <span className="sr-only">Actions</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&>tr:last-child>*]:border-b-0">{children}</tbody>
      </table>
    </div>
  );
}

export function Row({ selected, children }: { selected?: boolean; children: ReactNode }) {
  return (
    <tr
      className={cn(
        '[&>*]:h-[60px] [&>*]:border-b [&>*]:border-hairline [&>*]:px-2 [&>*]:py-1.5 [&>*:first-child]:pl-5 [&>*:last-child]:pr-5 sm:[&>*:first-child]:pl-6 sm:[&>*:last-child]:pr-6',
        selected && 'bg-brand-50/60',
      )}
    >
      {children}
    </tr>
  );
}

/** The cell that names a row. With `onSelect` the name is a button that opens the row beside the table. */
export function NameCell({
  name,
  detail,
  selected,
  onSelect,
}: {
  name: ReactNode;
  detail?: ReactNode;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const body = (
    <>
      <span className={cn('block font-semibold', selected && 'text-brand-700')}>{name}</span>
      {detail ? <span className="block text-[13px] text-slate-600">{detail}</span> : null}
    </>
  );
  return (
    <th scope="row" className="text-left font-normal">
      {onSelect ? (
        <button type="button" aria-pressed={selected} onClick={onSelect} className="min-h-11 w-full cursor-pointer text-left">
          {body}
        </button>
      ) : (
        body
      )}
    </th>
  );
}

/** The last line of a table or list: how many, and a button. */
export function ListFoot({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-[60px] items-center justify-between gap-3 border-t border-hairline px-5 py-2.5 text-sm text-slate-600 sm:px-6">
      <span>{children}</span>
      {action ? <div className="flex gap-2">{action}</div> : null}
    </div>
  );
}

/** The line shown in place of an empty list. */
export function EmptyLine({ children }: { children: ReactNode }) {
  return <p className="border-t border-hairline px-5 py-8 text-sm text-slate-600 sm:px-6">{children}</p>;
}

/** A label on the left and its value on the right. */
export function Fact({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="shrink-0 text-slate-600">{label}</span>
      <span className="min-w-0 text-right break-words">{children}</span>
    </div>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('grid size-10 shrink-0 place-items-center rounded-full bg-highlight-soft text-sm font-semibold text-highlight', className)}
    >
      {getInitials(name)}
    </span>
  );
}

/** A big number with its label under it. */
export function Figure({ value, children, className }: { value: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="font-display text-[32px] leading-tight font-bold tracking-[-0.025em] text-slate-900 tabular-nums sm:text-[38px]">{value}</p>
      {children ? <p className="text-sm text-slate-600">{children}</p> : null}
    </div>
  );
}

/** A red text button, for removing things. */
export function RemoveButton({ label, children = 'Delete', onClick, disabled }: { label?: string; children?: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="min-h-10 shrink-0 cursor-pointer px-1 text-sm font-semibold text-rose-600 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}

/** Asks before something is removed, and shows why when the server refuses. */
export function RemoveDialog({
  title,
  name,
  onClose,
  onRemove,
}: {
  title: string;
  name: string;
  onClose: () => void;
  onRemove: () => Promise<unknown>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setError(null);
    setBusy(true);
    try {
      await onRemove();
      onClose();
    } catch (err) {
      setError(getSafeErrorMessage(err));
      setBusy(false);
    }
  };
  return (
    <ConfirmDeleteModal
      open
      onOpenChange={(open) => !open && !busy && onClose()}
      title={title}
      itemName={name}
      error={error}
      isLoading={busy}
      onConfirm={confirm}
    />
  );
}
