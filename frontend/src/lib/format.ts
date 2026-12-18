/**
 * Shared date display. One fixed format everywhere, in Indian time:
 *   date      -> "18 Sep 2024"
 *   date+time -> "18 Sep 2024, 4:12 pm"
 * Month names are fixed here rather than taken from Intl, because some
 * browsers abbreviate September as "Sept" for en-IN.
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const IST_PARTS = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

interface DateParts {
  day: number;
  month: number; // 1-12
  year: number;
  time?: string;
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

function toParts(value: string | Date): DateParts | null {
  // "2024-03-14" is a calendar date, not an instant: show it as written.
  if (typeof value === 'string') {
    const m = value.trim().match(DATE_ONLY);
    if (m) return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    IST_PARTS.formatToParts(date).find((p) => p.type === type)?.value ?? '';
  const period = get('dayPeriod').toLowerCase();
  return {
    day: Number(get('day')),
    month: Number(get('month')),
    year: Number(get('year')),
    time: `${Number(get('hour'))}:${get('minute')}${period ? ` ${period}` : ''}`,
  };
}

function datePart(p: DateParts): string {
  return `${p.day} ${MONTHS[p.month - 1]} ${p.year}`;
}

/** "2024-09-18" -> "18 Sep 2024". Returns the input unchanged if it is not a date. */
export function formatDate(value: string | Date): string {
  const p = toParts(value);
  return p ? datePart(p) : String(value);
}

/** "2026-12-12T10:42:00Z" -> "12 Dec 2026, 4:12 pm" (IST). Date-only input gets no time. */
export function formatDateTime(value: string | Date): string {
  const p = toParts(value);
  if (!p) return String(value);
  return p.time ? `${datePart(p)}, ${p.time}` : datePart(p);
}
