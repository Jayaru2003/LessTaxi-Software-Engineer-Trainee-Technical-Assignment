import { Router } from 'express';
import * as attendance from '../controllers/attendance.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES } from '../models/User.js';

const router = Router();

// Applies to every route below.
router.use(requireAuth, requireRole(ROLES.EMPLOYEE));

router.post('/check-in', attendance.checkIn);
router.post('/check-out', attendance.checkOut);
router.get('/today', attendance.getToday);
router.get('/history', attendance.getHistory);

export default router;
