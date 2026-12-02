// Seeds the database with the admin account and demo data.
// Usage: npm run seed        (add "-- --reset" to wipe existing data first)
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Course from './models/Course.js';
import Lesson from './models/Lesson.js';
import Quiz from './models/Quiz.js';
import Enrollment from './models/Enrollment.js';
import Payment from './models/Payment.js';
import Notification from './models/Notification.js';
import QuizAttempt from './models/QuizAttempt.js';
import { extractVideoId } from './utils/youtube.js';

const reset = process.argv.includes('--reset');
const hash = (p) => bcrypt.hash(p, 12);

async function upsertUser({ name, email, password, role, bio = '' }) {
  let user = await User.findOne({ email });
  if (!user) user = await User.create({ name, email, role, bio, passwordHash: await hash(password) });
  return user;
}

async function makeCourse(instructor, data, lessons, quiz) {
  if (await Course.findOne({ title: data.title, instructor: instructor._id })) return null;
  const course = await Course.create({ ...data, instructor: instructor._id, isPublished: true, isApproved: true });
  const created = await Lesson.insertMany(
    lessons.map((l, i) => ({
      course: course._id,
      title: l.title,
      youtubeUrl: l.url || '',
      videoId: l.url ? extractVideoId(l.url) : '',
      textContent: l.text || '',
      isPreview: !!l.preview,
      order: i,
    }))
  );
  if (quiz) await Quiz.create({ course: course._id, lesson: created[0]._id, ...quiz });
  return course;
}

async function main() {
  await connectDB(process.env.MONGO_URI);
  if (reset) {
    await Promise.all([User, Course, Lesson, Quiz, Enrollment, Payment, Notification, QuizAttempt].map((m) => m.deleteMany({})));
    console.log('Existing data wiped.');
  }

  const admin = await upsertUser({
    name: 'EduNest Admin',
    email: process.env.ADMIN_EMAIL || 'admin@edunest.test',
    password: process.env.ADMIN_PASSWORD || 'Admin@12345',
    role: 'admin',
  });
  const instructor = await upsertUser({ name: 'Demo Instructor', email: 'instructor@edunest.test', password: 'Instructor@123', role: 'instructor', bio: 'Teaches web development and computer science basics.' });
  const student1 = await upsertUser({ name: 'Demo Student', email: 'student@edunest.test', password: 'Student@1234', role: 'student' });
  await upsertUser({ name: 'Second Student', email: 'student2@edunest.test', password: 'Student@1234', role: 'student' });

  // Public YouTube videos used only as demo links.
  const html = await makeCourse(
    instructor,
    { title: 'HTML & CSS for Beginners', description: 'Learn the building blocks of every website: HTML structure and CSS styling. A free course, perfect for your first steps.', category: 'Web Development', price: 0, thumbnail: 'https://images.unsplash.com/photo-1507721999472-8ed4421c4af2?w=800' },
    [
      { title: 'Welcome and course overview', text: 'In this course you will build a small web page from scratch.\n\nWhat you need: a browser and a text editor.', preview: true },
      { title: 'Your first HTML page', url: 'https://www.youtube.com/watch?v=qz0aGYrrlhU', text: 'Key idea: HTML describes structure with tags such as <h1> and <p>.', preview: true },
      { title: 'Styling with CSS', url: 'https://www.youtube.com/watch?v=1PnVor36_40', text: 'CSS selects elements and changes how they look.' },
    ],
    { title: 'HTML basics check', passMark: 60, questionsShown: 5, questions: [
      { text: 'Which tag creates the biggest heading?', options: ['<h6>', '<h1>', '<p>', '<head>'], correctIndex: 1 },
      { text: 'What does CSS control?', options: ['Page structure', 'Database queries', 'Look and layout', 'Server routing'], correctIndex: 2 },
      { text: 'HTML stands for...', options: ['HyperText Markup Language', 'High Tech Modern Language', 'Home Tool Markup Language', 'Hyperlinks and Text Markup Language'], correctIndex: 0 },
      { text: 'Which tag creates a hyperlink?', options: ['<link>', '<a>', '<href>', '<url>'], correctIndex: 1 },
      { text: 'Which CSS property changes the text color?', options: ['text-color', 'font-style', 'color', 'foreground'], correctIndex: 2 },
      { text: 'Which tag defines an ordered (numbered) list?', options: ['<ul>', '<dl>', '<ol>', '<li>'], correctIndex: 2 },
      { text: 'What does the <img> tag do?', options: ['Defines a table row', 'Inserts an image', 'Creates a text input', 'Opens a new window'], correctIndex: 1 },
      { text: 'Which length unit is relative to the parent font size?', options: ['px', 'pt', 'em', 'cm'], correctIndex: 2 },
      { text: 'Which selector targets elements with class="card"?', options: ['#card', 'card', '*', '.card'], correctIndex: 3 },
      { text: 'What does the alt attribute of an image provide?', options: ['A link target', 'A tooltip delay', 'Alignment of the image', 'Alternative text for the image'], correctIndex: 3 },
    ] }
  );
  const js = await makeCourse(
    instructor,
    { title: 'JavaScript Essentials', description: 'Variables, functions, arrays and the DOM. Everything you need before learning React. Includes a quiz after the first lesson.', category: 'Web Development', price: 499, thumbnail: 'https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?w=800' },
    [
      { title: 'What is JavaScript?', url: 'https://www.youtube.com/watch?v=W6NZfCO5SIk', text: 'JavaScript makes pages interactive.', preview: true },
      { title: 'Variables and data types', url: 'https://www.youtube.com/watch?v=W6NZfCO5SIk', text: 'Use const by default, let when the value changes.' },
      { title: 'Functions and arrays', text: 'Functions package reusable logic. Arrays hold ordered lists.' },
    ],
    { title: 'JavaScript warm-up', passMark: 50, questionsShown: 3, questions: [
      { text: 'Which keyword declares a constant?', options: ['var', 'let', 'const', 'def'], correctIndex: 2 },
      { text: 'Which method adds an item to the end of an array?', options: ['push', 'pop', 'shift', 'slice'], correctIndex: 0 },
      { text: 'Which of these is a boolean literal?', options: ['True', 'true', 'TRUE', 'boolean'], correctIndex: 1 },
      { text: 'What does Array.isArray([]) return?', options: ['false', 'true', 'undefined', '0'], correctIndex: 1 },
      { text: 'Which method removes the last item of an array and returns it?', options: ['shift', 'slice', 'pop', 'splice'], correctIndex: 2 },
      { text: 'What is typeof null?', options: ['undefined', 'number', 'null', 'object'], correctIndex: 3 },
    ] }
  );
  await makeCourse(
    instructor,
    { title: 'Intro to Data Structures', description: 'Arrays, stacks, queues and linked lists explained with simple pictures and examples.', category: 'Computer Science', price: 799, thumbnail: 'https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?w=800' },
    [{ title: 'Why data structures matter', text: 'Choosing the right structure makes programs faster and simpler.', preview: true }, { title: 'Stacks and queues', text: 'A stack is last-in-first-out. A queue is first-in-first-out.' }]
  );
  // A course waiting for admin approval, to demo FR19.
  if (!(await Course.findOne({ title: 'Python for Data Science (pending approval)' }))) {
    const pending = await Course.create({ title: 'Python for Data Science (pending approval)', description: 'A draft course that is published by the instructor but not yet approved by an admin.', category: 'Data Science', price: 0, instructor: instructor._id, isPublished: true, isApproved: false });
    await Lesson.create({ course: pending._id, title: 'Welcome', textContent: 'Coming soon.', order: 0, isPreview: true });
  }

  // Give the demo student one free course already enrolled, so the dashboard is not empty.
  if (html && !(await Enrollment.findOne({ student: student1._id, course: html._id }))) {
    await Enrollment.create({ student: student1._id, course: html._id });
  }
  console.log('\nSeed complete. Demo accounts:');
  console.log(`  admin       ${admin.email} / ${process.env.ADMIN_PASSWORD || 'Admin@12345'}`);
  console.log('  instructor  instructor@edunest.test / Instructor@123');
  console.log('  student     student@edunest.test / Student@1234');
  console.log('  student     student2@edunest.test / Student@1234');
  if (!js) console.log('(Existing demo courses were kept. Use "npm run seed -- --reset" for a clean start.)');
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
