import { env } from '../config/env.js';
import { Holiday } from '../models/Holiday.js';
import { HOLDING_STATUSES, LeaveRequest } from '../models/LeaveRequest.js';
import { ROLES } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { toWorkDate } from '../utils/dates.js';
import { findHolidays, isBuiltIn } from '../utils/holidays.js';
import { hasHolidayList } from '../utils/sriLankanHolidays.js';

const MONTH_MESSAGE = 'Choose a month in the form YYYY-MM.';

// One month of holidays, festivals and leave. Employees only see their own leave.
export async function getCalendar(req, res) {
  const today = toWorkDate(new Date());
  const { month = today.slice(0, 7) } = req.query;
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    throw new ApiError(400, 'VALIDATION_ERROR', MONTH_MESSAGE, { month: MONTH_MESSAGE });
  }

  const isAdmin = req.user.role === ROLES.ADMIN;
  const [holidays, requests] = await Promise.all([
    findHolidays(month),
    LeaveRequest.find({
      ...(!isAdmin && { employee: req.user._id }),
      status: { $in: HOLDING_STATUSES },
      startDate: { $lte: `${month}-99` },
      endDate: { $gte: month },
    })
      .sort({ startDate: 1, _id: 1 })
      .populate({ path: 'employee', match: { role: ROLES.EMPLOYEE } }),
  ]);

  res.json({
    month,
    today,
    timeZone: env.businessTimeZone,
    hasHolidayList: hasHolidayList(month.slice(0, 4)),
    holidays,
    leave: requests
      // Someone who became an administrator is no longer managed here.
      .filter(({ employee }) => employee)
      .map(({ id, kind, status, startDate, endDate, employee }) => ({
        id,
        kind,
        status,
        startDate,
        endDate,
        employeeName: employee.fullName,
      })),
  });
}

async function isInCalendar({ date, name }) {
  return (await findHolidays(date)).some((holiday) => holiday.name === name);
}

export async function addHoliday(req, res) {
  const { date, name, kind } = req.body;
  if (await isInCalendar(req.body)) {
    const message = 'The calendar already has this on that day.';
    throw new ApiError(409, 'HOLIDAY_EXISTS', message, { name: message });
  }
  // Also brings back a built-in holiday that was removed.
  await Holiday.updateOne({ date, name }, { $set: { kind, isRemoved: false } }, { upsert: true });
  res.status(201).json({ holiday: { date, name, kind } });
}

export async function removeHoliday(req, res) {
  const { date, name } = req.query;
  if (typeof date !== 'string' || typeof name !== 'string' || !(await isInCalendar({ date, name }))) {
    throw new ApiError(404, 'HOLIDAY_NOT_FOUND', 'This is no longer in the calendar.');
  }
  if (isBuiltIn({ date, name })) {
    await Holiday.updateOne({ date, name }, { $set: { isRemoved: true } }, { upsert: true });
  } else {
    await Holiday.deleteOne({ date, name });
  }
  res.status(204).end();
}
