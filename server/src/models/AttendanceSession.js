import mongoose from 'mongoose';

export const SESSION_STATUS = Object.freeze({ OPEN: 'open', CLOSED: 'closed' });

// One change by an administrator, with the times it replaced.
// `previous` is missing when the administrator added the whole session.
const correctionSchema = new mongoose.Schema(
  {
    correctedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    correctedAt: { type: Date, required: true },
    reason: { type: String, required: true },
    previous: {
      type: new mongoose.Schema({ checkInAt: Date, checkOutAt: Date }, { _id: false }),
    },
  },
  { _id: false },
);

const attendanceSessionSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Day of the check-in in the business timezone, even if the session crosses midnight.
    workDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    checkInAt: { type: Date, required: true },
    checkOutAt: { type: Date },
    status: {
      type: String,
      enum: Object.values(SESSION_STATUS),
      default: SESSION_STATUS.OPEN,
      required: true,
    },
    corrections: [correctionSchema], // oldest first, never edited or removed
  },
  { timestamps: true },
);

attendanceSessionSchema.index({ employee: 1, workDate: 1 });

// Allows only one open session per employee, even when two check-ins arrive at once.
attendanceSessionSchema.index(
  { employee: 1 },
  { unique: true, partialFilterExpression: { status: SESSION_STATUS.OPEN } },
);

// Whole minutes, so that totals always equal the sum of the sessions shown.
// An open session counts as 0 until check-out.
attendanceSessionSchema.methods.workedMinutes = function workedMinutes() {
  if (!this.checkOutAt) return 0;
  return Math.floor((this.checkOutAt - this.checkInAt) / 60_000);
};

attendanceSessionSchema.methods.toPublic = function toPublic() {
  return {
    id: this.id,
    workDate: this.workDate,
    checkInAt: this.checkInAt,
    checkOutAt: this.checkOutAt ?? null,
    status: this.status,
    workedMinutes: this.workedMinutes(),
    // Employees see this too, so a change to their hours is never silent.
    correctionReason: this.corrections.at(-1)?.reason ?? null,
  };
};

export const AttendanceSession = mongoose.model('AttendanceSession', attendanceSessionSchema);
