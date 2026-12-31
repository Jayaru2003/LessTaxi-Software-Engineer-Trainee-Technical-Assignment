import { env } from '../config/env.js';
import { AttendanceSession, SESSION_STATUS } from '../models/AttendanceSession.js';
import { ApiError } from '../utils/ApiError.js';
import { toWorkDate } from '../utils/dates.js';

// The employee always comes from the login (req.user), never from the request itself.

function totalMinutes(sessions) {
  return sessions.reduce((total, session) => total + session.workedMinutes(), 0);
}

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
  const [sessions, openSession] = await Promise.all([
    AttendanceSession.find({ employee, workDate: today }).sort({ checkInAt: 1 }),
    // Looked up separately because it may have started before midnight.
    AttendanceSession.findOne({ employee, status: SESSION_STATUS.OPEN }),
  ]);

  res.json({
    date: today,
    timeZone: env.businessTimeZone,
    openSession: openSession?.toPublic() ?? null,
    sessions: sessions.map((session) => session.toPublic()),
    workedMinutes: totalMinutes(sessions),
  });
}

export async function getHistory(req, res) {
  const month = req.query.month ?? toWorkDate(new Date()).slice(0, 7);
  if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
    const message = 'Choose a month in the form YYYY-MM.';
    throw new ApiError(400, 'VALIDATION_ERROR', message, { month: message });
  }

  // Work dates are YYYY-MM-DD text, so they sort and compare in date order.
  const sessions = await AttendanceSession.find({
    employee: req.user._id,
    workDate: { $gte: `${month}-01`, $lte: `${month}-31` },
  }).sort({ checkInAt: 1 });

  const byDate = Map.groupBy(sessions, (session) => session.workDate);
  const days = [...byDate].map(([date, daySessions]) => ({
    date,
    workedMinutes: totalMinutes(daySessions),
    sessions: daySessions.map((session) => session.toPublic()),
  }));

  res.json({
    month,
    timeZone: env.businessTimeZone,
    workedMinutes: totalMinutes(sessions),
    days: days.reverse(), // latest day first
  });
}
