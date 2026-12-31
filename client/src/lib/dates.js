// Formatting for attendance dates. Times are always shown in the business
// timezone sent by the API, not in the timezone of the server or browser.

function format(value, options) {
  return new Intl.DateTimeFormat("en-GB", options).format(new Date(value));
}

export function formatTime(timestamp, timeZone) {
  return format(timestamp, { timeZone, hour: "2-digit", minute: "2-digit" });
}

// The calendar day of a timestamp, such as "Thu, 31 Dec".
export function formatTimestampDay(timestamp, timeZone) {
  return format(timestamp, {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

// Takes a calendar date such as "2026-12-31", which has no timezone of its own.
export function formatDate(date) {
  return format(`${date}T00:00:00Z`, {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

// Takes a calendar date and includes the year, such as "31 Dec 2026".
export function formatFullDate(date) {
  return format(`${date}T00:00:00Z`, {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Takes a month such as "2026-12".
export function formatMonth(month) {
  return format(`${month}-01T00:00:00Z`, {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  });
}

export function formatDuration(minutes) {
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

export function isMonth(value) {
  return typeof value === "string" && /^20\d{2}-(0[1-9]|1[0-2])$/.test(value);
}

// shiftMonth("2026-12", 1) is "2027-01".
export function shiftMonth(month, offset) {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + offset)).toISOString().slice(0, 7);
}

// Such as "Thu, 31 Dec 2026, 09:02".
export function formatDateTime(timestamp, timeZone) {
  return format(timestamp, {
    timeZone,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// The value of a datetime-local input, such as "2026-12-31T09:02".
export function toInputTime(timestamp, timeZone) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(timestamp))
      .map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

const MINUTES_PER_DAY = 24 * 60;

// How far a timestamp is through the calendar day `date`, from 0 to 100.
// Earlier days give 0 and later days give 100.
export function percentOfDay(timestamp, date, timeZone) {
  const [day, time] = toInputTime(timestamp, timeZone).split("T");
  if (day < date) return 0;
  if (day > date) return 100;
  const [hour, minute] = time.split(":").map(Number);
  const minutes = hour * 60 + minute;
  return (minutes / MINUTES_PER_DAY) * 100;
}
