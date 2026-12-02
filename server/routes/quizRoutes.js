import { Router } from 'express';
import { startQuiz, attemptQuiz } from '../controllers/quizController.js';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { startRules, attemptRules } from './validators.js';

const r = Router();
// Start (or resume) an attempt: the server rolls the questions for it.
r.post('/:id/start', protect, authorize('student'), startRules, validate, startQuiz);
r.post('/:id/attempt', protect, authorize('student'), attemptRules, validate, attemptQuiz);
export default r;
