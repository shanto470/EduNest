import Enrollment from '../models/Enrollment.js';

const idOf = (v) => String(v?._id ?? v);

// Decides what a (possibly anonymous) user may see of a course.
// Full lesson content: enrolled students, the course owner, and admins.
export async function getAccess(user, course) {
  if (!user) return { isOwner: false, isAdmin: false, enrolled: false, full: false };
  const isAdmin = user.role === 'admin';
  const isOwner = idOf(course.instructor) === idOf(user._id);
  let enrolled = false;
  if (!isAdmin && !isOwner) {
    enrolled = !!(await Enrollment.exists({ student: user._id, course: course._id }));
  }
  return { isOwner, isAdmin, enrolled, full: isAdmin || isOwner || enrolled };
}

export const isPublic = (course) => course.isPublished && course.isApproved;

// A course that is not public is visible only to its owner and admins.
export const canSeeCourse = (course, access) => isPublic(course) || access.isOwner || access.isAdmin;
