import mongoose from 'mongoose';

// Nobody has to work on a holiday. A festival is only shown in the calendar.
export const HOLIDAY_KINDS = Object.freeze({ HOLIDAY: 'holiday', FESTIVAL: 'festival' });

// A change by an administrator to the built-in list of Sri Lankan holidays.
const holidaySchema = new mongoose.Schema(
  {
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    name: { type: String, required: true },
    kind: {
      type: String,
      enum: Object.values(HOLIDAY_KINDS),
      default: HOLIDAY_KINDS.HOLIDAY,
      required: true,
    },
    // Hides a built-in holiday with the same date and name.
    isRemoved: { type: Boolean, default: false },
  },
  { timestamps: true },
);

holidaySchema.index({ date: 1, name: 1 }, { unique: true });

export const Holiday = mongoose.model('Holiday', holidaySchema);
