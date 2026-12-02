import { Router } from 'express';
import { attemptQuiz } from '../controllers/quizController.js';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { attemptRules } from './validators.js';

const r = Router();
r.post('/:id/attempt', protect, authorize('student'), attemptRules, validate, attemptQuiz);
export default r;
