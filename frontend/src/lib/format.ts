/**
 * Shared display helpers. Every date in the UI is shown in Indian time.
 */

const DATE_FORMAT = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  dateStyle: 'medium',
});

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  dateStyle: 'medium',
  timeStyle: 'short',
});

function toDate(value: string | Date): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "2024-03-14" -> "14 Mar 2024". Returns the input unchanged if it is not a date. */
export function formatDate(value: string | Date): string {
  const date = toDate(value);
  return date ? DATE_FORMAT.format(date) : String(value);
}

/** "2026-12-12T10:42:00Z" -> "12 Dec 2026, 4:12 pm" (IST). */
export function formatDateTime(value: string | Date): string {
  const date = toDate(value);
  return date ? DATE_TIME_FORMAT.format(date) : String(value);
}
