import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { get, post, put, patch, errMsg } from '../services/api.js';
import useFetch from '../utils/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import LessonManager from '../components/LessonManager.jsx';
import QuizBuilder from '../components/QuizBuilder.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import Icon from '../components/Icon.jsx';
import { CATEGORIES } from '../utils/constants.js';

const empty = { title: '', description: '', category: CATEGORIES[0], thumbnail: '', price: 0 };

// FR5 / FR6 / FR7 / FR8: one page to create a course, set the price, manage lessons and quizzes, and publish.
export default function CourseEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);

  const { data, loading, error, reload } = useFetch(() => (id ? get(`/courses/${id}`) : Promise.resolve(null)), [id]);
  const course = data?.course;
  useEffect(() => {
    if (course) setForm({ title: course.title, description: course.description, category: course.category, thumbnail: course.thumbnail || '', price: course.price });
    else if (!id) setForm(empty);
  }, [course, id]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...form, price: Number(form.price) };
      if (id) { const res = await put(`/courses/${id}`, body); toast.success(res.message); reload(); }
      else { const res = await post('/courses', body); toast.success('Course created. Now add some lessons.'); navigate(`/instructor/courses/${res.data.course._id}/edit`, { replace: true }); }
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  const togglePublish = async () => {
    try { const res = await patch(`/courses/${id}/publish`, { isPublished: !course.isPublished }); toast.success(res.message); reload(); }
    catch (err) { toast.error(errMsg(err)); }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link to="/instructor" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600"><Icon name="arrowLeft" className="h-4 w-4" /> My courses</Link>
          <h1 className="mt-3 text-3xl font-extrabold">{id ? 'Edit course' : 'New course'}</h1>
        </div>
        {course && (
          <div className="flex flex-wrap items-center gap-2">
            <span className={`badge ${course.isPublished ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{course.isPublished ? 'Published' : 'Draft'}</span>
            <span className={`badge ${course.isApproved ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>{course.isApproved ? 'Approved' : 'Awaiting approval'}</span>
            <button className={course.isPublished ? 'btn-secondary' : 'btn-primary'} onClick={togglePublish}>{course.isPublished ? 'Unpublish' : 'Publish'}</button>
            <Link to={`/instructor/courses/${id}/students`} className="btn-secondary">Students</Link>
          </div>
        )}
      </div>

      <form onSubmit={save} className="card space-y-5 p-6 sm:p-8">
        <h2 className="text-lg font-bold">Course details</h2>
        <div><label className="label" htmlFor="title">Title</label><input id="title" required minLength={3} className="input" value={form.title} onChange={set('title')} /></div>
        <div><label className="label" htmlFor="desc">Description</label><textarea id="desc" required minLength={10} rows={5} className="input" value={form.description} onChange={set('description')} /></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label className="label" htmlFor="cat">Category</label><select id="cat" className="input" value={form.category} onChange={set('category')}>{[...new Set([form.category, ...CATEGORIES])].map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="label" htmlFor="price">Price (0 = free)</label><input id="price" type="number" min={0} step="any" required className="input" value={form.price} onChange={set('price')} /></div>
        </div>
        <div><label className="label" htmlFor="thumb">Thumbnail image URL</label><input id="thumb" type="url" placeholder="https://..." className="input" value={form.thumbnail} onChange={set('thumbnail')} /></div>
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : id ? 'Save changes' : 'Create course'}</button>
      </form>

      {id ? (
        <>
          <LessonManager courseId={id} />
          <QuizBuilder courseId={id} />
        </>
      ) : (
        <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">After creating the course you can add lessons and quizzes.</p>
      )}
    </div>
  );
}
