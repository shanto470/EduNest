import mongoose from 'mongoose';

const attemptSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
    // The exact questions the server rolled for this attempt, in the order
    // they were served. Grading only ever looks at these. Legacy graded
    // attempts have no value (they were graded against the whole bank).
    servedQuestions: [mongoose.Schema.Types.ObjectId],
    answers: [Number], // chosen option per served question, positional
    score: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    passed: { type: Boolean, default: false },
    // 'in_progress' until the student submits. Legacy attempts default to
    // 'submitted' so they are never treated as open.
    status: { type: String, enum: ['in_progress', 'submitted'], default: 'submitted' },
    attemptedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

attemptSchema.index({ student: 1, quiz: 1 });
// At most one open attempt per student per quiz (also guards double-start races).
attemptSchema.index(
  { student: 1, quiz: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'in_progress' } }
);

export default mongoose.model('QuizAttempt', attemptSchema);
