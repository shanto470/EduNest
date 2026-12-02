import { body, param } from 'express-validator';

export const idParam = param('id').isMongoId().withMessage('Invalid id.');

const emailRule = body('email').trim().toLowerCase().isEmail().withMessage('Please enter a valid email.');
const passwordRule = body('password').isString().isLength({ min: 8, max: 100 }).withMessage('Password must be at least 8 characters.');
const urlOptional = (field) =>
  body(field).optional({ values: 'falsy' }).trim().isURL({ protocols: ['http', 'https'], require_protocol: true }).withMessage(`${field} must be a valid http(s) URL.`);

export const registerRules = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2 to 80 characters.'),
  emailRule,
  passwordRule,
  body('role').optional().isIn(['student', 'instructor']).withMessage('Role must be student or instructor.'),
];
export const loginRules = [emailRule, body('password').isString().notEmpty().withMessage('Password is required.')];
export const profileRules = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2 to 80 characters.'),
  body('bio').optional().trim().isLength({ max: 500 }).withMessage('Bio can be at most 500 characters.'),
  urlOptional('profilePicture'),
];
export const forgotRules = [emailRule];
export const resetRules = [
  param('token').isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('Invalid reset link.'),
  passwordRule,
];

const courseFields = (required) => {
  const opt = (chain) => (required ? chain : chain.optional());
  return [
    opt(body('title')).trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3 to 120 characters.'),
    opt(body('description')).trim().isLength({ min: 10, max: 3000 }).withMessage('Description must be 10 to 3000 characters.'),
    opt(body('category')).trim().notEmpty().withMessage('Category is required.'),
    urlOptional('thumbnail'),
    body('price').optional().isFloat({ min: 0 }).withMessage('Price must be 0 or more.').toFloat(),
  ];
};
export const createCourseRules = courseFields(true);
export const updateCourseRules = [idParam, ...courseFields(false)];

export const publishRules = [idParam, body('isPublished').optional().isBoolean().withMessage('isPublished must be true or false.').toBoolean()];

export const createLessonRules = [
  idParam,
  body('title').trim().isLength({ min: 2, max: 120 }).withMessage('Lesson title must be 2 to 120 characters.'),
  body('youtubeUrl').optional({ values: 'falsy' }).isString().trim(),
  body('textContent').optional().isString().isLength({ max: 20000 }).withMessage('Notes are too long.'),
  body('isPreview').optional().isBoolean().toBoolean(),
];
export const updateLessonRules = [
  idParam,
  body('title').optional().trim().isLength({ min: 2, max: 120 }).withMessage('Lesson title must be 2 to 120 characters.'),
  body('youtubeUrl').optional({ values: 'null' }).isString().trim(),
  body('textContent').optional().isString().isLength({ max: 20000 }).withMessage('Notes are too long.'),
  body('isPreview').optional().isBoolean().toBoolean(),
];
export const reorderRules = [idParam, body('order').isArray({ min: 1 }).withMessage('order must be a list of lesson ids.'), body('order.*').isMongoId().withMessage('Invalid lesson id.')];

export const createQuizRules = [
  idParam,
  body('title').trim().isLength({ min: 2, max: 120 }).withMessage('Quiz title is required.'),
  body('passMark').optional().isInt({ min: 0, max: 100 }).withMessage('Pass mark must be 0 to 100.').toInt(),
  body('lesson').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid lesson id.'),
  body('questionsShown').isInt({ min: 1 }).withMessage('Questions shown per attempt must be a whole number of at least 1.').toInt(),
  body('questions').isArray({ min: 1 }).withMessage('Add at least one question.'),
  body('questions.*.text').trim().notEmpty().withMessage('Every question needs text.'),
  body('questions.*.options').isArray({ min: 2, max: 6 }).withMessage('Each question needs 2 to 6 options.'),
  body('questions.*.options.*').isString().trim().notEmpty().withMessage('Options cannot be empty.'),
  body('questions.*.correctIndex').isInt({ min: 0 }).withMessage('Choose the correct option for every question.').toInt(),
];
export const startRules = [idParam];
export const attemptRules = [
  idParam,
  body('answers').isArray({ min: 1 }).withMessage('answers must be a list.'),
  body('answers.*.questionId').isMongoId().withMessage('Invalid question id.'),
  body('answers.*.optionIndex').isInt({ min: 0 }).withMessage('Answers must be option numbers.').toInt(),
];

export const confirmRules = [idParam, body('outcome').isIn(['success', 'failure']).withMessage('outcome must be "success" or "failure".')];
