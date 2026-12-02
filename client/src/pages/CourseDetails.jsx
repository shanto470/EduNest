import { useState } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { get, post, errMsg } from '../services/api.js';
import useFetch from '../utils/useFetch.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import YouTubeEmbed from '../components/YouTubeEmbed.jsx';
import Icon from '../components/Icon.jsx';
import Avatar from '../components/Avatar.jsx';
import { formatPrice, placeholderThumb } from '../utils/format.js';

// FR11: details + free preview. Locked lessons show title only (the server never sends their content).
export default function CourseDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [openLesson, setOpenLesson] = useState(null);

  const { data, loading, error, reload } = useFetch(async () => {
    const [detail, lessons] = await Promise.all([get(`/courses/${id}`), get(`/courses/${id}/lessons`)]);
    return { ...detail, lessons: lessons.lessons };
  }, [id, user?._id]);

  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const { course, lessons, lessonCount, studentCount, isEnrolled, isOwner } = data;
  const free = course.price <= 0;

  const requireLogin = () => navigate('/login', { state: { from: location.pathname } });
  const enroll = async () => {
    if (!user) return requireLogin();
    setBusy(true);
    try {
      const res = await post(`/courses/${id}/enroll`);
      toast.success(res.message);
      navigate(`/learn/${id}`);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const buy = async () => {
    if (!user) return requireLogin();
    setBusy(true);
    try {
      const res = await post(`/courses/${id}/checkout`);
      navigate(`/checkout/${res.data.payment._id}`);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  let action;
  if (user?.role === 'admin' || isOwner) {
    action = <Link to={`/learn/${id}`} className="btn-primary w-full !py-3.5">Open course content</Link>;
  } else if (user && user.role !== 'student') {
    action = <p className="rounded-xl bg-slate-50 p-3 text-center text-sm text-slate-500">Only student accounts can enroll.</p>;
  } else if (isEnrolled) {
    action = <Link to={`/learn/${id}`} className="btn-primary w-full !py-3.5">Go to course <Icon name="arrowRight" className="h-4 w-4" /></Link>;
  } else if (free) {
    action = <button className="btn-primary w-full !py-3.5" disabled={busy} onClick={enroll}>{busy ? 'Enrolling...' : 'Enroll for free'}</button>;
  } else {
    action = <button className="btn-primary w-full !py-3.5" disabled={busy} onClick={buy}>{busy ? 'Please wait...' : `Buy now · ${formatPrice(course.price)}`}</button>;
  }

  return (
    <div className="space-y-8">
      {/* Header banner */}
      <section className="relative overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-10 sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-indigo-600/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-fuchsia-600/20 blur-3xl" />
        <div className="relative max-w-3xl">
          <Link to="/courses" className="mb-5 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"><Icon name="arrowLeft" className="h-4 w-4" /> All courses</Link>
          <span className="badge mb-4 border border-white/15 bg-white/10 text-indigo-100">{course.category}</span>
          <h1 className="text-3xl font-extrabold leading-tight !text-white sm:text-5xl">{course.title}</h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-300">
            <span className="flex items-center gap-2"><Avatar user={course.instructor} size="h-7 w-7" text="text-xs" />{course.instructor?.name}</span>
            <span>{lessonCount} lesson{lessonCount === 1 ? '' : 's'}</span>
            <span>{studentCount} student{studentCount === 1 ? '' : 's'}</span>
          </div>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          {!(course.isPublished && course.isApproved) && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">This course is not public yet. Published: {String(course.isPublished)}, approved: {String(course.isApproved)}.</div>
          )}
          <section className="card p-6 sm:p-8">
            <h2 className="text-xl font-bold">About this course</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-600">{course.description}</p>
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5"><h2 className="text-xl font-bold">Course content</h2><span className="text-sm text-slate-500">{lessonCount} lesson{lessonCount === 1 ? '' : 's'}</span></div>
            <ul className="divide-y divide-slate-100">
              {lessons.length === 0 && <li className="px-6 py-8 text-center text-sm text-slate-500">No lessons yet.</li>}
              {lessons.map((l, i) => {
                const previewable = !l.locked && l.isPreview && !isEnrolled && !isOwner;
                return (
                  <li key={l._id} className="px-6 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-4">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">{i + 1}</span>
                        <span className="truncate text-sm font-semibold text-slate-800">{l.title}</span>
                      </div>
                      {l.locked ? (
                        <span className="badge bg-slate-100 text-slate-500"><Icon name="lock" className="h-3.5 w-3.5" /> Locked</span>
                      ) : previewable ? (
                        <button className="badge cursor-pointer bg-emerald-100 text-emerald-700 hover:bg-emerald-200" onClick={() => setOpenLesson(openLesson === l._id ? null : l._id)}>
                          <Icon name="play" className="h-3 w-3" /> {openLesson === l._id ? 'Hide preview' : 'Free preview'}
                        </button>
                      ) : (
                        <span className="badge bg-indigo-50 text-indigo-700">Available</span>
                      )}
                    </div>
                    {openLesson === l._id && !l.locked && (
                      <div className="mt-4 animate-fade-up space-y-3">
                        {l.videoId && <YouTubeEmbed videoId={l.videoId} />}
                        {l.textContent && <p className="whitespace-pre-line rounded-2xl bg-slate-50 p-5 text-sm leading-relaxed text-slate-700">{l.textContent}</p>}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          {course.instructor?.bio && (
            <section className="card flex gap-4 p-6 sm:p-8">
              <Avatar user={course.instructor} size="h-14 w-14" text="text-xl" />
              <div><h3 className="text-lg font-bold">About the instructor</h3><p className="text-sm font-medium text-indigo-600">{course.instructor.name}</p><p className="mt-2 text-sm leading-relaxed text-slate-600">{course.instructor.bio}</p></div>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card overflow-hidden">
            <img src={course.thumbnail || placeholderThumb} alt="" onError={(e) => { e.currentTarget.src = placeholderThumb; }} className="aspect-video w-full object-cover" />
            <div className="space-y-5 p-6">
              <p className="text-4xl font-extrabold text-slate-900">{free ? 'Free' : formatPrice(course.price)}</p>
              {action}
              <ul className="space-y-2.5 border-t border-slate-100 pt-5 text-sm text-slate-600">
                {[`${lessonCount} lesson${lessonCount === 1 ? '' : 's'}`, 'Video lessons and written notes', 'Quizzes to test yourself', 'Track your progress'].map((t) => (
                  <li key={t} className="flex items-center gap-3"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"><Icon name="check" className="h-3 w-3" strokeWidth={3} /></span>{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
