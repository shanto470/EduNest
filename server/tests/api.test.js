import { jest } from '@jest/globals';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { startDb, stopDb, clearDb } from './setup.js';
import app from '../app.js';
import User from '../models/User.js';
import Enrollment from '../models/Enrollment.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { migrateQuizBank } from '../scripts/migrate-quiz-bank.js';
import { extractVideoId } from '../utils/youtube.js';

const api = request(app);
const auth = (t) => ({ Authorization: `Bearer ${t}` });

async function signup(role, n = 1) {
  const email = `${role}${n}@t.com`;
  const res = await api.post('/api/auth/register').send({ name: `${role} ${n}`, email, password: 'password123', role });
  return { token: res.body.data.token, user: res.body.data.user };
}

// Instructor with a published + approved paid course that has one preview and one locked lesson.
async function setupCourse(price = 100) {
  const inst = await signup('instructor');
  const course = (await api.post('/api/courses').set(auth(inst.token)).send({ title: 'Test Course', description: 'A long enough description.', category: 'Web', price })).body.data.course;
  await api.post(`/api/courses/${course._id}/lessons`).set(auth(inst.token)).send({ title: 'Preview', textContent: 'free notes', isPreview: true });
  await api.post(`/api/courses/${course._id}/lessons`).set(auth(inst.token)).send({ title: 'Locked', youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ', textContent: 'secret notes' });
  await api.patch(`/api/courses/${course._id}/publish`).set(auth(inst.token)).send({});
  await User.create({ name: 'Admin', email: 'admin@t.com', role: 'admin', passwordHash: await bcrypt.hash('password123', 4) });
  const adminToken = (await api.post('/api/auth/login').send({ email: 'admin@t.com', password: 'password123' })).body.data.token;
  await api.patch(`/api/admin/courses/${course._id}/approve`).set(auth(adminToken)).send({ isApproved: true });
  return { inst, course, adminToken };
}

beforeAll(startDb);
afterAll(stopDb);
afterEach(clearDb);

describe('YouTube parsing', () => {
  test('accepts the four formats and rejects others', () => {
    const id = 'dQw4w9WgXcQ';
    expect(extractVideoId(`https://www.youtube.com/watch?v=${id}`)).toBe(id);
    expect(extractVideoId(`https://youtu.be/${id}`)).toBe(id);
    expect(extractVideoId(`https://www.youtube.com/embed/${id}`)).toBe(id);
    expect(extractVideoId(`https://youtube.com/shorts/${id}`)).toBe(id);
    expect(extractVideoId('https://evil.com/watch?v=dQw4w9WgXcQ')).toBeNull();
    expect(extractVideoId('javascript:alert(1)')).toBeNull();
  });
});

describe('Auth', () => {
  test('register, login, never leaks passwordHash, blocks admin self-registration', async () => {
    const reg = await api.post('/api/auth/register').send({ name: 'Sam', email: 'Sam@T.com', password: 'password123' });
    expect(reg.status).toBe(201);
    expect(JSON.stringify(reg.body)).not.toMatch(/passwordHash/);
    const login = await api.post('/api/auth/login').send({ email: 'sam@t.com', password: 'password123' });
    expect(login.status).toBe(200);
    const bad = await api.post('/api/auth/login').send({ email: 'sam@t.com', password: 'wrongpass1' });
    expect(bad.status).toBe(401);
    const admin = await api.post('/api/auth/register').send({ name: 'Eve', email: 'eve@t.com', password: 'password123', role: 'admin' });
    expect(admin.status).toBe(400);
  });

  test('password reset is generic, single-use and works', async () => {
    await signup('student');
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    const unknown = await api.post('/api/auth/forgot-password').send({ email: 'nobody@t.com' });
    const known = await api.post('/api/auth/forgot-password').send({ email: 'student1@t.com' });
    expect(unknown.body.message).toBe(known.body.message);
    const link = log.mock.calls.map((c) => c.join(' ')).join('\n').match(/reset-password\/([a-f0-9]{64})/);
    log.mockRestore();
    expect(link).toBeTruthy();
    const ok = await api.post(`/api/auth/reset-password/${link[1]}`).send({ password: 'newpassword1' });
    expect(ok.status).toBe(200);
    const reuse = await api.post(`/api/auth/reset-password/${link[1]}`).send({ password: 'another12345' });
    expect(reuse.status).toBe(400);
    const login = await api.post('/api/auth/login').send({ email: 'student1@t.com', password: 'newpassword1' });
    expect(login.status).toBe(200);
  });
});

describe('Access rules and payments', () => {
  test('anonymous sees only preview lesson content', async () => {
    const { course } = await setupCourse();
    const res = await api.get(`/api/courses/${course._id}/lessons`);
    const [preview, locked] = res.body.data.lessons;
    expect(preview.textContent).toBe('free notes');
    expect(locked.locked).toBe(true);
    expect(locked.videoId).toBeUndefined();
    expect(locked.textContent).toBeUndefined();
  });

  test('paid course: cannot free-enroll, failed payment grants nothing, success enrolls once', async () => {
    const { course } = await setupCourse(100);
    const st = await signup('student');
    expect((await api.post(`/api/courses/${course._id}/enroll`).set(auth(st.token))).status).toBe(400);

    const co = await api.post(`/api/courses/${course._id}/checkout`).set(auth(st.token));
    const payId = co.body.data.payment._id;
    const fail = await api.post(`/api/payments/${payId}/confirm`).set(auth(st.token)).send({ outcome: 'failure' });
    expect(fail.body.data.payment.status).toBe('failed');
    expect(await Enrollment.countDocuments()).toBe(0);
    expect((await api.post(`/api/payments/${payId}/confirm`).set(auth(st.token)).send({ outcome: 'success' })).status).toBe(409);

    const retry = await api.post(`/api/courses/${course._id}/checkout`).set(auth(st.token));
    const ok = await api.post(`/api/payments/${retry.body.data.payment._id}/confirm`).set(auth(st.token)).send({ outcome: 'success' });
    expect(ok.body.data.payment.status).toBe('succeeded');
    expect(ok.body.data.payment.transactionId).toMatch(/^SIM-/);
    expect(await Enrollment.countDocuments()).toBe(1);
    expect((await api.post(`/api/courses/${course._id}/checkout`).set(auth(st.token))).status).toBe(409);

    const lessons = await api.get(`/api/courses/${course._id}/lessons`).set(auth(st.token));
    expect(lessons.body.data.lessons[1].textContent).toBe('secret notes');
  });

  test("another student cannot confirm someone else's payment", async () => {
    const { course } = await setupCourse(100);
    const a = await signup('student', 1);
    const b = await signup('student', 2);
    const co = await api.post(`/api/courses/${course._id}/checkout`).set(auth(a.token));
    const res = await api.post(`/api/payments/${co.body.data.payment._id}/confirm`).set(auth(b.token)).send({ outcome: 'success' });
    expect(res.status).toBe(403);
  });

  test('unapproved courses are hidden from the catalog', async () => {
    const inst = await signup('instructor');
    const c = (await api.post('/api/courses').set(auth(inst.token)).send({ title: 'Hidden', description: 'Not approved yet at all.', category: 'Web' })).body.data.course;
    await api.post(`/api/courses/${c._id}/lessons`).set(auth(inst.token)).send({ title: 'L1', textContent: 'x' });
    await api.patch(`/api/courses/${c._id}/publish`).set(auth(inst.token)).send({});
    const list = await api.get('/api/courses');
    expect(list.body.data.total).toBe(0);
    expect((await api.get(`/api/courses/${c._id}`)).status).toBe(404);
  });
});

describe('Learning flow', () => {
  test('free enroll, complete lessons, progress %, quiz grading without leaking answers, notification on new lesson', async () => {
    const inst = await signup('instructor');
    const course = (await api.post('/api/courses').set(auth(inst.token)).send({ title: 'Free One', description: 'A free course for everyone.', category: 'Web', price: 0 })).body.data.course;
    const l1 = (await api.post(`/api/courses/${course._id}/lessons`).set(auth(inst.token)).send({ title: 'One', textContent: 'a' })).body.data.lesson;
    const l2 = (await api.post(`/api/courses/${course._id}/lessons`).set(auth(inst.token)).send({ title: 'Two', textContent: 'b' })).body.data.lesson;
    await api.patch(`/api/courses/${course._id}/publish`).set(auth(inst.token)).send({});
    await User.create({ name: 'Admin', email: 'admin@t.com', role: 'admin', passwordHash: await bcrypt.hash('password123', 4) });
    const adminToken = (await api.post('/api/auth/login').send({ email: 'admin@t.com', password: 'password123' })).body.data.token;
    await api.patch(`/api/admin/courses/${course._id}/approve`).set(auth(adminToken)).send({ isApproved: true });

    const st = await signup('student');
    expect((await api.post(`/api/courses/${course._id}/enroll`).set(auth(st.token))).status).toBe(201);
    expect((await api.post(`/api/courses/${course._id}/enroll`).set(auth(st.token))).status).toBe(409);

    const done = await api.post(`/api/lessons/${l1._id}/complete`).set(auth(st.token));
    expect(done.body.data.percentage).toBe(50);
    await api.post(`/api/lessons/${l2._id}/complete`).set(auth(st.token));
    const mine = await api.get('/api/enrollments/mine').set(auth(st.token));
    expect(mine.body.data.enrollments[0].progress.percentage).toBe(100);

    const q = await api.post(`/api/courses/${course._id}/quizzes`).set(auth(inst.token)).send({
      title: 'Quiz one', passMark: 50, questionsShown: 1,
      questions: [{ text: '1+1?', options: ['1', '2'], correctIndex: 1 }, { text: '2+2?', options: ['4', '5'], correctIndex: 0 }],
    });
    expect(q.status).toBe(201);
    const list = await api.get(`/api/courses/${course._id}/quizzes`).set(auth(st.token));
    expect(JSON.stringify(list.body)).not.toMatch(/correctIndex/);
    expect(list.body.data.quizzes[0].questions).toBeUndefined(); // the bank never leaves the server

    const quizId = list.body.data.quizzes[0]._id;
    const start = await api.post(`/api/quizzes/${quizId}/start`).set(auth(st.token));
    expect(start.status).toBe(200);
    expect(start.body.data.questions).toHaveLength(1);
    expect(JSON.stringify(start.body)).not.toMatch(/correctIndex/);
    const served = start.body.data.questions[0];
    const rightOption = served.text === '1+1?' ? 1 : 0; // pick the correct answer whichever question was rolled
    const attempt = await api.post(`/api/quizzes/${quizId}/attempt`).set(auth(st.token)).send({
      answers: [{ questionId: served._id, optionIndex: rightOption }],
    });
    expect(attempt.body.data).toMatchObject({ score: 1, total: 1, passed: true });
    expect(JSON.stringify(attempt.body)).not.toMatch(/correctIndex/);

    await api.post(`/api/courses/${course._id}/lessons`).set(auth(inst.token)).send({ title: 'Three', textContent: 'c' });
    const notes = await api.get('/api/notifications').set(auth(st.token));
    expect(notes.body.data.unreadCount).toBeGreaterThanOrEqual(2);
    expect(notes.body.data.notifications[0].message).toMatch(/Three/);
    const after = await api.get('/api/enrollments/mine').set(auth(st.token));
    expect(after.body.data.enrollments[0].progress.percentage).toBe(67);
  });

  test('instructors cannot edit other instructors\' courses; students cannot create courses', async () => {
    const a = await signup('instructor', 1);
    const b = await signup('instructor', 2);
    const st = await signup('student');
    const c = (await api.post('/api/courses').set(auth(a.token)).send({ title: 'Mine', description: 'Owned by instructor one.', category: 'Web' })).body.data.course;
    expect((await api.put(`/api/courses/${c._id}`).set(auth(b.token)).send({ title: 'Hacked' })).status).toBe(403);
    expect((await api.post('/api/courses').set(auth(st.token)).send({ title: 'Nope', description: 'Students cannot do this.', category: 'Web' })).status).toBe(403);
  });
});

describe('Quiz question bank', () => {
  const bank = [
    { text: '1+1?', options: ['1', '2'], correctIndex: 1 },
    { text: '2+2?', options: ['4', '5'], correctIndex: 0 },
  ];
  const answersFor = (questions) => {
    const correct = { '1+1?': 1, '2+2?': 0, 'Old one?': 0, 'Old two?': 1, 'Old three?': 1 };
    return questions.map((q) => ({ questionId: q._id, optionIndex: correct[q.text] }));
  };

  async function setupBankQuiz(questionsShown = 1) {
    const { inst, course } = await setupCourse(0);
    const st = await signup('student');
    expect((await api.post(`/api/courses/${course._id}/enroll`).set(auth(st.token))).status).toBe(201);
    const quiz = (
      await api.post(`/api/courses/${course._id}/quizzes`).set(auth(inst.token)).send({ title: 'Bank quiz', passMark: 50, questionsShown, questions: bank })
    ).body.data.quiz;
    return { inst, course, st, quiz };
  }

  test('create enforces bank size > questions shown', async () => {
    const { inst, course } = await setupCourse(0);
    const post = (body) => api.post(`/api/courses/${course._id}/quizzes`).set(auth(inst.token)).send(body);

    const tooSmall = await post({ title: 'Too small', questionsShown: 2, questions: bank });
    expect(tooSmall.status).toBe(400);
    expect(tooSmall.body.message).toMatch(/at least 3 questions/);

    const missing = await post({ title: 'No shown', questions: bank });
    expect(missing.status).toBe(400);
    expect(missing.body.message).toMatch(/whole number/);

    const zero = await post({ title: 'Zero shown', questionsShown: 0, questions: bank });
    expect(zero.status).toBe(400);

    const good = await post({ title: 'Fine', questionsShown: 1, questions: bank });
    expect(good.status).toBe(201);
    expect(good.body.data.quiz.questionsShown).toBe(1);
    expect(good.body.data.quiz.questionCount).toBe(2);
  });

  test('start rolls a random subset, resume keeps it, submit grades only what was served', async () => {
    const { course, st, quiz } = await setupBankQuiz(1);

    const list = await api.get(`/api/courses/${course._id}/quizzes`).set(auth(st.token));
    const meta = list.body.data.quizzes[0];
    expect(meta.questions).toBeUndefined(); // no bank for students
    expect(meta.questionsShown).toBe(1);
    expect(meta.questionCount).toBe(2);
    expect(JSON.stringify(list.body)).not.toMatch(/correctIndex/);

    const start = await api.post(`/api/quizzes/${quiz._id}/start`).set(auth(st.token));
    expect(start.status).toBe(200);
    expect(start.body.data.resumed).toBe(false);
    expect(start.body.data.questions).toHaveLength(1);
    expect(JSON.stringify(start.body)).not.toMatch(/correctIndex/);

    // Refresh mid-quiz: the same rolled questions come back, no re-roll.
    const resume = await api.post(`/api/quizzes/${quiz._id}/start`).set(auth(st.token));
    expect(resume.body.data.resumed).toBe(true);
    expect(resume.body.data.questions.map((q) => q._id)).toEqual(start.body.data.questions.map((q) => q._id));

    const served = start.body.data.questions[0];
    const doc = await Quiz.findById(quiz._id);
    const unserved = doc.questions.find((q) => String(q._id) !== String(served._id));

    // Answers for questions that were not served are rejected.
    const wrongQuestion = await api.post(`/api/quizzes/${quiz._id}/attempt`).set(auth(st.token)).send({
      answers: [{ questionId: unserved._id, optionIndex: 0 }],
    });
    expect(wrongQuestion.status).toBe(400);
    expect(wrongQuestion.body.message).toMatch(/not served/);

    // Duplicate answers are rejected.
    const dup = await api.post(`/api/quizzes/${quiz._id}/attempt`).set(auth(st.token)).send({
      answers: [{ questionId: served._id, optionIndex: 0 }, { questionId: served._id, optionIndex: 1 }],
    });
    expect(dup.status).toBe(400);

    // The server grades only the served question.
    const done = await api.post(`/api/quizzes/${quiz._id}/attempt`).set(auth(st.token)).send({ answers: answersFor([served]) });
    expect(done.body.data).toMatchObject({ score: 1, total: 1, passed: true });

    // Submitting the same attempt again is rejected.
    const again = await api.post(`/api/quizzes/${quiz._id}/attempt`).set(auth(st.token)).send({ answers: answersFor([served]) });
    expect(again.status).toBe(409);

    // A retake opens a fresh attempt with a new roll.
    const retake = await api.post(`/api/quizzes/${quiz._id}/start`).set(auth(st.token));
    expect(retake.body.data.resumed).toBe(false);
    expect(retake.body.data.questions).toHaveLength(1);
  });

  test('submitting before starting is rejected', async () => {
    const { st, quiz } = await setupBankQuiz(1);
    const res = await api.post(`/api/quizzes/${quiz._id}/attempt`).set(auth(st.token)).send({
      answers: [{ questionId: new mongoose.Types.ObjectId(), optionIndex: 0 }],
    });
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Start the quiz/);
  });

  test('migration backfills legacy quizzes and attempts, and they keep working', async () => {
    const { course } = await setupCourse(0);
    const st = await signup('student');
    await api.post(`/api/courses/${course._id}/enroll`).set(auth(st.token));

    // A pre-bank quiz: no questionsShown (raw insert skips mongoose defaults).
    const legacyQuestions = [
      { _id: new mongoose.Types.ObjectId(), text: 'Old one?', options: ['a', 'b'], correctIndex: 0 },
      { _id: new mongoose.Types.ObjectId(), text: 'Old two?', options: ['a', 'b'], correctIndex: 1 },
      { _id: new mongoose.Types.ObjectId(), text: 'Old three?', options: ['a', 'b'], correctIndex: 1 },
    ];
    const { insertedId } = await Quiz.collection.insertOne({
      course: new mongoose.Types.ObjectId(course._id), title: 'Legacy quiz', passMark: 60, questions: legacyQuestions,
    });
    // A legacy attempt: graded the moment it was created, so no status/servedQuestions.
    await QuizAttempt.collection.insertOne({
      student: new mongoose.Types.ObjectId(st.user._id), quiz: insertedId, answers: [0, 1, 1], score: 3, total: 3, passed: true, attemptedAt: new Date(),
    });

    const first = await migrateQuizBank();
    expect(first).toEqual({ quizzesBackfilled: 1, attemptsMarked: 1 });
    expect(await migrateQuizBank()).toEqual({ quizzesBackfilled: 0, attemptsMarked: 0 }); // re-running is a no-op

    const list = await api.get(`/api/courses/${course._id}/quizzes`).set(auth(st.token));
    const meta = list.body.data.quizzes.find((q) => String(q._id) === String(insertedId));
    expect(meta.questionsShown).toBe(3); // legacy quizzes keep showing their whole bank
    expect(meta.best).toEqual({ score: 3, total: 3, passed: true }); // old attempts still count

    const start = await api.post(`/api/quizzes/${insertedId}/start`).set(auth(st.token));
    expect(start.status).toBe(200);
    expect(start.body.data.questions).toHaveLength(3);
    const done = await api.post(`/api/quizzes/${insertedId}/attempt`).set(auth(st.token)).send({ answers: answersFor(start.body.data.questions) });
    expect(done.body.data).toMatchObject({ score: 3, total: 3, passed: true });
  });
});
