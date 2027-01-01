import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { LeaveRequest, REQUEST_STATUS } from '../models/LeaveRequest.js';
import { Message } from '../models/Message.js';
import { ROLES, User } from '../models/User.js';
import { invalidField } from '../utils/ApiError.js';
import { findEmployee } from './employee.controller.js';

const PAGE_SIZE = 50;

// The routes make sure that an employee can only reach their own conversation.

// Every conversation with at least one message, latest first.
export async function listConversations(req, res) {
  const summaries = await Message.aggregate([
    { $sort: { _id: -1 } },
    {
      $group: {
        _id: '$employee',
        lastId: { $first: '$_id' },
        text: { $first: '$text' },
        fromAdmin: { $first: '$fromAdmin' },
        createdAt: { $first: '$createdAt' },
        unread: {
          $sum: { $cond: [{ $and: [{ $not: '$fromAdmin' }, { $not: '$isRead' }] }, 1, 0] },
        },
      },
    },
    { $sort: { lastId: -1 } },
  ]);
  const employees = await User.find({
    _id: { $in: summaries.map(({ _id }) => _id) },
    role: ROLES.EMPLOYEE,
  });
  const byId = new Map(employees.map((employee) => [employee.id, employee]));

  res.json({
    timeZone: env.businessTimeZone,
    conversations: summaries
      .filter(({ _id }) => byId.has(String(_id)))
      .map(({ _id, text, fromAdmin, createdAt, unread }) => ({
        employee: byId.get(String(_id)).toPublic(),
        lastMessage: { text, fromAdmin, createdAt },
        unread,
      })),
  });
}

// The numbers shown in the navigation.
export async function getUnread(req, res) {
  if (req.user.role === ROLES.EMPLOYEE) {
    const employee = req.user._id;
    const [messages, requests] = await Promise.all([
      Message.countDocuments({ employee, fromAdmin: true, isRead: false }),
      LeaveRequest.countDocuments({ employee, isDecisionUnread: true }),
    ]);
    res.json({ messages, requests });
    return;
  }

  const employee = { $in: await User.distinct('_id', { role: ROLES.EMPLOYEE }) };
  const [messages, requests] = await Promise.all([
    Message.countDocuments({ employee, fromAdmin: false, isRead: false }),
    LeaveRequest.countDocuments({ employee, status: REQUEST_STATUS.PENDING }),
  ]);
  res.json({ messages, requests });
}

// The latest messages, or those before the message in ?before=, oldest first.
// Requests are always complete, since an old one may have a new decision.
export async function getConversation(req, res) {
  const employee = await findEmployee(req.params.id);
  const { before } = req.query;
  if (before !== undefined && !mongoose.isValidObjectId(before)) {
    throw invalidField('before', 'This message does not exist.');
  }

  const [messages, requests] = await Promise.all([
    Message.find({ employee: employee._id, ...(before && { _id: { $lt: before } }) })
      .sort({ _id: -1 })
      .limit(PAGE_SIZE + 1) // one more, to know whether there are earlier ones
      .populate('sender', 'fullName'),
    LeaveRequest.find({ employee: employee._id })
      .sort({ _id: 1 })
      .populate('decidedBy', 'fullName'),
  ]);

  res.json({
    timeZone: env.businessTimeZone,
    employee: employee.toPublic(),
    hasEarlier: messages.length > PAGE_SIZE,
    messages: messages
      .slice(0, PAGE_SIZE)
      .reverse()
      .map((message) => message.toPublic()),
    requests: requests.map((request) => request.toPublic()),
  });
}

export async function sendMessage(req, res) {
  const employee = await findEmployee(req.params.id);
  const message = await Message.create({
    employee: employee._id,
    sender: req.user._id,
    fromAdmin: req.user.role === ROLES.ADMIN,
    text: req.body.text,
  });
  await message.populate('sender', 'fullName');
  res.status(201).json({ message: message.toPublic() });
}

// Marks what the other side wrote as read.
export async function markRead(req, res) {
  const employee = await findEmployee(req.params.id);
  const isAdmin = req.user.role === ROLES.ADMIN;
  await Message.updateMany(
    { employee: employee._id, fromAdmin: !isAdmin, isRead: false },
    { $set: { isRead: true } },
  );
  if (!isAdmin) {
    // Decisions are shown in the conversation as well.
    await LeaveRequest.updateMany(
      { employee: employee._id, isDecisionUnread: true },
      { $set: { isDecisionUnread: false } },
    );
  }
  res.status(204).end();
}
