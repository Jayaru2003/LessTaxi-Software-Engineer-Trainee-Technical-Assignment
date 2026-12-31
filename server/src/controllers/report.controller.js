import { ApiError } from '../utils/ApiError.js';
import { getMonthlyAttendance } from '../utils/monthlyAttendance.js';
import { findEmployee } from './employee.controller.js';

export async function getAttendanceReport(req, res) {
  const { employeeId, month } = req.query;
  if (typeof employeeId !== 'string' || !employeeId) {
    const message = 'Choose an employee.';
    throw new ApiError(400, 'VALIDATION_ERROR', message, { employeeId: message });
  }

  // Deactivated employees are included: their records are kept.
  const employee = await findEmployee(employeeId);
  const attendance = await getMonthlyAttendance(employee._id, month);
  res.json({ employee: employee.toPublic(), ...attendance });
}
