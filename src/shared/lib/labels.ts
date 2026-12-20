/** "6-B" */
export function classLabel(c: { gradeName: string; section: string }): string {
  return `${c.gradeName}-${c.section}`;
}

/** "lab_equipment" reads "Lab equipment". */
export function plainLabel(value: string): string {
  const text = value.replace(/[_-]+/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count.toLocaleString('en-IN')} ${count === 1 ? one : many}`;
}

function iso(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Today on this device, as YYYY-MM-DD. */
export function todayIso(): string {
  return iso(new Date());
}

/** A calendar day some days later. Noon keeps clock changes from moving the day. */
export function addDays(day: string, count: number): string {
  const date = new Date(`${day}T12:00:00`);
  date.setDate(date.getDate() + count);
  return iso(date);
}

/** The Monday of the week this day is in. */
export function mondayOf(day: string): string {
  const weekday = new Date(`${day}T12:00:00`).getDay();
  return addDays(day, weekday === 0 ? -6 : 1 - weekday);
}

/** "2026-12" some months later. */
export function addMonths(month: string, count: number): string {
  const [year = 2000, number = 1] = month.split('-').map(Number);
  return iso(new Date(year, number - 1 + count, 1, 12)).slice(0, 7);
}

/** "December 2026" */
export function monthLabel(month: string): string {
  if (!/^\d{4}-\d{2}/.test(month)) return month;
  return new Date(`${month.slice(0, 7)}-01T12:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function dayLabel(day: string, options: Intl.DateTimeFormatOptions): string {
  return new Date(`${day.slice(0, 10)}T12:00:00`).toLocaleDateString('en-IN', options);
}

export const EXAM_TYPES = [
  { value: 'daily', label: 'Daily' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'half_yearly', label: 'Half-yearly' },
  { value: 'annual', label: 'Annual' },
] as const;
