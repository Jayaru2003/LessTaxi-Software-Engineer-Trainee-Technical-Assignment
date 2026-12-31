import { z } from 'zod';

// Clock times in the business timezone, as sent by a datetime-local input.
function localTime(message) {
  return z.string(message).regex(/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}$/, message);
}

const checkInAt = localTime('Enter the check-in date and time.');
const checkOutAt = localTime('Enter the check-out date and time.');
const reason = z
  .string('Enter a reason.')
  .trim()
  .min(1, 'Enter a reason.')
  .max(200, 'Use at most 200 characters.');

export const correctSessionSchema = z.object({
  checkInAt,
  // May be empty while the session is still open.
  checkOutAt: z.literal('').or(checkOutAt),
  reason,
});

export const addSessionSchema = z.object({
  employeeId: z.string('Choose an employee.'),
  checkInAt,
  checkOutAt,
  reason,
});
