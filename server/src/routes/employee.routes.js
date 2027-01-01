import express, { Router } from 'express';
import * as employees from '../controllers/employee.controller.js';
import * as photos from '../controllers/photo.controller.js';
import { requireAuth, requireRole, requireSelfOrAdmin } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { ROLES } from '../models/User.js';
import {
  createEmployeeSchema,
  employeeStatusSchema,
  requiredHoursSchema,
  updateEmployeeSchema,
} from '../validation/employee.schemas.js';

const router = Router();

// The one route here that employees can use too, for their own photo only.
router.get('/:id/photo', requireAuth, requireSelfOrAdmin, photos.getPhoto);

// Applies to every route below.
router.use(requireAuth, requireRole(ROLES.ADMIN));

router.get('/', employees.listEmployees);
router.post('/', validateBody(createEmployeeSchema), employees.createEmployee);
// Before '/:id', which would take "required-hours" for an ID.
router.get('/required-hours', employees.getAllRequiredHours);
router.put('/required-hours', validateBody(requiredHoursSchema), employees.setAllRequiredHours);
router.get('/:id', employees.getEmployee);
router.patch('/:id', validateBody(updateEmployeeSchema), employees.editEmployee);
router.patch('/:id/status', validateBody(employeeStatusSchema), employees.setEmployeeStatus);
router.put(
  '/:id/required-hours',
  validateBody(requiredHoursSchema),
  employees.setRequiredHours,
);
router.post('/:id/reset-password', employees.resetEmployeePassword);
router.post('/:id/promote', employees.promoteEmployee);

router
  .route('/:id/photo')
  .put(express.raw({ type: 'image/*', limit: '1mb' }), photos.savePhoto)
  .delete(photos.deletePhoto);

export default router;
