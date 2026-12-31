import { Router } from 'express';
import * as auth from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { createChangePasswordLimiter, createLoginLimiter } from '../middleware/passwordLimiter.js';
import { validateBody } from '../middleware/validate.js';
import { changePasswordSchema, loginSchema } from '../validation/auth.schemas.js';

// Built per app, so each app instance gets its own limiters.
export function createAuthRoutes() {
  const router = Router();

  router.post('/login', validateBody(loginSchema), createLoginLimiter(), auth.login);
  router.post('/logout', auth.logout);
  router.get('/me', requireAuth, auth.me);
  router.post(
    '/change-password',
    requireAuth,
    validateBody(changePasswordSchema),
    createChangePasswordLimiter(),
    auth.changePassword,
  );

  return router;
}
