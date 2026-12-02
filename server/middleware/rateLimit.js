import rateLimit from 'express-rate-limit';

const skip = () => process.env.NODE_ENV === 'test';
const make = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    skip,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, data: null, message },
  });

// Login and register: 30 tries per 15 minutes per IP.
export const authLimiter = make(15 * 60 * 1000, 30, 'Too many attempts. Please try again in a few minutes.');
// Forgot/reset password: 8 per 15 minutes per IP.
export const resetLimiter = make(15 * 60 * 1000, 8, 'Too many reset requests. Please try again later.');
