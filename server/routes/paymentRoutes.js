import { Router } from 'express';
import { confirmPayment, myPayments } from '../controllers/paymentController.js';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { confirmRules } from './validators.js';

const r = Router();
r.get('/mine', protect, authorize('student'), myPayments);
r.post('/:id/confirm', protect, authorize('student', 'admin'), confirmRules, validate, confirmPayment);
export default r;
