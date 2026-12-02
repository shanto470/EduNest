import { Router } from 'express';
import { updateLesson, deleteLesson } from '../controllers/lessonController.js';
import { completeLesson } from '../controllers/enrollmentController.js';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParam, updateLessonRules } from './validators.js';

const r = Router();
r.put('/:id', protect, authorize('instructor', 'admin'), updateLessonRules, validate, updateLesson);
r.delete('/:id', protect, authorize('instructor', 'admin'), idParam, validate, deleteLesson);
r.post('/:id/complete', protect, authorize('student'), idParam, validate, completeLesson);
export default r;
