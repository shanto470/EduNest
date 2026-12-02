import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Enrollment from '../models/Enrollment.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { getAccess, canSeeCourse } from '../services/accessService.js';
import { ownedCourse } from './courseController.js';

// The client never receives correctIndex. Grading happens only on the server.
const publicQuiz = (quiz) => ({
  _id: quiz._id,
  course: quiz.course,
  lesson: quiz.lesson,
  title: quiz.title,
  passMark: quiz.passMark,
  questions: quiz.questions.map((q) => ({ _id: q._id, text: q.text, options: q.options })),
});

// FR7: instructor creates a multiple-choice quiz (optionally tied to one lesson).
export const createQuiz = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req);
  const { title, passMark, lesson, questions } = req.body;

  if (lesson && !(await Lesson.exists({ _id: lesson, course: course._id }))) {
    throw new AppError('That lesson does not belong to this course.', 400);
  }
  for (const q of questions) {
    if (q.correctIndex >= q.options.length) {
      throw new AppError(`Question "${q.text}" has a correct answer outside its options.`, 400);
    }
  }
  const quiz = await Quiz.create({ course: course._id, title, passMark, lesson: lesson || undefined, questions });
  ok(res, { quiz: publicQuiz(quiz) }, 'Quiz created.', 201);
});

// Quizzes of a course. Enrolled students, owner and admin only.
export const listQuizzes = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new AppError('Course not found.', 404);
  const access = await getAccess(req.user, course);
  if (!canSeeCourse(course, access)) throw new AppError('Course not found.', 404);
  if (!access.full) throw new AppError('Enroll in this course to see its quizzes.', 403);

  const quizzes = await Quiz.find({ course: course._id }).sort({ createdAt: 1 });
  const attempts = req.user.role === 'student'
    ? await QuizAttempt.find({ student: req.user._id, quiz: { $in: quizzes.map((q) => q._id) } }).sort({ attemptedAt: -1 })
    : [];
  const best = {};
  for (const a of attempts) {
    const k = String(a.quiz);
    if (!best[k] || a.score > best[k].score) best[k] = { score: a.score, total: a.total, passed: a.passed };
  }
  ok(res, { quizzes: quizzes.map((q) => ({ ...publicQuiz(q), best: best[String(q._id)] || null })) });
});

// FR18: submit answers, server grades and returns the score at once.
export const attemptQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) throw new AppError('Quiz not found.', 404);
  const enrolled = await Enrollment.exists({ student: req.user._id, course: quiz.course });
  if (!enrolled) throw new AppError('Enroll in this course to take its quizzes.', 403);

  const answers = req.body.answers;
  if (answers.length !== quiz.questions.length) {
    throw new AppError(`Please answer all ${quiz.questions.length} questions.`, 400);
  }
  const results = quiz.questions.map((q, i) => answers[i] === q.correctIndex);
  const score = results.filter(Boolean).length;
  const total = quiz.questions.length;
  const passed = (score / total) * 100 >= quiz.passMark;

  await QuizAttempt.create({ student: req.user._id, quiz: quiz._id, answers, score, total, passed });
  ok(res, { score, total, passed, passMark: quiz.passMark, results }, passed ? 'You passed!' : 'Not passed yet. Try again!');
});
