import mongoose from 'mongoose';

// "leave" covers one or more days, "off" is a single day off.
export const REQUEST_KINDS = Object.freeze({ LEAVE: 'leave', OFF: 'off' });

export const REQUEST_STATUS = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  DECLINED: 'declined',
  CANCELLED: 'cancelled', // by the employee, before a decision
});

// Requests that hold their dates: another one cannot overlap them.
export const HOLDING_STATUSES = [REQUEST_STATUS.PENDING, REQUEST_STATUS.APPROVED];

const dateField = { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ };

const leaveRequestSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    kind: { type: String, enum: Object.values(REQUEST_KINDS), required: true },
    // Both days are included. They are the same for a single day.
    startDate: dateField,
    endDate: dateField,
    reason: { type: String, required: true },
    status: {
      type: String,
      enum: Object.values(REQUEST_STATUS),
      default: REQUEST_STATUS.PENDING,
      required: true,
    },
    decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    decidedAt: { type: Date },
    decisionNote: { type: String },
    // True from a decision until the employee has opened their messages or requests.
    isDecisionUnread: { type: Boolean, default: false },
  },
  { timestamps: true },
);

leaveRequestSchema.index({ status: 1, startDate: 1 });

// Stops a double click from sending the same request twice.
leaveRequestSchema.index(
  { employee: 1, startDate: 1 },
  { unique: true, partialFilterExpression: { status: { $in: HOLDING_STATUSES } } },
);

// Populate `decidedBy` first to include the administrator's name.
leaveRequestSchema.methods.toPublic = function toPublic() {
  return {
    id: this.id,
    kind: this.kind,
    startDate: this.startDate,
    endDate: this.endDate,
    reason: this.reason,
    status: this.status,
    decidedBy: this.decidedBy?.fullName ?? null,
    decidedAt: this.decidedAt ?? null,
    decisionNote: this.decisionNote || null,
    createdAt: this.createdAt,
  };
};

export const LeaveRequest = mongoose.model('LeaveRequest', leaveRequestSchema);
