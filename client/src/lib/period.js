// The day, month or year that attendance is shown for. Its value is the start of
// a date: "2026-12-31", "2026-12" or "2026". In addresses it looks like ?month=2026-12.

import { formatFullDate, formatMonth } from "./dates";

const patterns = {
  day: /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
  month: /^20\d{2}-(0[1-9]|1[0-2])$/,
  year: /^20\d{2}$/,
};

const valueLengths = { day: 10, month: 7, year: 4 };

function toIsoDay(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
}

function isValid(period, value) {
  if (typeof value !== "string" || !patterns[period].test(value)) return false;
  // 30 February would become a day in March.
  return period !== "day" || toIsoDay(...value.split("-")) === value;
}

// Reads the period from the address of a page. Null without a valid one.
export function readPeriod(searchParams) {
  const period = Object.keys(patterns).find((name) =>
    isValid(name, searchParams[name]),
  );
  return period ? { period, value: searchParams[period] } : null;
}

// The day, month or year that `date` belongs to.
export function periodOf(period, date) {
  return date.slice(0, valueLengths[period]);
}

// shiftPeriod("month", "2026-12", 1) is "2027-01".
export function shiftPeriod(period, value, offset) {
  const [year, month = 1, day = 1] = value.split("-").map(Number);
  const shifted = {
    day: () => toIsoDay(year, month, day + offset),
    month: () => toIsoDay(year, month + offset, 1),
    year: () => toIsoDay(year + offset, 1, 1),
  }[period]();
  return periodOf(period, shifted);
}

export function formatPeriod(period, value) {
  if (period === "day") return formatFullDate(value);
  return period === "month" ? formatMonth(value) : value;
}
