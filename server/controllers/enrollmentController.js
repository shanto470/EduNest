import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Enrollment from '../models/Enrollment.js';
import Notification from '../models/Notification.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { isPublic } from '../services/accessService.js';
import { applyProgress } from '../services/progressService.js';

// FR12: one-click enrollment, free courses only. Paid courses must go through checkout.
export const enrollFree = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course || !isPublic(course)) throw new AppError('Course not found.', 404);
  if (course.price > 0) throw new AppError('This is a paid course. Please use checkout.', 400);
  if (await Enrollment.exists({ student: req.user._id, course: course._id })) {
    throw new AppError('You are already enrolled in this course.', 409);
  }
  const enrollment = await Enrollment.create({ student: req.user._id, course: course._id });
  await Notification.create({ user: req.user._id, course: course._id, message: `You are now enrolled in "${course.title}".` });
  ok(res, { enrollment }, 'Enrolled successfully.', 201);
});

// FR15: My Courses.
export const myEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id })
    .sort({ createdAt: -1 })
    .populate({ path: 'course', populate: { path: 'instructor', select: 'name' } });
  ok(res, { enrollments: enrollments.filter((e) => e.course) });
});

// FR17: mark a lesson complete and refresh the progress percentage.
export const completeLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) throw new AppError('Lesson not found.', 404);
  const enrollment = await Enrollment.findOne({ student: req.user._id, course: lesson.course });
  if (!enrollment) throw new AppError('Enroll in this course first.', 403);

  const already = enrollment.progress.completedLessons.some((id) => String(id) === String(lesson._id));
  if (!already) enrollment.progress.completedLessons.push(lesson._id);

  const all = await Lesson.find({ course: lesson.course }).select('_id');
  applyProgress(enrollment, all.map((l) => l._id));
  await enrollment.save();
  ok(res, {
    percentage: enrollment.progress.percentage,
    completedLessons: enrollment.progress.completedLessons,
    status: enrollment.status,
  }, already ? 'Lesson was already completed.' : 'Lesson marked complete.');
});
