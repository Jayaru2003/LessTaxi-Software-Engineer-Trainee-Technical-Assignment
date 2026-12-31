import { env } from '../config/env.js';
import { AttendanceSession, SESSION_STATUS } from '../models/AttendanceSession.js';
import { ApiError } from './ApiError.js';
import { toWorkDate } from './dates.js';
import { requiredMinutesOn } from './requiredHours.js';

export function totalMinutes(sessions) {
  return sessions.reduce((total, session) => total + session.workedMinutes(), 0);
}

// One employee's month, grouped by day. Used for both the employee's own history
// and the administrator's report, so the two always show the same totals.
// `employee` is the whole user, whose required hours each day is compared with.
// `month` comes straight from the query string and defaults to the current month.
export async function getMonthlyAttendance(employee, month) {
  const today = toWorkDate(new Date());
  const currentMonth = today.slice(0, 7);
  month ??= currentMonth;
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    const message = 'Choose a month in the form YYYY-MM.';
    throw new ApiError(400, 'VALIDATION_ERROR', message, { month: message });
  }

  // Work dates are YYYY-MM-DD text, so they sort and compare in date order.
  const sessions = await AttendanceSession.find({
    employee: employee._id,
    workDate: { $gte: `${month}-01`, $lte: `${month}-31` },
  }).sort({ checkInAt: 1 });

  const byDate = Map.groupBy(sessions, (session) => session.workDate);
  const days = [...byDate].map(([date, daySessions]) => {
    const workedMinutes = totalMinutes(daySessions);
    const requiredMinutes = requiredMinutesOn(employee, date);
    // The working day may not be over yet, so there is nothing to compare.
    const isUnfinished =
      date === today || daySessions.some((session) => session.status === SESSION_STATUS.OPEN);
    return {
      date,
      workedMinutes,
      requiredMinutes,
      // Above zero is overtime, below zero is missing time.
      balanceMinutes: isUnfinished ? null : workedMinutes - requiredMinutes,
      sessions: daySessions.map((session) => session.toPublic()),
    };
  });
  const balances = days.map((day) => day.balanceMinutes ?? 0);

  return {
    month,
    currentMonth,
    timeZone: env.businessTimeZone,
    workedMinutes: totalMinutes(sessions),
    // Kept apart: overtime on one day does not hide missing time on another.
    overtimeMinutes: balances.reduce((total, balance) => total + Math.max(balance, 0), 0),
    missingMinutes: balances.reduce((total, balance) => total + Math.max(-balance, 0), 0),
    days: days.reverse(), // latest day first
  };
}
