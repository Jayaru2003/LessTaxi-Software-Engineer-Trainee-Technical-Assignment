import { env } from '../config/env.js';

const dateFormat = new Intl.DateTimeFormat('en', {
  timeZone: env.businessTimeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// The calendar day of a moment in the business timezone, as YYYY-MM-DD.
export function toWorkDate(date) {
  const parts = Object.fromEntries(
    dateFormat.formatToParts(date).map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}
