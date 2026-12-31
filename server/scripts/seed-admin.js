// Creates the first administrator from the SEED_ADMIN_* variables.
// Safe to run again: an existing account is left unchanged.
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { ROLES, User } from '../src/models/User.js';
import { hashPassword } from '../src/utils/password.js';
import { loginSchema, newPasswordSchema } from '../src/validation/auth.schemas.js';

async function seedAdmin() {
  const { env } = await import('../src/config/env.js');

  const email = loginSchema.shape.email.safeParse(process.env.SEED_ADMIN_EMAIL);
  const password = newPasswordSchema.safeParse(process.env.SEED_ADMIN_PASSWORD);
  if (!email.success) throw new Error('SEED_ADMIN_EMAIL is missing or not a valid email.');
  if (!password.success) {
    throw new Error(`SEED_ADMIN_PASSWORD: ${password.error.issues[0].message}`);
  }

  await connectDatabase(env.mongoUri);
  if (await User.exists({ email: email.data })) {
    console.log(`${email.data} already exists. Nothing was changed.`);
    return;
  }

  await User.create({
    fullName: process.env.SEED_ADMIN_NAME || 'Administrator',
    email: email.data,
    passwordHash: await hashPassword(password.data),
    role: ROLES.ADMIN,
  });
  console.log(`Created administrator ${email.data}`);
}

try {
  await seedAdmin();
} catch (error) {
  console.error(`Could not create the administrator: ${error.message}`);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
