import { Router } from 'express';
import * as requests from '../controllers/leaveRequest.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../models/User.js';
import { createRequestSchema, decideRequestSchema } from '../validation/leaveRequest.schemas.js';

const router = Router();
const employeeOnly = requireRole(ROLES.EMPLOYEE);
const adminOnly = requireRole(ROLES.ADMIN);

// Applies to every route below.
router.use(requireAuth);

router.post('/', employeeOnly, validateBody(createRequestSchema), requests.createRequest);
router.get('/mine', employeeOnly, requests.listOwnRequests);
router.post('/mine/read', employeeOnly, requests.markDecisionsRead);
router.post('/:id/cancel', employeeOnly, requests.cancelRequest);

router.get('/', adminOnly, requests.listRequests);
router.patch('/:id', adminOnly, validateBody(decideRequestSchema), requests.decideRequest);

export default router;
