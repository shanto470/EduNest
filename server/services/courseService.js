import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Enrollment from '../models/Enrollment.js';
import Notification from '../models/Notification.js';

// Deletes a course and everything that hangs off it. Payment records are kept for history.
export async function deleteCourseCascade(courseId) {
  const quizzes = await Quiz.find({ course: courseId }).select('_id');
  await Promise.all([
    Lesson.deleteMany({ course: courseId }),
    QuizAttempt.deleteMany({ quiz: { $in: quizzes.map((q) => q._id) } }),
    Quiz.deleteMany({ course: courseId }),
    Enrollment.deleteMany({ course: courseId }),
    Notification.deleteMany({ course: courseId }),
  ]);
  await Course.deleteOne({ _id: courseId });
}
