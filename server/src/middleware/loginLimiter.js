import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { ApiError } from '../utils/ApiError.js';

// Allows 10 failed logins per email and address every 15 minutes.
// Runs after validation, so req.body.email is always a clean string.
export function createLoginLimiter() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip)}|${req.body.email}`,
    handler: (req, res, next) => {
      next(
        new ApiError(
          429,
          'TOO_MANY_ATTEMPTS',
          'Too many failed login attempts. Please try again in 15 minutes.',
        ),
      );
    },
  });
}
