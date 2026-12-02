import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { get } from '../services/api.js';
import useFetch from '../utils/useFetch.js';
import { useAuth } from '../context/AuthContext.jsx';
import CourseCard from '../components/CourseCard.jsx';
import { CourseGridSkeleton } from '../components/Skeleton.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import Icon from '../components/Icon.jsx';
import { CATEGORIES } from '../utils/constants.js';

const CATEGORY_EMOJI = { 'Web Development': '💻', 'Computer Science': '🧠', 'Data Science': '📊', Design: '🎨', Business: '📈', Language: '🗣️', Other: '✨' };
const FEATURES = [
  { emoji: '🎬', title: 'Learn by watching', text: 'Clear video lessons with written notes beside every lesson, so you can watch, read and revisit anytime.' },
  { emoji: '🎯', title: 'Stay on track', text: 'Mark lessons complete and see your progress grow on every course you take.' },
  { emoji: '🧪', title: 'Test yourself', text: 'Quick quizzes give instant scores so you know what you have mastered.' },
];

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const { data, loading, error, reload } = useFetch(() => get('/courses?page=1'), []);

  const submit = (e) => { e.preventDefault(); navigate(q.trim() ? `/courses?search=${encodeURIComponent(q.trim())}` : '/courses'); };

  return (
    <div className="space-y-20">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-16 text-center sm:px-12 sm:py-24">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 animate-float rounded-full bg-indigo-600/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-16 h-[28rem] w-[28rem] animate-float rounded-full bg-fuchsia-600/30 blur-3xl [animation-delay:-4s]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:28px_28px]" />
        <div className="relative mx-auto max-w-3xl">
          <span className="badge mb-6 border border-white/15 bg-white/10 px-4 py-1.5 text-indigo-100 backdrop-blur">✨ Free and paid courses for every learner</span>
          <h1 className="text-4xl font-extrabold leading-[1.1] !text-white sm:text-6xl">
            Learn new skills,<br /><span className="bg-linear-to-r from-indigo-300 via-violet-300 to-fuchsia-300 bg-clip-text text-transparent">at your own pace</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-base text-slate-300 sm:text-lg">Expert-led video lessons, clear notes and quizzes that help you remember. Start learning today.</p>
          <form onSubmit={submit} className="mx-auto mt-9 flex max-w-xl flex-col gap-3 rounded-2xl bg-white p-2 shadow-2xl shadow-indigo-950/40 sm:flex-row">
            <label className="flex flex-1 items-center gap-3 px-3">
              <Icon name="search" className="h-5 w-5 shrink-0 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you want to learn?" aria-label="Search courses" className="w-full bg-transparent py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400" />
            </label>
            <button className="btn-primary !rounded-xl px-7">Search</button>
          </form>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {!user && <Link to="/register" className="text-sm font-semibold text-white underline-offset-4 hover:underline">Create a free account →</Link>}
            {user?.role === 'student' && <Link to="/dashboard" className="text-sm font-semibold text-white underline-offset-4 hover:underline">Continue learning →</Link>}
            {user?.role === 'instructor' && <Link to="/instructor" className="text-sm font-semibold text-white underline-offset-4 hover:underline">Go to your courses →</Link>}
            {user?.role === 'admin' && <Link to="/admin" className="text-sm font-semibold text-white underline-offset-4 hover:underline">Open admin dashboard →</Link>}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="grid gap-6 md:grid-cols-3">
        {FEATURES.map((f, i) => (
          <div key={f.title} className="card card-hover animate-fade-up p-7" style={{ animationDelay: `${i * 90}ms` }}>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-2xl">{f.emoji}</span>
            <h3 className="mt-5 text-lg font-bold">{f.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">{f.text}</p>
          </div>
        ))}
      </section>

      {/* Categories */}
      <section>
        <div className="mb-8"><h2 className="text-2xl font-extrabold sm:text-3xl">Browse by category</h2><p className="mt-1 text-slate-500">Find the subject that fits your goals.</p></div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {CATEGORIES.map((c) => (
            <Link key={c} to={`/courses?category=${encodeURIComponent(c)}`} className="card card-hover group flex items-center gap-3 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xl transition group-hover:scale-110 group-hover:bg-indigo-50">{CATEGORY_EMOJI[c] || '📘'}</span>
              <span className="text-sm font-semibold text-slate-800">{c}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Latest courses */}
      <section>
        <div className="mb-8 flex items-end justify-between gap-4">
          <div><h2 className="text-2xl font-extrabold sm:text-3xl">Latest courses</h2><p className="mt-1 text-slate-500">Fresh from our instructors.</p></div>
          <Link to="/courses" className="hidden items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:gap-2.5 sm:flex">View all <Icon name="arrowRight" className="h-4 w-4" /></Link>
        </div>
        {loading && <CourseGridSkeleton />}
        <ErrorBox message={error} onRetry={reload} />
        {data && data.courses.length === 0 && <EmptyState emoji="🚀" title="Courses are coming soon" text="Check back shortly, new courses are on the way." />}
        {data && data.courses.length > 0 && <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.courses.slice(0, 6).map((c) => <CourseCard key={c._id} course={c} />)}</div>}
      </section>

      {/* Instructor CTA */}
      {user?.role !== 'instructor' && user?.role !== 'admin' && (
        <section className="relative overflow-hidden rounded-[2rem] bg-linear-to-br from-indigo-600 to-violet-700 px-6 py-14 text-center text-white sm:px-12">
          <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <h2 className="relative text-3xl font-extrabold !text-white">Share what you know</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-indigo-100">Create a course, add your lessons and quizzes, and reach learners who are ready to grow.</p>
          <Link to={user ? '/profile' : '/register'} className="btn-light relative mt-7">{user ? 'View your profile' : 'Become an instructor'} <Icon name="arrowRight" className="h-4 w-4" /></Link>
        </section>
      )}
    </div>
  );
}
