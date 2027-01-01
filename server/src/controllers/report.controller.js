import { ApiError } from '../utils/ApiError.js';
import { getAttendanceHistory } from '../utils/attendanceHistory.js';
import { findEmployee } from './employee.controller.js';

export async function getAttendanceReport(req, res) {
  const { employeeId } = req.query;
  if (typeof employeeId !== 'string' || !employeeId) {
    const message = 'Choose an employee.';
    throw new ApiError(400, 'VALIDATION_ERROR', message, { employeeId: message });
  }

  // Deactivated employees are included: their records are kept.
  const employee = await findEmployee(employeeId);
  const attendance = await getAttendanceHistory(employee, req.query);
  res.json({ employee: employee.toPublic(), ...attendance });
}
