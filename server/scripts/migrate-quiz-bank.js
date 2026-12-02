// Safe, re-runnable migration for the quiz question-bank feature.
// Usage: npm run migrate:quiz-bank
//
// What it does (idempotent — running it twice is a no-op):
//   1. Quizzes created before the bank feature have no "questionsShown".
//      They used to serve every question, so we backfill with the bank size
//      to keep that behaviour. Only docs where the field is missing are touched.
//   2. Attempts created before the bank feature were already graded when they
//      were stored, so they are marked "submitted" and never treated as open.
//      Legacy attempts keep their score/total/passed and are never re-graded.
//
// The "bank must be bigger than shown" rule applies to newly created quizzes;
// migrated quizzes keep serving their whole bank, exactly as before.
import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';

export async function migrateQuizBank() {
  // 1) Backfill questionsShown on legacy quizzes (= their bank size).
  const legacyQuizzes = await Quiz.find({
    $or: [{ questionsShown: { $exists: false } }, { questionsShown: null }],
  })
    .select('questions')
    .lean();
  let quizzesBackfilled = 0;
  if (legacyQuizzes.length) {
    const ops = legacyQuizzes.map((q) => ({
      updateOne: { filter: { _id: q._id }, update: { $set: { questionsShown: Math.max(1, q.questions.length) } } },
    }));
    quizzesBackfilled = (await Quiz.bulkWrite(ops)).modifiedCount;
  }

  // 2) Legacy attempts were finished the moment they were created.
  //    $nin also matches docs where "status" is missing entirely.
  const attemptsMarked = (
    await QuizAttempt.updateMany(
      { status: { $nin: ['in_progress', 'submitted'] } },
      { $set: { status: 'submitted' } }
    )
  ).modifiedCount;

  return { quizzesBackfilled, attemptsMarked };
}

async function main() {
  await connectDB(process.env.MONGO_URI);
  const { quizzesBackfilled, attemptsMarked } = await migrateQuizBank();
  console.log(
    `Quiz bank migration complete: ${quizzesBackfilled} quiz(zes) backfilled with their bank size, ` +
      `${attemptsMarked} legacy attempt(s) marked submitted.`
  );
  await mongoose.disconnect();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(async (err) => {
    console.error('Migration failed:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  });
}
