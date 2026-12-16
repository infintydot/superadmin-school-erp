import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { ToastContext, type ToastInput, type ToastVariant } from './ToastContext';

interface ToastItem extends ToastInput {
  id: string;
  variant: ToastVariant;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (input: ToastInput) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const next: ToastItem = {
        ...input,
        id,
        variant: input.variant ?? 'info',
      };
      setItems((prev) => [...prev.slice(-3), next]);
      window.setTimeout(() => dismiss(id), 4500);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-20 z-50 flex w-full max-w-sm flex-col gap-2 sm:bottom-5"
      >
        {items.map((item) => {
          const accent: Record<ToastVariant, string> = {
            success: 'border-l-emerald-600 text-emerald-600',
            error: 'border-l-rose-600 text-rose-600',
            warning: 'border-l-amber-500 text-amber-600',
            info: 'border-l-brand-700 text-brand-700',
          };
          const Icon =
            item.variant === 'success'
              ? CheckCircle2
              : item.variant === 'error'
                ? AlertCircle
                : item.variant === 'warning'
                  ? AlertTriangle
                  : Info;

          return (
            <div
              key={item.id}
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border border-hairline border-l-4 bg-white p-3.5 text-slate-900 shadow-[0_10px_28px_rgba(16,24,40,0.1)] transition-all ${accent[item.variant].split(' ')[0]}`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${accent[item.variant].split(' ')[1]}`} />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-slate-900">{item.title}</p>
                {item.description ? (
                  <p className="mt-0.5 text-xs text-slate-500">{item.description}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
