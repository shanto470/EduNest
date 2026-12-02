// Quiz question-bank rules. Single source of truth for the server side;
// the client has the same constant in client/src/utils/constants.js.
//
// An instructor's bank must hold at least MIN_EXTRA_QUESTIONS more questions
// than are shown per attempt, so every retake can roll a different selection.
export const MIN_EXTRA_QUESTIONS = 1;
