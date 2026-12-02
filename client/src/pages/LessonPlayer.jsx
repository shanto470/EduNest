import { useEffect, useState, useCallback } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { get, post, errMsg } from '../services/api.js';
import useFetch from '../utils/useFetch.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import YouTubePlayer from '../components/YouTubePlayer.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import Icon from '../components/Icon.jsx';

// FR16 / FR17: watch lessons, read notes, mark complete, see progress.
export default function LessonPlayer() {
  const { courseId, lessonId } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const isStudent = user.role === 'student';
  const [completed, setCompleted] = useState([]);
  const [busy, setBusy] = useState(false);

  const { data, loading, error, reload } = useFetch(async () => {
    const [detail, lessonData] = await Promise.all([get(`/courses/${courseId}`), get(`/courses/${courseId}/lessons`)]);
    const quizzes = lessonData.hasFullAccess ? (await get(`/courses/${courseId}/quizzes`)).quizzes : [];
    return { course: detail.course, ...lessonData, quizzes };
  }, [courseId]);

  useEffect(() => { if (data) setCompleted(data.completedLessons.map(String)); }, [data]);

  const lessons = data?.lessons || [];
  const current = lessons.find((l) => l._id === lessonId) || lessons.find((l) => !completed.includes(l._id)) || lessons[0];
  const index = lessons.findIndex((l) => l._id === current?._id);
  const percentage = lessons.length ? Math.round((completed.length / lessons.length) * 100) : 0;
  const isDone = current && completed.includes(current._id);

  const markComplete = useCallback(async (silent) => {
    if (!isStudent || !current || completed.includes(current._id)) return;
    setBusy(true);
    try {
      const res = await post(`/lessons/${current._id}/complete`);
      setCompleted(res.data.completedLessons.map(String));
      silent ? toast.info('Video finished: lesson marked complete.') : toast.success(res.message);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  }, [isStudent, current, completed, toast]);

  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data.hasFullAccess) return <Navigate to={`/courses/${courseId}`} replace />;
  if (lessons.length === 0) return <div className="card p-10 text-center text-slate-500">This course has no lessons yet. <Link className="font-semibold text-indigo-600" to={`/courses/${courseId}`}>Back to course</Link></div>;

  const go = (l) => navigate(`/learn/${courseId}/lesson/${l._id}`);
  const lessonQuizzes = data.quizzes.filter((q) => q.lesson === current._id);

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div>
          <Link to={`/courses/${courseId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600"><Icon name="arrowLeft" className="h-4 w-4" /> {data.course.title}</Link>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-indigo-600">Lesson {index + 1} of {lessons.length}</p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">{current.title}</h1>
        </div>

        <div key={current._id} className="animate-fade-up space-y-6">
          {current.videoId && <YouTubePlayer videoId={current.videoId} onEnded={isStudent ? () => markComplete(true) : undefined} />}
          {current.textContent && (
            <div className="card p-6 sm:p-8">
              <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><Icon name="document" className="h-5 w-5 text-indigo-600" /> Lesson notes</h2>
              <p className="whitespace-pre-line leading-relaxed text-slate-600">{current.textContent}</p>
            </div>
          )}
          {lessonQuizzes.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-indigo-100 bg-indigo-50 p-4 text-sm">
              <span className="text-xl">🧪</span><span className="font-medium text-indigo-900">Quiz for this lesson:</span>
              {isStudent ? lessonQuizzes.map((q) => <Link key={q._id} to={`/learn/${courseId}/quiz/${q._id}`} className="btn-primary !px-4 !py-1.5">{q.title}</Link>) : lessonQuizzes.map((q) => <span key={q._id} className="font-semibold">{q.title}</span>)}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button className="btn-secondary" disabled={index <= 0} onClick={() => go(lessons[index - 1])}><Icon name="arrowLeft" className="h-4 w-4" /> Previous</button>
          {isStudent && (
            <button className={isDone ? 'btn bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'btn-primary'} disabled={busy || isDone} onClick={() => markComplete(false)}>
              {isDone ? <><Icon name="check" className="h-4 w-4" strokeWidth={3} /> Completed</> : busy ? 'Saving...' : 'Mark as complete'}
            </button>
          )}
          <button className="btn-secondary" disabled={index >= lessons.length - 1} onClick={() => go(lessons[index + 1])}>Next <Icon name="arrowRight" className="h-4 w-4" /></button>
        </div>
      </div>

      <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
        {isStudent && <div className="card p-5"><ProgressBar value={percentage} /></div>}
        <div className="card overflow-hidden">
          <h2 className="border-b border-slate-100 px-5 py-4 font-bold">Course content</h2>
          <ul className="max-h-[26rem] divide-y divide-slate-100 overflow-y-auto">
            {lessons.map((l, i) => {
              const done = completed.includes(l._id);
              const active = l._id === current._id;
              return (
                <li key={l._id}>
                  <button onClick={() => go(l)} className={`flex w-full items-center gap-3 px-5 py-3.5 text-left text-sm transition-colors ${active ? 'bg-indigo-50 font-semibold text-indigo-700' : 'text-slate-700 hover:bg-slate-50'}`}>
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${done ? 'bg-emerald-500 text-white' : active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{done ? <Icon name="check" className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}</span>
                    <span className="line-clamp-2">{l.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        {data.quizzes.length > 0 && (
          <div className="card overflow-hidden">
            <h2 className="border-b border-slate-100 px-5 py-4 font-bold">Quizzes</h2>
            <ul className="divide-y divide-slate-100">
              {data.quizzes.map((q) => {
                const inner = (
                  <>
                    <span className="min-w-0"><span className="block truncate font-medium text-slate-800">{q.title}</span><span className="text-xs text-slate-400">{q.questions.length} questions</span></span>
                    {q.best && <span className={`badge shrink-0 ${q.best.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>Best {q.best.score}/{q.best.total}</span>}
                  </>
                );
                return <li key={q._id}>{isStudent ? <Link to={`/learn/${courseId}/quiz/${q._id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm transition-colors hover:bg-slate-50">{inner}</Link> : <div className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm">{inner}</div>}</li>;
              })}
            </ul>
          </div>
        )}
      </aside>
    </div>
  );
}
