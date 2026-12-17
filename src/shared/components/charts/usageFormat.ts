const MONTH = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const DAY = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const FULL_DAY = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const COUNT = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const AXIS = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const COMPACT = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });

/** Usage dates are plain calendar dates: YYYY-MM-DD for a day, YYYY-MM for a month. */
function parse(date: string): Date {
  return new Date(`${date.length === 7 ? `${date}-01` : date}T00:00:00Z`);
}

export function formatBucket(date: string): string {
  return (date.length === 7 ? MONTH : DAY).format(parse(date));
}

export function formatCalendarDate(date: string): string {
  return FULL_DAY.format(parse(date));
}

export function formatCount(value: number): string {
  return COUNT.format(value);
}

/** Axis labels: in full under 10,000, shortened above. */
export function formatAxisCount(value: number): string {
  return value < 10_000 ? AXIS.format(value) : COMPACT.format(value);
}
