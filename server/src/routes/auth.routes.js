import { Router } from 'express';
import * as auth from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { createLoginLimiter } from '../middleware/loginLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { changePasswordSchema, loginSchema } from '../validation/auth.schemas.js';

// Built per app, so each app instance gets its own login limiter.
export function createAuthRoutes() {
  const router = Router();

  router.post('/login', validateBody(loginSchema), createLoginLimiter(), auth.login);
  router.post('/logout', auth.logout);
  router.get('/me', requireAuth, auth.me);
  router.post(
    '/change-password',
    requireAuth,
    validateBody(changePasswordSchema),
    auth.changePassword,
  );

  return router;
}
