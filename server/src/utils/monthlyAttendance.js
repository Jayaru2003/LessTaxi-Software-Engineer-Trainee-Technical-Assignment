import { env } from '../config/env.js';
import { AttendanceSession } from '../models/AttendanceSession.js';
import { ApiError } from './ApiError.js';
import { toWorkDate } from './dates.js';

export function totalMinutes(sessions) {
  return sessions.reduce((total, session) => total + session.workedMinutes(), 0);
}

// One employee's month, grouped by day. Used for both the employee's own history
// and the administrator's report, so the two always show the same totals.
// `month` comes straight from the query string and defaults to the current month.
export async function getMonthlyAttendance(employee, month) {
  const currentMonth = toWorkDate(new Date()).slice(0, 7);
  month ??= currentMonth;
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    const message = 'Choose a month in the form YYYY-MM.';
    throw new ApiError(400, 'VALIDATION_ERROR', message, { month: message });
  }

  // Work dates are YYYY-MM-DD text, so they sort and compare in date order.
  const sessions = await AttendanceSession.find({
    employee,
    workDate: { $gte: `${month}-01`, $lte: `${month}-31` },
  }).sort({ checkInAt: 1 });

  const byDate = Map.groupBy(sessions, (session) => session.workDate);
  const days = [...byDate].map(([date, daySessions]) => ({
    date,
    workedMinutes: totalMinutes(daySessions),
    sessions: daySessions.map((session) => session.toPublic()),
  }));

  return {
    month,
    currentMonth,
    timeZone: env.businessTimeZone,
    workedMinutes: totalMinutes(sessions),
    days: days.reverse(), // latest day first
  };
}
