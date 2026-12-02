import Enrollment from '../models/Enrollment.js';
import Lesson from '../models/Lesson.js';

// Recomputes completed count / percentage for one enrollment given the course's lesson ids.
export function applyProgress(enrollment, lessonIds) {
  const valid = new Set(lessonIds.map(String));
  const done = enrollment.progress.completedLessons.filter((id) => valid.has(String(id)));
  enrollment.progress.completedLessons = done;
  enrollment.progress.percentage = valid.size ? Math.round((done.length / valid.size) * 100) : 0;
  enrollment.status = valid.size && done.length === valid.size ? 'completed' : 'active';
  return enrollment;
}

// After lessons are added or removed, refresh everyone's percentage for that course.
export async function recalcCourseProgress(courseId) {
  const lessons = await Lesson.find({ course: courseId }).select('_id');
  const ids = lessons.map((l) => l._id);
  const enrollments = await Enrollment.find({ course: courseId });
  await Promise.all(enrollments.map((e) => applyProgress(e, ids).save()));
}
