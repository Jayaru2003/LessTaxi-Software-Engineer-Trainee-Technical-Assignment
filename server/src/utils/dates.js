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

const timeFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: env.businessTimeZone,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

// A moment on the clock of the business timezone, as YYYY-MM-DDTHH:mm.
export function toLocalTime(date) {
  return `${toWorkDate(date)}T${timeFormat.format(date)}`;
}

// The reverse of toLocalTime. Returns null for a time that does not exist, such
// as 30 February or an hour skipped when the clocks change.
export function fromLocalTime(localTime) {
  const asUtc = Date.parse(`${localTime}:00Z`);
  if (Number.isNaN(asUtc)) return null;
  let time = asUtc;
  // The second pass is for times close to a clock change.
  for (let pass = 0; pass < 2; pass += 1) {
    const offset = Date.parse(`${toLocalTime(new Date(time))}:00Z`) - time;
    time = asUtc - offset;
  }
  const date = new Date(time);
  return toLocalTime(date) === localTime ? date : null;
}
