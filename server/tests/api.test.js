import { jest } from '@jest/globals';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { startDb, stopDb, clearDb } from './setup.js';
import app from '../app.js';
import User from '../models/User.js';
import Enrollment from '../models/Enrollment.js';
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
      title: 'Quiz one', passMark: 50,
      questions: [{ text: '1+1?', options: ['1', '2'], correctIndex: 1 }, { text: '2+2?', options: ['4', '5'], correctIndex: 0 }],
    });
    expect(q.status).toBe(201);
    const list = await api.get(`/api/courses/${course._id}/quizzes`).set(auth(st.token));
    expect(JSON.stringify(list.body)).not.toMatch(/correctIndex/);
    const attempt = await api.post(`/api/quizzes/${list.body.data.quizzes[0]._id}/attempt`).set(auth(st.token)).send({ answers: [1, 1] });
    expect(attempt.body.data).toMatchObject({ score: 1, total: 2, passed: true });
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
