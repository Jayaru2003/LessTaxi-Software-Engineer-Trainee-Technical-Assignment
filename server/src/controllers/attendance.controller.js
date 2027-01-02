import { env } from '../config/env.js';
import { AttendanceSession, SESSION_STATUS } from '../models/AttendanceSession.js';
import { ApiError } from '../utils/ApiError.js';
import { toWorkDate } from '../utils/dates.js';
import { getAttendanceHistory, totalMinutes } from '../utils/attendanceHistory.js';
import { dayOffReason, findHolidays } from '../utils/holidays.js';
import { requiredMinutesOn } from '../utils/requiredHours.js';

// The employee always comes from the login (req.user), never from the request itself.

export async function checkIn(req, res) {
  const now = new Date();
  try {
    const session = await AttendanceSession.create({
      employee: req.user._id,
      workDate: toWorkDate(now),
      checkInAt: now,
    });
    res.status(201).json({ session: session.toPublic() });
  } catch (error) {
    // The unique index refuses a second open session.
    if (error.code !== 11000) throw error;
    throw new ApiError(
      409,
      'ALREADY_CHECKED_IN',
      'You are already checked in. Check out before checking in again.',
    );
  }
}

export async function checkOut(req, res) {
  // One atomic step, so two simultaneous check-outs cannot both succeed.
  const session = await AttendanceSession.findOneAndUpdate(
    { employee: req.user._id, status: SESSION_STATUS.OPEN },
    { $set: { status: SESSION_STATUS.CLOSED, checkOutAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!session) {
    throw new ApiError(409, 'NOT_CHECKED_IN', 'You are not checked in. Check in first.');
  }
  res.json({ session: session.toPublic() });
}

export async function getToday(req, res) {
  const today = toWorkDate(new Date());
  const employee = req.user._id;
  const [sessions, openSession, holidays] = await Promise.all([
    AttendanceSession.find({ employee, workDate: today }).sort({ checkInAt: 1 }),
    // Looked up separately because it may have started before midnight.
    AttendanceSession.findOne({ employee, status: SESSION_STATUS.OPEN }),
    findHolidays(today),
  ]);
  const dayOff = dayOffReason(today, holidays);

  res.json({
    date: today,
    timeZone: env.businessTimeZone,
    openSession: openSession?.toPublic() ?? null,
    sessions: sessions.map((session) => session.toPublic()),
    workedMinutes: totalMinutes(sessions),
    dayOff,
    requiredMinutes: dayOff ? 0 : requiredMinutesOn(req.user, today),
  });
}

export async function getHistory(req, res) {
  res.json(await getAttendanceHistory(req.user, req.query));
}
