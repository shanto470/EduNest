import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Enrollment from '../models/Enrollment.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { ok } from '../utils/response.js';
import { MIN_EXTRA_QUESTIONS } from '../config/constants.js';
import { getAccess, canSeeCourse } from '../services/accessService.js';
import { ownedCourse } from './courseController.js';

// The client never receives correctIndex or the question bank. Grading happens
// only on the server, against the questions a given attempt was served.
// `questionCount` is just the bank size (no contents) so instructors can show it.
const publicQuiz = (quiz) => ({
  _id: quiz._id,
  course: quiz.course,
  lesson: quiz.lesson,
  title: quiz.title,
  passMark: quiz.passMark,
  questionsShown: quiz.questionsShown ?? quiz.questions.length, // legacy: show all
  questionCount: quiz.questions.length,
});

// How many bank questions one attempt serves (legacy quizzes serve the whole bank).
const servedCount = (quiz) => {
  const configured = quiz.questionsShown;
  const wanted = Number.isInteger(configured) && configured >= 1 ? configured : quiz.questions.length;
  return Math.min(wanted, quiz.questions.length);
};

// Fisher-Yates shuffle, then take the first n: a fresh random selection per attempt.
const pickRandom = (items, n) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
};

// FR7: instructor creates a multiple-choice quiz (optionally tied to one lesson).
export const createQuiz = asyncHandler(async (req, res) => {
  const course = await ownedCourse(req);
  const { title, passMark, lesson, questions, questionsShown } = req.body;

  if (lesson && !(await Lesson.exists({ _id: lesson, course: course._id }))) {
    throw new AppError('That lesson does not belong to this course.', 400);
  }
  // The bank must be bigger than what one attempt shows, so retakes can roll
  // a different selection (same rule the client enforces before enabling Save).
  const minimumBank = questionsShown + MIN_EXTRA_QUESTIONS;
  if (questions.length < minimumBank) {
    throw new AppError(
      `Add at least ${minimumBank} questions: the bank must be bigger than the ${questionsShown} shown per attempt.`,
      400
    );
  }
  for (const q of questions) {
    if (q.correctIndex >= q.options.length) {
      throw new AppError(`Question "${q.text}" has a correct answer outside its options.`, 400);
    }
  }
  const quiz = await Quiz.create({
    course: course._id, title, passMark, lesson: lesson || undefined, questions, questionsShown,
  });
  ok(res, { quiz: publicQuiz(quiz) }, 'Quiz created.', 201);
});

// Quizzes of a course. Enrolled students, owner and admin only.
// Never includes the bank itself or correct answers — only metadata + best score.
export const listQuizzes = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new AppError('Course not found.', 404);
  const access = await getAccess(req.user, course);
  if (!canSeeCourse(course, access)) throw new AppError('Course not found.', 404);
  if (!access.full) throw new AppError('Enroll in this course to see its quizzes.', 403);

  const quizzes = await Quiz.find({ course: course._id }).sort({ createdAt: 1 });
  const attempts = req.user.role === 'student'
    ? await QuizAttempt.find({
        student: req.user._id,
        quiz: { $in: quizzes.map((q) => q._id) },
        status: { $ne: 'in_progress' }, // open attempts have no score yet
      }).sort({ attemptedAt: -1 })
    : [];
  const best = {};
  for (const a of attempts) {
    const k = String(a.quiz);
    if (!best[k] || a.score > best[k].score) best[k] = { score: a.score, total: a.total, passed: a.passed };
  }
  ok(res, { quizzes: quizzes.map((q) => ({ ...publicQuiz(q), best: best[String(q._id)] || null })) });
});

// Start (or resume) an attempt: the server rolls a random subset of the bank
// and remembers it on the attempt, so a refresh mid-quiz serves the same
// questions again instead of re-rolling.
export const startQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) throw new AppError('Quiz not found.', 404);
  const enrolled = await Enrollment.exists({ student: req.user._id, course: quiz.course });
  if (!enrolled) throw new AppError('Enroll in this course to take its quizzes.', 403);
  if (!quiz.questions.length) throw new AppError('This quiz has no questions yet.', 400);

  let attempt = await QuizAttempt.findOne({ student: req.user._id, quiz: quiz._id, status: 'in_progress' });
  let resumed = true;
  if (!attempt) {
    const picked = pickRandom(quiz.questions.map((q) => q._id), servedCount(quiz));
    try {
      attempt = await QuizAttempt.create({
        student: req.user._id, quiz: quiz._id, servedQuestions: picked,
        status: 'in_progress', total: picked.length,
      });
      resumed = false;
    } catch (err) {
      if (err?.code !== 11000) throw err; // lost a double-start race: reuse the winner's roll
      attempt = await QuizAttempt.findOne({ student: req.user._id, quiz: quiz._id, status: 'in_progress' });
      if (!attempt) throw err;
    }
  }

  // Serve only this attempt's questions, without correctIndex or anything else.
  const byId = new Map(quiz.questions.map((q) => [String(q._id), q]));
  const questions = attempt.servedQuestions
    .map((id) => byId.get(String(id)))
    .filter(Boolean)
    .map((q) => ({ _id: q._id, text: q.text, options: q.options }));
  ok(
    res,
    {
      attemptId: attempt._id,
      resumed,
      quiz: { _id: quiz._id, title: quiz.title, passMark: quiz.passMark, questionsShown: servedCount(quiz) },
      questions,
    },
    resumed ? 'Resuming your quiz attempt.' : 'Quiz started.'
  );
});

// FR18: submit answers for the questions this attempt was served; the server
// grades only those and closes the attempt (a second submit is rejected).
export const attemptQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) throw new AppError('Quiz not found.', 404);
  const enrolled = await Enrollment.exists({ student: req.user._id, course: quiz.course });
  if (!enrolled) throw new AppError('Enroll in this course to take its quizzes.', 403);

  const attempt = await QuizAttempt.findOne({ student: req.user._id, quiz: quiz._id, status: 'in_progress' });
  if (!attempt) {
    const already = await QuizAttempt.exists({ student: req.user._id, quiz: quiz._id, status: 'submitted' });
    throw new AppError(
      already
        ? 'This attempt was already submitted. Start the quiz again for a new set of questions.'
        : 'Start the quiz before submitting answers.',
      already ? 409 : 400
    );
  }

  const servedIds = attempt.servedQuestions.map(String);
  const bankById = new Map(quiz.questions.map((q) => [String(q._id), q]));
  const answers = req.body.answers; // [{ questionId, optionIndex }]

  // Only questions this attempt was actually served may be answered.
  const chosen = new Map();
  for (const a of answers) {
    const id = String(a.questionId);
    if (!servedIds.includes(id)) throw new AppError('That question was not served in this attempt.', 400);
    if (chosen.has(id)) throw new AppError('Duplicate answer for a question.', 400);
    chosen.set(id, a.optionIndex);
  }
  if (answers.length !== servedIds.length) {
    throw new AppError(`Please answer all ${servedIds.length} questions.`, 400);
  }

  const results = servedIds.map((id) => {
    const q = bankById.get(id);
    const idx = chosen.get(id);
    if (!q) return false; // defensive: question no longer in the bank
    if (idx >= q.options.length) throw new AppError('One of your answers is not a valid option.', 400);
    return idx === q.correctIndex;
  });
  const score = results.filter(Boolean).length;
  const total = servedIds.length;
  const passed = (score / total) * 100 >= quiz.passMark;

  // Close the attempt atomically: a concurrent/duplicate submit finds nothing
  // left to close and is rejected below.
  const closed = await QuizAttempt.findOneAndUpdate(
    { _id: attempt._id, status: 'in_progress' },
    {
      $set: {
        status: 'submitted',
        answers: servedIds.map((id) => chosen.get(id)),
        score, total, passed, attemptedAt: new Date(),
      },
    }
  );
  if (!closed) throw new AppError('This attempt was already submitted.', 409);

  ok(res, { score, total, passed, passMark: quiz.passMark, results }, passed ? 'You passed!' : 'Not passed yet. Try again!');
});
