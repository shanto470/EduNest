import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  options: { type: [String], validate: (v) => v.length >= 2 && v.length <= 6 },
  correctIndex: { type: Number, required: true, min: 0 },
});

const quizSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson' }, // optional
    title: { type: String, required: true, trim: true },
    passMark: { type: Number, default: 60, min: 0, max: 100 }, // percent
    // The question bank. Each attempt serves a random subset of it.
    questions: { type: [questionSchema], validate: (v) => v.length >= 1 },
    // How many bank questions one attempt serves (whole number, >= 1).
    // Legacy docs created before the bank feature have no value; callers fall
    // back to serving the whole bank and scripts/migrate-quiz-bank.js backfills it.
    questionsShown: { type: Number, min: 1 },
  },
  { timestamps: true }
);

quizSchema.index({ course: 1 });

export default mongoose.model('Quiz', quizSchema);
