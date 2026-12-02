import { Router } from 'express';
import * as a from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParam } from './validators.js';
import { body } from 'express-validator';

const r = Router();
r.use(protect, authorize('admin'));
r.get('/users', a.listUsers);
r.patch('/users/:id/toggle', idParam, validate, a.toggleUser);
r.get('/courses', a.listAllCourses);
r.patch('/courses/:id/approve', idParam, body('isApproved').optional().isBoolean().toBoolean(), validate, a.approveCourse);
r.delete('/courses/:id', idParam, validate, a.removeCourse);
r.get('/stats', a.stats);
export default r;
