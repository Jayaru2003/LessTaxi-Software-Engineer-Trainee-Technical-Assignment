import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { AttendanceSession, SESSION_STATUS } from '../models/AttendanceSession.js';
import { ApiError } from '../utils/ApiError.js';
import { fromLocalTime, toLocalTime, toWorkDate } from '../utils/dates.js';
import { findEmployee } from './employee.controller.js';

// Corrections by administrators. Employees can only check in and out.

const MAX_SESSION_MS = 24 * 60 * 60 * 1000;

function invalidField(field, message) {
  return new ApiError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', {
    [field]: message,
  });
}

async function findSession(id) {
  const session =
    mongoose.isValidObjectId(id) &&
    (await AttendanceSession.findById(id).populate('corrections.correctedBy', 'fullName'));
  if (!session) {
    throw new ApiError(404, 'SESSION_NOT_FOUND', 'This session does not exist.');
  }
  return session;
}

// Forms work in whole minutes. An unchanged minute keeps its recorded seconds.
function readTime(field, localTime, recorded) {
  if (recorded && toLocalTime(recorded) === localTime) return recorded;
  const time = fromLocalTime(localTime);
  if (!time) throw invalidField(field, 'This date and time does not exist.');
  if (time > new Date()) throw invalidField(field, 'This time is in the future.');
  return time;
}

// `checkOutAt` is null for a session that stays open.
async function checkTimes({ checkInAt, checkOutAt, employee, sessionId }) {
  if (checkOutAt && checkOutAt <= checkInAt) {
    throw invalidField('checkOutAt', 'Check-out must be later than check-in.');
  }
  if (checkOutAt && checkOutAt - checkInAt > MAX_SESSION_MS) {
    throw invalidField('checkOutAt', 'A session can last at most 24 hours. Check the dates.');
  }

  const overlapping = await AttendanceSession.findOne({
    employee,
    _id: { $ne: sessionId },
    ...(checkOutAt && { checkInAt: { $lt: checkOutAt } }),
    $or: [{ checkOutAt: { $gt: checkInAt } }, { status: SESSION_STATUS.OPEN }],
  });
  if (overlapping) {
    const start = toLocalTime(overlapping.checkInAt).replace('T', ' ');
    throw new ApiError(
      409,
      'SESSION_OVERLAP',
      `These times overlap another session of this employee, which started ${start}.`,
    );
  }
}

export async function getSession(req, res) {
  const session = await findSession(req.params.id);
  const employee = await findEmployee(session.employee);
  res.json({
    timeZone: env.businessTimeZone,
    employee: employee.toPublic(),
    session: session.toPublic(),
    corrections: session.corrections.map((correction) => ({
      correctedBy: correction.correctedBy?.fullName ?? null,
      correctedAt: correction.correctedAt,
      reason: correction.reason,
      previous: correction.previous
        ? {
            checkInAt: correction.previous.checkInAt,
            checkOutAt: correction.previous.checkOutAt ?? null,
          }
        : null,
    })),
  });
}

export async function correctSession(req, res) {
  const session = await findSession(req.params.id);
  const isOpen = session.status === SESSION_STATUS.OPEN;
  if (!req.body.checkOutAt && !isOpen) {
    throw invalidField('checkOutAt', 'Enter the check-out date and time.');
  }

  const checkInAt = readTime('checkInAt', req.body.checkInAt, session.checkInAt);
  const checkOutAt = req.body.checkOutAt
    ? readTime('checkOutAt', req.body.checkOutAt, session.checkOutAt)
    : null;
  if (
    checkInAt.getTime() === session.checkInAt.getTime() &&
    checkOutAt?.getTime() === session.checkOutAt?.getTime()
  ) {
    throw new ApiError(400, 'NOTHING_CHANGED', 'Change at least one of the times.');
  }
  await checkTimes({
    checkInAt,
    checkOutAt,
    employee: session.employee,
    sessionId: session._id,
  });

  // Matching the old times means that a check-out or another correction made in
  // the meantime is never overwritten without being seen.
  const corrected = await AttendanceSession.findOneAndUpdate(
    {
      _id: session._id,
      status: session.status,
      checkInAt: session.checkInAt,
      checkOutAt: session.checkOutAt ?? null,
    },
    {
      $set: {
        checkInAt,
        workDate: toWorkDate(checkInAt),
        ...(checkOutAt && { checkOutAt, status: SESSION_STATUS.CLOSED }),
      },
      $push: {
        corrections: {
          correctedBy: req.user._id,
          correctedAt: new Date(),
          reason: req.body.reason,
          previous: { checkInAt: session.checkInAt, checkOutAt: session.checkOutAt },
        },
      },
    },
    { returnDocument: 'after', runValidators: true },
  );
  if (!corrected) {
    throw new ApiError(
      409,
      'SESSION_CHANGED',
      'This session was changed while you were editing it. Reload the page and try again.',
    );
  }
  res.json({ session: corrected.toPublic() });
}

// For a day on which the employee never checked in.
export async function addSession(req, res) {
  const employee = await findEmployee(req.body.employeeId);
  const checkInAt = readTime('checkInAt', req.body.checkInAt);
  const checkOutAt = readTime('checkOutAt', req.body.checkOutAt);
  await checkTimes({ checkInAt, checkOutAt, employee: employee._id });

  const session = await AttendanceSession.create({
    employee: employee._id,
    workDate: toWorkDate(checkInAt),
    checkInAt,
    checkOutAt,
    status: SESSION_STATUS.CLOSED,
    corrections: [
      { correctedBy: req.user._id, correctedAt: new Date(), reason: req.body.reason },
    ],
  });
  res.status(201).json({ session: session.toPublic() });
}
