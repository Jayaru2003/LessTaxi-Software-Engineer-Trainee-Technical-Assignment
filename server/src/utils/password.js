import { randomInt } from 'node:crypto';
import bcrypt from 'bcrypt';

const COST = 12;

// Compared against when an email is unknown, so that login takes the same time
// either way and does not reveal which emails have accounts.
const DUMMY_HASH = bcrypt.hashSync('no account has this password', COST);

// Leaves out characters that are easy to confuse, such as O and 0, or l and 1.
const TEMPORARY_CHARACTERS = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
const TEMPORARY_LENGTH = 12;

export function generateTemporaryPassword() {
  return Array.from(
    { length: TEMPORARY_LENGTH },
    () => TEMPORARY_CHARACTERS[randomInt(TEMPORARY_CHARACTERS.length)],
  ).join('');
}

export function hashPassword(password) {
  return bcrypt.hash(password, COST);
}

export function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash ?? DUMMY_HASH);
}
