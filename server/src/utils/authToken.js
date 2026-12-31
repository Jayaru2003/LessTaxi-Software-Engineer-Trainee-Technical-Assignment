import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const COOKIE_NAME = 'token';
const LIFETIME_SECONDS = 8 * 60 * 60;

const cookieOptions = {
  httpOnly: true, // page scripts cannot read the token
  sameSite: 'lax', // other sites cannot send it with their POST requests
  secure: env.isProduction, // HTTPS only once deployed
  path: '/',
};

export function setAuthCookie(res, user) {
  const token = jwt.sign({ version: user.tokenVersion }, env.jwtSecret, {
    subject: user.id,
    expiresIn: LIFETIME_SECONDS,
  });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: LIFETIME_SECONDS * 1000 });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}

// Returns the token's contents, or null if it is missing, altered or expired.
export function readAuthToken(token) {
  try {
    return jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}
