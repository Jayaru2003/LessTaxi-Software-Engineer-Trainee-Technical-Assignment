import { Router } from 'express';
import * as calendar from '../controllers/calendar.controller.js';
import { requireAnyRole, requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../models/User.js';
import { addHolidaySchema } from '../validation/holiday.schemas.js';

const router = Router();
const adminOnly = requireRole(ROLES.ADMIN);

// Applies to every route below.
router.use(requireAuth);

router.get('/', requireAnyRole, calendar.getCalendar);
router.post('/holidays', adminOnly, validateBody(addHolidaySchema), calendar.addHoliday);
router.delete('/holidays', adminOnly, calendar.removeHoliday);

export default router;
