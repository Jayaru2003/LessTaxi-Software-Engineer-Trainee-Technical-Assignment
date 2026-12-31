import { Router } from 'express';
import * as employees from '../controllers/employee.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../models/User.js';
import {
  createEmployeeSchema,
  employeeStatusSchema,
  updateEmployeeSchema,
} from '../validation/employee.schemas.js';

const router = Router();

// Applies to every route below.
router.use(requireAuth, requireRole(ROLES.ADMIN));

router.get('/', employees.listEmployees);
router.post('/', validateBody(createEmployeeSchema), employees.createEmployee);
router.get('/:id', employees.getEmployee);
router.patch('/:id', validateBody(updateEmployeeSchema), employees.editEmployee);
router.patch('/:id/status', validateBody(employeeStatusSchema), employees.setEmployeeStatus);
router.post('/:id/reset-password', employees.resetEmployeePassword);

export default router;
