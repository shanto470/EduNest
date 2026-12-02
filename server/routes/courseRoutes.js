import { Router } from 'express';
import * as course from '../controllers/courseController.js';
import * as lesson from '../controllers/lessonController.js';
import * as quiz from '../controllers/quizController.js';
import { enrollFree } from '../controllers/enrollmentController.js';
import { checkout } from '../controllers/paymentController.js';
import { protect, optionalAuth, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import * as v from './validators.js';

const r = Router();
const instructor = [protect, authorize('instructor', 'admin')];
const student = [protect, authorize('student')];

// Public catalog + instructor course management
r.get('/', course.listCourses);
r.get('/mine', ...instructor, course.myCourses); // must stay above "/:id"
r.post('/', ...instructor, v.createCourseRules, validate, course.createCourse);
r.get('/:id', v.idParam, validate, optionalAuth, course.getCourse);
r.put('/:id', ...instructor, v.updateCourseRules, validate, course.updateCourse);
r.delete('/:id', ...instructor, v.idParam, validate, course.deleteCourse);
r.patch('/:id/publish', ...instructor, v.publishRules, validate, course.togglePublish);
r.get('/:id/students', ...instructor, v.idParam, validate, course.courseStudents);

// Lessons
r.get('/:id/lessons', v.idParam, validate, optionalAuth, lesson.listLessons);
r.post('/:id/lessons', ...instructor, v.createLessonRules, validate, lesson.createLesson);
r.patch('/:id/lessons/reorder', ...instructor, v.reorderRules, validate, lesson.reorderLessons);

// Quizzes
r.post('/:id/quizzes', ...instructor, v.createQuizRules, validate, quiz.createQuiz);
r.get('/:id/quizzes', v.idParam, validate, protect, quiz.listQuizzes);

// Students: enroll (free) and checkout (paid)
r.post('/:id/enroll', ...student, v.idParam, validate, enrollFree);
r.post('/:id/checkout', ...student, v.idParam, validate, checkout);
export default r;
