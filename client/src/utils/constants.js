export const CATEGORIES = ['Web Development', 'Computer Science', 'Data Science', 'Design', 'Business', 'Language', 'Other'];
export const CURRENCY = import.meta.env.VITE_CURRENCY_LABEL || 'BDT';

// Quiz question-bank rules. Single source of truth for the client side;
// the server has the same constant in server/config/constants.js.
//
// An instructor's bank must hold at least MIN_EXTRA_QUESTIONS more questions
// than are shown per attempt, so every retake can roll a different selection.
export const MIN_EXTRA_QUESTIONS = 1;
