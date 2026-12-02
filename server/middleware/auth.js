import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

// Reads "Authorization: Bearer <token>" and returns the matching active user (or null).
async function userFromRequest(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    const user = await User.findById(payload.id);
    return user && user.isActive ? user : null;
  } catch {
    return null;
  }
}

// Requires a valid JWT. Role is always read from the database, never from the client.
export const protect = asyncHandler(async (req, _res, next) => {
  const user = await userFromRequest(req);
  if (!user) throw new AppError('Please log in to continue.', 401);
  req.user = user;
  next();
});

// Attaches req.user when a valid token is present, but lets anonymous visitors through.
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  req.user = await userFromRequest(req);
  next();
});

// Restricts a route to the listed roles. Use after `protect`.
export const authorize =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to do that.', 403));
    }
    next();
  };
