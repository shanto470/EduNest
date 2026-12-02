import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Enrollment from '../models/Enrollment.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { getAccess, canSeeCourse, isPublic } from '../services/accessService.js';
import { deleteCourseCascade } from '../services/courseService.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PAGE_SIZE = 9;

// Loads a course and checks that the logged-in instructor owns it.
export async function ownedCourse(req) {
  const course = await Course.findById(req.params.id);
  if (!course) throw new AppError('Course not found.', 404);
  if (String(course.instructor) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new AppError('You can only manage your own courses.', 403);
  }
  return course;
}

// FR10: public catalog with search (title, category, instructor name) and pagination.
export const listCourses = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const filter = { isPublished: true, isApproved: true };

  if (req.query.category) filter.category = String(req.query.category);
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
    const instructors = await User.find({ role: 'instructor', name: rx }).select('_id').limit(50);
    filter.$or = [{ title: rx }, { category: rx }, { instructor: { $in: instructors.map((i) => i._id) } }];
  }

  const [total, courses] = await Promise.all([
    Course.countDocuments(filter),
    Course.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate('instructor', 'name profilePicture'),
  ]);
  ok(res, { courses, page, pages: Math.ceil(total / PAGE_SIZE) || 1, total });
});

// FR11: course details. Unpublished/unapproved courses are visible only to owner/admin.
export const getCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id).populate('instructor', 'name bio profilePicture');
  if (!course) throw new AppError('Course not found.', 404);
  const access = await getAccess(req.user, course);
  if (!canSeeCourse(course, access)) throw new AppError('Course not found.', 404);

  const [lessonCount, studentCount] = await Promise.all([
    Lesson.countDocuments({ course: course._id }),
    Enrollment.countDocuments({ course: course._id }),
  ]);
  ok(res, {
    course,
    lessonCount,
    studentCount,
    isEnrolled: access.enrolled,
    isOwner: access.isOwner,
  });
});

// FR5: create a course (always starts unpublished and unapproved).
export const createCourse = asyncHandler(async (req, res) => {
  const { title, description, category, thumbnail, price } = req.body;
  const course = await Course.create({
    title,
    description,
    category,
    thumbnail: thumbnail || '',
    price: price ?? 0,
    instructor: req.user._id,
  });
  ok(res, { course }, 'Course created.', 201);
});

// FR5 / FR8: edit course details and price.
export const updateCourse = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req);
  for (const f of ['title', 'description', 'category', 'thumbnail', 'price']) {
    if (req.body[f] !== undefined) course[f] = req.body[f];
  }
  await course.save();
  ok(res, { course }, 'Course updated.');
});

export const deleteCourse = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req);
  await deleteCourseCascade(course._id);
  ok(res, null, 'Course deleted.');
});

// FR8: publish or unpublish. A course needs at least one lesson to be published.
export const togglePublish = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req);
  const next = typeof req.body.isPublished === 'boolean' ? req.body.isPublished : !course.isPublished;
  if (next && (await Lesson.countDocuments({ course: course._id })) === 0) {
    throw new AppError('Add at least one lesson before publishing.', 400);
  }
  course.isPublished = next;
  await course.save();
  const message = next
    ? course.isApproved
      ? 'Course published.'
      : 'Course published. It will appear in the catalog once an admin approves it.'
    : 'Course unpublished.';
  ok(res, { course }, message);
});

// Instructor dashboard list.
export const myCourses = asyncHandler(async (req, res) => {
  const courses = await Course.find({ instructor: req.user._id }).sort({ createdAt: -1 });
  const counts = await Enrollment.aggregate([
    { $match: { course: { $in: courses.map((c) => c._id) } } },
    { $group: { _id: '$course', n: { $sum: 1 } } },
  ]);
  const byCourse = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  ok(res, {
    courses: courses.map((c) => ({ ...c.toJSON(), studentCount: byCourse[String(c._id)] || 0 })),
  });
});

// FR9: students enrolled in one of my courses.
export const courseStudents = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req);
  const enrollments = await Enrollment.find({ course: course._id })
    .sort({ createdAt: -1 })
    .populate('student', 'name email profilePicture');
  ok(res, {
    course: { _id: course._id, title: course.title },
    students: enrollments.map((e) => ({
      _id: e.student?._id,
      name: e.student?.name,
      email: e.student?.email,
      enrolledAt: e.createdAt,
      percentage: e.progress.percentage,
      status: e.status,
    })),
  });
});

export { isPublic };
