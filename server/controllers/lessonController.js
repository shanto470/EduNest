import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Enrollment from '../models/Enrollment.js';
import Notification from '../models/Notification.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { extractVideoId } from '../utils/youtube.js';
import { getAccess, canSeeCourse } from '../services/accessService.js';
import { recalcCourseProgress } from '../services/progressService.js';
import { ownedCourse } from './courseController.js';

// Turns a youtubeUrl input into { youtubeUrl, videoId } or throws.
function parseVideo(url) {
  if (!url) return { youtubeUrl: '', videoId: '' };
  const videoId = extractVideoId(url);
  if (!videoId) throw new AppError('That is not a valid YouTube link.', 400);
  return { youtubeUrl: url.trim(), videoId };
}

// FR11 / FR16: lessons with access rules applied on the server.
export const listLessons = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new AppError('Course not found.', 404);
  const access = await getAccess(req.user, course);
  if (!canSeeCourse(course, access)) throw new AppError('Course not found.', 404);

  const lessons = await Lesson.find({ course: course._id }).sort({ order: 1 });
  const data = lessons.map((l) => {
    if (access.full || l.isPreview) return { ...l.toJSON(), locked: false };
    // Locked lessons expose the title only: no video id, no notes.
    return { _id: l._id, title: l.title, order: l.order, isPreview: false, locked: true };
  });

  let completedLessons = [];
  if (access.enrolled) {
    const e = await Enrollment.findOne({ student: req.user._id, course: course._id });
    completedLessons = e?.progress.completedLessons || [];
  }
  ok(res, { lessons: data, hasFullAccess: access.full, completedLessons });
});

// FR6: add a lesson, then notify enrolled students (FR21).
export const createLesson = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req);
  const { title, youtubeUrl, textContent, isPreview } = req.body;
  if (!youtubeUrl && !textContent?.trim()) {
    throw new AppError('A lesson needs a YouTube video, text notes, or both.', 400);
  }
  const video = parseVideo(youtubeUrl);
  const order = await Lesson.countDocuments({ course: course._id });
  const lesson = await Lesson.create({
    course: course._id,
    title,
    ...video,
    textContent: textContent || '',
    isPreview: !!isPreview,
    order,
  });

  const enrollments = await Enrollment.find({ course: course._id }).select('student');
  if (enrollments.length) {
    await Notification.insertMany(
      enrollments.map((e) => ({
        user: e.student,
        course: course._id,
        message: `New lesson "${title}" was added to "${course.title}".`,
      }))
    );
    await recalcCourseProgress(course._id);
  }
  ok(res, { lesson }, 'Lesson added.', 201);
});

async function ownedLesson(req) {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) throw new AppError('Lesson not found.', 404);
  const course = await Course.findById(lesson.course);
  if (String(course.instructor) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new AppError('You can only manage your own courses.', 403);
  }
  return lesson;
}

export const updateLesson = asyncHandler(async (req, res) => {
  const lesson = await ownedLesson(req);
  const { title, youtubeUrl, textContent, isPreview } = req.body;
  if (title !== undefined) lesson.title = title;
  if (youtubeUrl !== undefined) Object.assign(lesson, parseVideo(youtubeUrl));
  if (textContent !== undefined) lesson.textContent = textContent;
  if (isPreview !== undefined) lesson.isPreview = !!isPreview;
  if (!lesson.videoId && !lesson.textContent.trim()) {
    throw new AppError('A lesson needs a YouTube video, text notes, or both.', 400);
  }
  await lesson.save();
  ok(res, { lesson }, 'Lesson updated.');
});

export const deleteLesson = asyncHandler(async (req, res) => {
  const lesson = await ownedLesson(req);
  await lesson.deleteOne();
  // Close the gap in ordering, then refresh students' progress.
  const rest = await Lesson.find({ course: lesson.course }).sort({ order: 1 });
  await Promise.all(rest.map((l, i) => (l.order === i ? null : Lesson.updateOne({ _id: l._id }, { order: i }))));
  await recalcCourseProgress(lesson.course);
  ok(res, null, 'Lesson deleted.');
});

// FR6: reorder. Body: { order: [lessonId, lessonId, ...] } containing every lesson once.
export const reorderLessons = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req);
  const lessons = await Lesson.find({ course: course._id }).select('_id');
  const wanted = req.body.order.map(String);
  const have = lessons.map((l) => String(l._id));
  if (wanted.length !== have.length || !have.every((id) => wanted.includes(id))) {
    throw new AppError('The new order must list every lesson of the course exactly once.', 400);
  }
  await Promise.all(wanted.map((id, i) => Lesson.updateOne({ _id: id }, { order: i })));
  ok(res, null, 'Lessons reordered.');
});
