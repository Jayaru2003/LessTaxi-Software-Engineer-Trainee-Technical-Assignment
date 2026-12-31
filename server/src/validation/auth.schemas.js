import { z } from 'zod';

const MAX_PASSWORD_BYTES = 72; // bcrypt ignores anything beyond this

export const emailSchema = z
  .string('Enter an email address.')
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address.'));

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string('Enter your password.').min(1, 'Enter your password.'),
});

export const newPasswordSchema = z
  .string('Enter a new password.')
  .min(8, 'Use at least 8 characters.')
  .refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, 'This password is too long.')
  .refine(
    (value) => /[a-z]/i.test(value) && /\d/.test(value),
    'Include at least one letter and one number.',
  );

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string('Enter your current password.')
      .min(1, 'Enter your current password.'),
    newPassword: newPasswordSchema,
  })
  .refine((body) => body.newPassword !== body.currentPassword, {
    path: ['newPassword'],
    message: 'Choose a password that is different from the current one.',
  });
