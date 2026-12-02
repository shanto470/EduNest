import User from '../models/User.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Payment from '../models/Payment.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { deleteCourseCascade } from '../services/courseService.js';

// FR19: manage users.
export const listUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).limit(500);
  ok(res, { users });
});

export const toggleUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404);
  if (user.role === 'admin') throw new AppError('Admin accounts cannot be deactivated.', 400);
  user.isActive = !user.isActive;
  await user.save();
  ok(res, { user }, user.isActive ? 'User activated.' : 'User deactivated.');
});

// FR19: manage courses.
export const listAllCourses = asyncHandler(async (_req, res) => {
  const courses = await Course.find().sort({ createdAt: -1 }).limit(500).populate('instructor', 'name email');
  ok(res, { courses });
});

export const approveCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new AppError('Course not found.', 404);
  course.isApproved = typeof req.body.isApproved === 'boolean' ? req.body.isApproved : !course.isApproved;
  await course.save();
  ok(res, { course }, course.isApproved ? 'Course approved.' : 'Course approval removed.');
});

export const removeCourse = asyncHandler(async (req, res) => {
  if (!(await Course.exists({ _id: req.params.id }))) throw new AppError('Course not found.', 404);
  await deleteCourseCascade(req.params.id);
  ok(res, null, 'Course removed.');
});

// FR20: platform statistics.
export const stats = asyncHandler(async (_req, res) => {
  const [users, courses, enrollments, paid] = await Promise.all([
    User.countDocuments(),
    Course.countDocuments(),
    Enrollment.countDocuments(),
    Payment.aggregate([{ $match: { status: 'succeeded' } }, { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
  ]);
  ok(res, {
    users,
    courses,
    enrollments,
    payments: { count: paid[0]?.count || 0, total: paid[0]?.total || 0, currency: process.env.CURRENCY_LABEL || 'BDT' },
  });
});
