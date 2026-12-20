export function formatCurrencyMinor(
  minorUnits: number | null | undefined,
  currency = 'INR',
  locale = 'en-IN',
): string {
  const safeMinor = typeof minorUnits === 'number' && Number.isFinite(minorUnits) ? minorUnits : 0;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      // Whole rupees read faster; paise show only when there are some.
      minimumFractionDigits: safeMinor % 100 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(safeMinor / 100);
  } catch {
    return `₹${(safeMinor / 100).toFixed(2)}`;
  }
}

export function formatDateShort(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatPercentage(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '0%';
  return `${Math.round(value * 10) / 10}%`;
}

export function getInitials(name: string | null | undefined): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0]?.slice(0, 2).toUpperCase() || 'U';
  return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase() || 'U';
}

/** A calendar day such as "Mon, 21 Dec", the same in every timezone. */
export function formatDay(isoDate: string, locale = 'en-IN'): string {
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
    new Date(`${isoDate}T00:00:00Z`),
  );
}
