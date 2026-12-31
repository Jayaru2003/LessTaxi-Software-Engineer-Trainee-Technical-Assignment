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
