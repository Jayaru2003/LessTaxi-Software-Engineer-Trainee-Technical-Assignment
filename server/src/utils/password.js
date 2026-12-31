import bcrypt from 'bcrypt';

const COST = 12;

// Compared against when an email is unknown, so that login takes the same time
// either way and does not reveal which emails have accounts.
const DUMMY_HASH = bcrypt.hashSync('no account has this password', COST);

export function hashPassword(password) {
  return bcrypt.hash(password, COST);
}

export function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash ?? DUMMY_HASH);
}
