import mongoose from 'mongoose';
import { AttendanceSession, SESSION_STATUS } from '../models/AttendanceSession.js';
import { nextEmployeeId } from '../models/Counter.js';
import { ROLES, User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { toWorkDate } from '../utils/dates.js';
import { generateTemporaryPassword, hashPassword } from '../utils/password.js';
import {
  requiredHoursSummary,
  requiredHoursUpdate,
  requiredMinutesOn,
} from '../utils/requiredHours.js';

const MAX_SEARCH_LENGTH = 100;
const SEARCH_FIELDS = ['employeeId', 'fullName', 'email', 'phone', 'department', 'designation'];

// Every query includes the role, so these routes can never touch an administrator.
function employeeFilter(id) {
  if (!mongoose.isValidObjectId(id)) throw employeeNotFound();
  return { _id: id, role: ROLES.EMPLOYEE };
}

function employeeNotFound() {
  return new ApiError(404, 'EMPLOYEE_NOT_FOUND', 'This employee does not exist.');
}

function employeeDeactivated() {
  return new ApiError(
    409,
    'EMPLOYEE_DEACTIVATED',
    'Reactivate this employee before making them an administrator.',
  );
}

function emailTaken() {
  const message = 'Another account already uses this email.';
  return new ApiError(409, 'EMAIL_TAKEN', message, { email: message });
}

// The unique index has the final say when two requests use the same email at once.
function translateDuplicateEmail(error) {
  return error.code === 11000 && error.keyPattern?.email ? emailTaken() : error;
}

async function updateEmployee(id, update, options = {}) {
  const employee = await User.findOneAndUpdate(employeeFilter(id), update, {
    returnDocument: 'after',
    runValidators: true,
    ...options,
  });
  if (!employee) throw employeeNotFound();
  return employee;
}

export async function findEmployee(id) {
  const employee = await User.findOne(employeeFilter(id));
  if (!employee) throw employeeNotFound();
  return employee;
}

export async function listEmployees(req, res) {
  const filter = { role: ROLES.EMPLOYEE };

  const { search } = req.query;
  if (typeof search === 'string' && search.trim()) {
    // Escaped, so characters such as "." and "(" are matched literally.
    const text = search.trim().slice(0, MAX_SEARCH_LENGTH);
    const pattern = new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = SEARCH_FIELDS.map((field) => ({ [field]: pattern }));
  }

  const employees = await User.find(filter).sort({ employeeId: 1 });
  res.json({ employees: employees.map((employee) => employee.toPublic()) });
}

export async function createEmployee(req, res) {
  // Checked first so that an ordinary duplicate does not use up an employee ID.
  if (await User.exists({ email: req.body.email })) throw emailTaken();

  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);
  let employee;
  try {
    employee = await User.create({
      ...req.body,
      employeeId: await nextEmployeeId(),
      role: ROLES.EMPLOYEE,
      passwordHash,
      mustChangePassword: true,
    });
  } catch (error) {
    throw translateDuplicateEmail(error);
  }

  // The only time this password can be seen: just its hash is stored.
  res.status(201).json({ employee: employee.toPublic(), temporaryPassword });
}

export async function getEmployee(req, res) {
  const employee = await findEmployee(req.params.id);
  res.json({
    employee: employee.toPublic(),
    requiredHours: requiredHoursSummary(employee, toWorkDate(new Date())),
  });
}

export async function editEmployee(req, res) {
  try {
    const employee = await updateEmployee(req.params.id, { $set: req.body });
    res.json({ employee: employee.toPublic() });
  } catch (error) {
    throw translateDuplicateEmail(error);
  }
}

export async function setRequiredHours(req, res) {
  const employee = await updateEmployee(req.params.id, requiredHoursUpdate(req.body), {
    updatePipeline: true,
  });
  res.json({ requiredHours: requiredHoursSummary(employee, toWorkDate(new Date())) });
}

// What every employee is required to work today, most common first.
export async function getAllRequiredHours(req, res) {
  const today = toWorkDate(new Date());
  const employees = await User.find({ role: ROLES.EMPLOYEE });
  const byMinutes = Map.groupBy(employees, (employee) => requiredMinutesOn(employee, today));
  const groups = [...byMinutes].map(([minutesPerDay, group]) => ({
    minutesPerDay,
    employees: group.length,
  }));
  groups.sort((a, b) => b.employees - a.employees || b.minutesPerDay - a.minutesPerDay);
  res.json({ today, employees: employees.length, groups });
}

// Includes deactivated employees, so their hours are right if they come back.
export async function setAllRequiredHours(req, res) {
  const { matchedCount } = await User.updateMany(
    { role: ROLES.EMPLOYEE },
    requiredHoursUpdate(req.body),
    { updatePipeline: true },
  );
  res.json({ employees: matchedCount });
}

export async function setEmployeeStatus(req, res) {
  const { isActive } = req.body;
  const today = toWorkDate(new Date());
  const periods = { $ifNull: ['$inactivePeriods', []] };
  const update = isActive
    ? {
        isActive,
        // Ends the open period. Periods that have ended keep their own date.
        inactivePeriods: {
          $map: { input: periods, in: { $mergeObjects: [{ toDate: today }, '$$this'] } },
        },
      }
    : {
        isActive,
        // Deactivating twice does not start a second period.
        inactivePeriods: {
          $cond: ['$isActive', { $concatArrays: [periods, [{ fromDate: today }]] }, periods],
        },
        // Without this, logins from before the deactivation would work again on reactivation.
        tokenVersion: { $add: [{ $ifNull: ['$tokenVersion', 0] }, 1] },
      };

  const employee = await updateEmployee(req.params.id, [{ $set: update }], {
    updatePipeline: true,
  });
  res.json({ employee: employee.toPublic() });
}

// Cannot be undone here: once promoted, these routes no longer find the account.
export async function promoteEmployee(req, res) {
  const employee = await findEmployee(req.params.id);
  // Nobody could reactivate the account or check it out after the promotion.
  if (!employee.isActive) throw employeeDeactivated();
  if (await AttendanceSession.exists({ employee: employee._id, status: SESSION_STATUS.OPEN })) {
    throw new ApiError(
      409,
      'EMPLOYEE_CHECKED_IN',
      'This employee is checked in. They must check out before becoming an administrator.',
    );
  }

  // Matching isActive again covers a deactivation made in the meantime.
  const promoted = await User.findOneAndUpdate(
    { ...employeeFilter(req.params.id), isActive: true },
    { $set: { role: ROLES.ADMIN } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!promoted) throw employeeDeactivated();
  res.json({ user: promoted.toPublic() });
}

export async function resetEmployeePassword(req, res) {
  const temporaryPassword = generateTemporaryPassword();
  const employee = await updateEmployee(req.params.id, {
    $set: { passwordHash: await hashPassword(temporaryPassword), mustChangePassword: true },
    $inc: { tokenVersion: 1 }, // log the employee out everywhere
  });
  res.json({ employee: employee.toPublic(), temporaryPassword });
}
