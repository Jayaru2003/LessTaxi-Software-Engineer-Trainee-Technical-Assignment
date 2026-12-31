import { Router } from 'express';
import * as reports from '../controllers/report.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES } from '../models/User.js';

const router = Router();

// Applies to every route below.
router.use(requireAuth, requireRole(ROLES.ADMIN));

router.get('/attendance', reports.getAttendanceReport);

export default router;
