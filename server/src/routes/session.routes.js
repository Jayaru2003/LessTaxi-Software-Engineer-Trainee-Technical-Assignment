import { Router } from 'express';
import * as sessions from '../controllers/session.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../models/User.js';
import { addSessionSchema, correctSessionSchema } from '../validation/session.schemas.js';

const router = Router();

// Applies to every route below.
router.use(requireAuth, requireRole(ROLES.ADMIN));

router.post('/', validateBody(addSessionSchema), sessions.addSession);
router.get('/:id', sessions.getSession);
router.patch('/:id', validateBody(correctSessionSchema), sessions.correctSession);

export default router;
