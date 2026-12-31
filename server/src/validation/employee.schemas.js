import { z } from 'zod';
import { emailSchema } from './auth.schemas.js';

function requiredText(message) {
  return z.string(message).trim().min(1, message).max(100, 'Use at most 100 characters.');
}

export const createEmployeeSchema = z.object({
  fullName: requiredText('Enter the full name.'),
  email: emailSchema,
  phone: z
    .string('Enter a phone number.')
    .trim()
    .min(1, 'Enter a phone number.')
    .regex(/^\+?[\d\s()-]{7,20}$/, 'Enter a valid phone number, such as 077 123 4567.'),
  department: requiredText('Enter the department.'),
  designation: requiredText('Enter the designation.'),
});

// Edits may send only the fields that change. Anything else, such as `role`, is dropped.
export const updateEmployeeSchema = createEmployeeSchema.partial();

export const employeeStatusSchema = z.object({
  isActive: z.boolean('Choose whether the account is active.'),
});

const HOURS_MESSAGE = 'Enter between 0.25 and 24 hours, in steps of 0.25.';
const DATE_MESSAGE = 'Enter the date from which this applies.';

export const requiredHoursSchema = z.object({
  // Quarter hours, so that the value is always a whole number of minutes.
  hoursPerDay: z
    .number(HOURS_MESSAGE)
    .min(0.25, HOURS_MESSAGE)
    .max(24, HOURS_MESSAGE)
    .multipleOf(0.25, HOURS_MESSAGE),
  fromDate: z.iso.date(DATE_MESSAGE).startsWith('20', DATE_MESSAGE),
});
