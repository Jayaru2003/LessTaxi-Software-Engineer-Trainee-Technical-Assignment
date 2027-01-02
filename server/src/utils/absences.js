import { LeaveRequest, REQUEST_STATUS } from '../models/LeaveRequest.js';
import { nextDay, toWorkDate } from './dates.js';
import { dayOffReason } from './holidays.js';

// The working days in a period on which the employee never checked in, oldest first.
// A day is approved leave, or unapproved when no approved request covers it. Weekends
// and holidays are never counted. Today is not unapproved yet: it is not over.
export async function findAbsences({ employee, period, today, holidays, attendedDates }) {
  const periodStart = `${period}-01-01`.slice(0, 10);
  // Nobody is absent before the day after their account was created.
  const firstDay = nextDay(toWorkDate(employee.createdAt));
  const start = firstDay > periodStart ? firstDay : periodStart;
  if (start > today || !start.startsWith(period)) return [];

  const requests = await LeaveRequest.find({
    employee: employee._id,
    status: { $ne: REQUEST_STATUS.CANCELLED },
    endDate: { $gte: start },
    startDate: { $lte: `${period}-99` },
  }).sort({ _id: 1 });

  const absences = [];
  for (let date = start; date <= today && date.startsWith(period); date = nextDay(date)) {
    if (attendedDates.has(date) || dayOffReason(date, holidays) || wasInactive(employee, date)) {
      continue;
    }
    const covering = requests.filter(
      ({ startDate, endDate }) => startDate <= date && date <= endDate,
    );
    const isApproved = covering.some(({ status }) => status === REQUEST_STATUS.APPROVED);
    if (!isApproved && date === today) continue;
    absences.push({
      date,
      isApproved,
      // The latest request for this day, or null when nobody asked.
      requestStatus: isApproved ? REQUEST_STATUS.APPROVED : (covering.at(-1)?.status ?? null),
    });
  }
  return absences;
}

// The days of the deactivation and the reactivation count as inactive too.
function wasInactive({ isActive, inactivePeriods }, date) {
  // Deactivated before the app recorded when: better no absences than wrong ones.
  if (!isActive && !inactivePeriods.some(({ toDate }) => !toDate)) return true;
  return inactivePeriods.some(
    ({ fromDate, toDate }) => fromDate <= date && (!toDate || date <= toDate),
  );
}
