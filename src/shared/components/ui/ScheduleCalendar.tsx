import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

export interface CalendarEventItem {
  id: string;
  title: string;
  subtitle?: string;
  tone?: 'teal' | 'amber' | 'indigo' | 'rose';
}

interface ScheduleCalendarProps {
  /** Map of ISO date (YYYY-MM-DD) -> events on that day, OR a resolver function */
  getEventsForDate: (isoDate: string, dayOfWeek: number) => CalendarEventItem[];
  selectedDate?: string | null;
  onSelectDate?: (isoDate: string) => void;
  initialMonth?: string; // YYYY-MM
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const TONE_CLASSES: Record<NonNullable<CalendarEventItem['tone']>, string> = {
  teal: 'bg-teal-50 text-teal-800 border-teal-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  indigo: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  rose: 'bg-rose-50 text-rose-800 border-rose-200',
};

function toIsoDate(year: number, monthZeroBased: number, day: number): string {
  const m = String(monthZeroBased + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function ScheduleCalendar({
  getEventsForDate,
  selectedDate,
  onSelectDate,
  initialMonth,
}: ScheduleCalendarProps) {
  const now = new Date();
  const [cursor, setCursor] = useState<{ year: number; month: number }>(() => {
    if (initialMonth && /^\d{4}-\d{2}$/.test(initialMonth)) {
      const parts = initialMonth.split('-');
      const y = Number(parts[0]);
      const m = Number(parts[1]);
      if (!Number.isNaN(y) && !Number.isNaN(m) && m >= 1 && m <= 12) {
        return { year: y, month: m - 1 };
      }
    }
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const todayIso = toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());

  const cells = useMemo(() => {
    const firstDay = new Date(cursor.year, cursor.month, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();

    const list: Array<{ isoDate: string; day: number; dayOfWeek: number } | null> = [];
    for (let i = 0; i < startOffset; i += 1) {
      list.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dt = new Date(cursor.year, cursor.month, day);
      list.push({
        isoDate: toIsoDate(cursor.year, cursor.month, day),
        day,
        dayOfWeek: dt.getDay(),
      });
    }
    while (list.length % 7 !== 0) {
      list.push(null);
    }
    return list;
  }, [cursor.year, cursor.month]);

  const monthLabel = new Date(cursor.year, cursor.month, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const prevMonth = () =>
    setCursor((prev) =>
      prev.month === 0 ? { year: prev.year - 1, month: 11 } : { year: prev.year, month: prev.month - 1 },
    );

  const nextMonth = () =>
    setCursor((prev) =>
      prev.month === 11 ? { year: prev.year + 1, month: 0 } : { year: prev.year, month: prev.month + 1 },
    );

  const goToday = () => setCursor({ year: now.getFullYear(), month: now.getMonth() });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">{monthLabel}</h3>
        <div className="flex items-center gap-1.5">
          <Button type="button" size="sm" variant="outline" onClick={prevMonth} aria-label="Previous month">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={goToday}>
            Today
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={nextMonth} aria-label="Next month">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell) {
            return <div key={`empty-${idx}`} className="min-h-[84px] rounded-lg bg-slate-50/60" />;
          }
          const events = getEventsForDate(cell.isoDate, cell.dayOfWeek);
          const isToday = cell.isoDate === todayIso;
          const isSelected = selectedDate === cell.isoDate;

          return (
            <button
              key={cell.isoDate}
              type="button"
              onClick={() => onSelectDate?.(cell.isoDate)}
              className={`flex min-h-[84px] flex-col items-stretch rounded-lg border p-1.5 text-left transition ${
                isSelected
                  ? 'border-teal-600 bg-teal-50/40 ring-1 ring-teal-500'
                  : isToday
                    ? 'border-teal-300 bg-white'
                    : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="mb-1 flex items-center justify-between">
                <span
                  className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                    isToday ? 'bg-teal-700 text-white' : 'text-slate-700'
                  }`}
                >
                  {cell.day}
                </span>
                {events.length > 0 ? (
                  <span className="text-[10px] font-medium text-slate-400">{events.length}</span>
                ) : null}
              </div>
              <div className="space-y-1 overflow-hidden">
                {events.slice(0, 2).map((ev) => (
                  <div
                    key={ev.id}
                    className={`truncate rounded border px-1 py-0.5 text-[10px] font-medium ${
                      TONE_CLASSES[ev.tone ?? 'teal']
                    }`}
                    title={ev.subtitle ? `${ev.title} (${ev.subtitle})` : ev.title}
                  >
                    {ev.title}
                  </div>
                ))}
                {events.length > 2 ? (
                  <p className="text-[10px] font-medium text-slate-500">+{events.length - 2} more</p>
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
