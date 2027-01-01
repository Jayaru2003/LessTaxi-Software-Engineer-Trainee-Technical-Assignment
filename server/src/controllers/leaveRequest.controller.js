import mongoose from 'mongoose';
import { env } from '../config/env.js';
import {
  HOLDING_STATUSES,
  LeaveRequest,
  REQUEST_KINDS,
  REQUEST_STATUS,
} from '../models/LeaveRequest.js';
import { ROLES } from '../models/User.js';
import { ApiError, invalidField } from '../utils/ApiError.js';
import { toWorkDate } from '../utils/dates.js';
import { findEmployee } from './employee.controller.js';

const MAX_DAYS = 90;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function requestOverlap() {
  return new ApiError(
    409,
    'REQUEST_OVERLAP',
    'You already have a pending or approved request for some of these days.',
  );
}

function requestChanged() {
  return new ApiError(
    409,
    'REQUEST_CHANGED',
    'This request was already decided or cancelled. Reload the page to see it.',
  );
}

function checkId(id) {
  if (!mongoose.isValidObjectId(id)) throw requestNotFound();
}

function requestNotFound() {
  return new ApiError(404, 'REQUEST_NOT_FOUND', 'This request does not exist.');
}

// The employee always comes from the login, never from the request itself.
export async function createRequest(req, res) {
  const { kind, startDate, reason } = req.body;
  const endDate = kind === REQUEST_KINDS.OFF ? startDate : req.body.endDate;
  if (startDate < toWorkDate(new Date())) {
    throw invalidField('startDate', 'This day is in the past.');
  }
  if (endDate < startDate) {
    throw invalidField('endDate', 'The last day cannot be before the first day.');
  }
  if ((Date.parse(endDate) - Date.parse(startDate)) / MS_PER_DAY + 1 > MAX_DAYS) {
    throw invalidField('endDate', `A request can cover at most ${MAX_DAYS} days.`);
  }

  const employee = req.user._id;
  const overlapping = await LeaveRequest.exists({
    employee,
    status: { $in: HOLDING_STATUSES },
    startDate: { $lte: endDate },
    endDate: { $gte: startDate },
  });
  if (overlapping) throw requestOverlap();

  try {
    const request = await LeaveRequest.create({ employee, kind, startDate, endDate, reason });
    res.status(201).json({ request: request.toPublic() });
  } catch (error) {
    throw error.code === 11000 ? requestOverlap() : error;
  }
}

export async function listOwnRequests(req, res) {
  const requests = await LeaveRequest.find({ employee: req.user._id })
    .sort({ _id: -1 })
    .populate('decidedBy', 'fullName');
  res.json({
    today: toWorkDate(new Date()),
    timeZone: env.businessTimeZone,
    requests: requests.map((request) => request.toPublic()),
  });
}

export async function markDecisionsRead(req, res) {
  await LeaveRequest.updateMany(
    { employee: req.user._id, isDecisionUnread: true },
    { $set: { isDecisionUnread: false } },
  );
  res.status(204).end();
}

export async function cancelRequest(req, res) {
  checkId(req.params.id);
  const own = { _id: req.params.id, employee: req.user._id };
  const request = await LeaveRequest.findOneAndUpdate(
    { ...own, status: REQUEST_STATUS.PENDING },
    { $set: { status: REQUEST_STATUS.CANCELLED } },
    { returnDocument: 'after' },
  );
  if (!request) throw (await LeaveRequest.exists(own)) ? requestChanged() : requestNotFound();
  res.json({ request: request.toPublic() });
}

// For administrators. Without a valid ?status= it returns every request.
export async function listRequests(req, res) {
  const { status } = req.query;
  const filter = Object.values(REQUEST_STATUS).includes(status) ? { status } : {};
  const requests = await LeaveRequest.find(filter)
    .sort({ _id: -1 })
    .populate('decidedBy', 'fullName')
    .populate({ path: 'employee', match: { role: ROLES.EMPLOYEE } });
  res.json({
    timeZone: env.businessTimeZone,
    requests: requests
      // Someone who became an administrator is no longer managed here.
      .filter((request) => request.employee)
      .map((request) => ({ ...request.toPublic(), employee: request.employee.toPublic() })),
  });
}

// Decides a pending request. An approval can still be withdrawn by declining it.
export async function decideRequest(req, res) {
  checkId(req.params.id);
  const current = await LeaveRequest.findById(req.params.id);
  if (!current) throw requestNotFound();
  await findEmployee(current.employee);

  const { status, note } = req.body;
  const from =
    status === REQUEST_STATUS.DECLINED ? HOLDING_STATUSES : [REQUEST_STATUS.PENDING];
  // One atomic step, so two administrators cannot both decide.
  const request = await LeaveRequest.findOneAndUpdate(
    { _id: current._id, status: { $in: from } },
    {
      $set: {
        status,
        decisionNote: note,
        decidedBy: req.user._id,
        decidedAt: new Date(),
        isDecisionUnread: true,
      },
    },
    { returnDocument: 'after' },
  ).populate('decidedBy', 'fullName');
  if (!request) throw requestChanged();
  res.json({ request: request.toPublic() });
}
