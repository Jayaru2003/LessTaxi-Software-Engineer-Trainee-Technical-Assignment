import { env } from '../config/env.js';
import { AttendanceSession, SESSION_STATUS } from '../models/AttendanceSession.js';
import { findAbsences } from './absences.js';
import { ApiError } from './ApiError.js';
import { toWorkDate } from './dates.js';
import { dayOffReason, findHolidays } from './holidays.js';
import { requiredMinutesOn } from './requiredHours.js';

export function totalMinutes(sessions) {
  return sessions.reduce((total, session) => total + session.workedMinutes(), 0);
}

// The periods attendance can be shown for, with the form of their values. Each
// value is the start of a work date: "2026", "2026-12" or "2026-12-31".
const PERIODS = {
  day: { isValid: isCalendarDate, message: 'Choose a date in the form YYYY-MM-DD.' },
  month: {
    isValid: (value) => /^\d{4}-(0[1-9]|1[0-2])$/.test(value),
    message: 'Choose a month in the form YYYY-MM.',
  },
  year: {
    isValid: (value) => /^\d{4}$/.test(value),
    message: 'Choose a year in the form YYYY.',
  },
};

function isCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // Dates such as 30 February are either invalid or move to the next month.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// Reads `day`, `month` or `year` from a query string. Defaults to the current month.
function readPeriod(query, today) {
  const chosen = Object.keys(PERIODS).filter((period) => query[period] !== undefined);
  if (chosen.length === 0) return { period: 'month', value: today.slice(0, 7) };

  const [period] = chosen;
  const value = query[period];
  const { isValid, message } = PERIODS[period];
  const problem =
    chosen.length > 1
      ? 'Choose only one of day, month and year.'
      : (typeof value !== 'string' || !isValid(value)) && message;
  if (problem) throw new ApiError(400, 'VALIDATION_ERROR', problem, { [period]: problem });
  return { period, value };
}

// One employee's day, month or year, grouped by day. Used for both the employee's
// own history and the administrator's report, so the two always show the same totals.
// `employee` is the whole user, whose required hours each day is compared with.
export async function getAttendanceHistory(employee, query) {
  const today = toWorkDate(new Date());
  const { period, value } = readPeriod(query, today);

  // Work dates are YYYY-MM-DD text, so they sort and compare in date order.
  // "-99" comes after every date that starts with the value.
  const [sessions, holidays] = await Promise.all([
    AttendanceSession.find({
      employee: employee._id,
      workDate: { $gte: value, $lte: `${value}-99` },
    }).sort({ checkInAt: 1 }),
    findHolidays(value),
  ]);

  const byDate = Map.groupBy(sessions, (session) => session.workDate);
  const days = [...byDate].map(([date, daySessions]) => {
    const workedMinutes = totalMinutes(daySessions);
    // Nothing is required on weekends and holidays, so all work is overtime.
    const dayOff = dayOffReason(date, holidays);
    const requiredMinutes = dayOff ? 0 : requiredMinutesOn(employee, date);
    const balance = workedMinutes - requiredMinutes;
    const hasOpenSession = daySessions.some(({ status }) => status === SESSION_STATUS.OPEN);
    // Time missing today can still be worked, but overtime can only grow.
    const isUndecided = hasOpenSession || (date === today && balance < 0);
    return {
      date,
      dayOff,
      workedMinutes,
      requiredMinutes,
      // Above zero is overtime, below zero is missing time, null is not known yet.
      balanceMinutes: isUndecided ? null : balance,
      sessions: daySessions.map((session) => session.toPublic()),
    };
  });
  const balances = days.map((day) => day.balanceMinutes ?? 0);
  const absences = await findAbsences({
    employee,
    period: value,
    today,
    holidays,
    attendedDates: new Set(byDate.keys()),
  });
  const approvedLeaveDays = absences.filter(({ isApproved }) => isApproved).length;

  return {
    period,
    value,
    today,
    timeZone: env.businessTimeZone,
    workedMinutes: totalMinutes(sessions),
    // Kept apart: overtime on one day does not hide missing time on another.
    overtimeMinutes: balances.reduce((total, balance) => total + Math.max(balance, 0), 0),
    missingMinutes: balances.reduce((total, balance) => total + Math.max(-balance, 0), 0),
    approvedLeaveDays,
    unapprovedLeaveDays: absences.length - approvedLeaveDays,
    days: days.reverse(), // latest day first
    absences: absences.reverse(), // working days without a check-in
  };
}
