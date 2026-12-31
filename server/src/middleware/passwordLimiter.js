import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { ApiError } from '../utils/ApiError.js';

// Allows 10 wrong passwords per key every 15 minutes. Successful requests do not count.
function createPasswordLimiter(keyGenerator, message) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator,
    handler: (req, res, next) => next(new ApiError(429, 'TOO_MANY_ATTEMPTS', message)),
  });
}

// Per email and address. Runs after validation, so req.body.email is a clean string.
export function createLoginLimiter() {
  return createPasswordLimiter(
    (req) => `${ipKeyGenerator(req.ip)}|${req.body.email}`,
    'Too many failed login attempts. Please try again in 15 minutes.',
  );
}

// Per user. Stops someone who finds a logged-in device from guessing the password.
export function createChangePasswordLimiter() {
  return createPasswordLimiter(
    (req) => req.user.id,
    'Too many wrong passwords. Please try again in 15 minutes.',
  );
}
