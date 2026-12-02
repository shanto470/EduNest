import { Router } from 'express';
import * as c from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { authLimiter, resetLimiter } from '../middleware/rateLimit.js';
import { registerRules, loginRules, profileRules, forgotRules, resetRules } from './validators.js';

const r = Router();
r.post('/register', authLimiter, registerRules, validate, c.register);
r.post('/login', authLimiter, loginRules, validate, c.login);
r.get('/me', protect, c.me);
r.put('/profile', protect, profileRules, validate, c.updateProfile);
r.post('/forgot-password', resetLimiter, forgotRules, validate, c.forgotPassword);
r.post('/reset-password/:token', resetLimiter, resetRules, validate, c.resetPassword);
export default r;
