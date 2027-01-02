import mongoose from 'mongoose';

export const ROLES = Object.freeze({ ADMIN: 'admin', EMPLOYEE: 'employee' });

const userSchema = new mongoose.Schema(
  {
    // Only employees have an ID such as EMP-0001. "sparse" lets admins leave it out.
    employeeId: { type: String, unique: true, sparse: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    department: { type: String, trim: true },
    designation: { type: String, trim: true },

    // Hours expected per day, oldest first. Each entry applies from its date until
    // the next one, so a change never alters the reports of earlier days.
    requiredHours: [
      new mongoose.Schema(
        {
          fromDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
          minutesPerDay: { type: Number, required: true },
        },
        { _id: false },
      ),
    ],

    // Set while the employee has a photo. The image itself is an EmployeePhoto.
    photoUpdatedAt: { type: Date },

    // Left out of query results unless a query asks for it with select('+passwordHash').
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: Object.values(ROLES), required: true },
    isActive: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: false },
    // When the account was deactivated, so that those days are not counted as absent.
    // The last one has no `toDate` while the account is deactivated.
    inactivePeriods: [
      new mongoose.Schema(
        { fromDate: { type: String, required: true }, toDate: { type: String } },
        { _id: false },
      ),
    ],

    // Stored in each login token. Increasing it makes all older tokens invalid.
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// The only user fields the API sends to the browser.
userSchema.methods.toPublic = function toPublic() {
  return {
    id: this.id,
    employeeId: this.employeeId,
    fullName: this.fullName,
    email: this.email,
    phone: this.phone,
    department: this.department,
    designation: this.designation,
    role: this.role,
    isActive: this.isActive,
    mustChangePassword: this.mustChangePassword,
    // Changes with every upload, so browsers never show an old photo. Null without one.
    photoVersion: this.photoUpdatedAt?.getTime() ?? null,
  };
};

export const User = mongoose.model('User', userSchema);
