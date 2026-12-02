import { Link } from 'react-router-dom';
import { get, patch, del, errMsg } from '../services/api.js';
import useFetch from '../utils/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import StatCard from '../components/StatCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ListSkeleton } from '../components/Skeleton.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import Icon from '../components/Icon.jsx';
import { formatPrice, placeholderThumb } from '../utils/format.js';

function Status({ c }) {
  if (!c.isPublished) return <span className="badge bg-slate-100 text-slate-600">Draft</span>;
  if (!c.isApproved) return <span className="badge bg-amber-100 text-amber-800">Awaiting approval</span>;
  return <span className="badge bg-emerald-100 text-emerald-700">● Live</span>;
}

export default function InstructorDashboard() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => get('/courses/mine'), []);
  const courses = data?.courses || [];

  const run = async (fn) => {
    try { const res = await fn(); toast.success(res.message); reload(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-3xl font-extrabold">My courses</h1><p className="mt-2 text-slate-500">Create, manage and publish your courses.</p></div>
        <Link to="/instructor/courses/new" className="btn-primary"><Icon name="plus" className="h-4 w-4" /> New course</Link>
      </div>

      {data && courses.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard emoji="📘" label="Courses" value={courses.length} />
          <StatCard emoji="🟢" label="Live courses" value={courses.filter((c) => c.isPublished && c.isApproved).length} tone="emerald" />
          <StatCard emoji="👩‍🎓" label="Total students" value={courses.reduce((s, c) => s + c.studentCount, 0)} tone="violet" />
        </div>
      )}

      {loading && <ListSkeleton />}
      <ErrorBox message={error} onRetry={reload} />
      {data && courses.length === 0 && <EmptyState emoji="🧑‍🏫" title="Create your first course" text="Add lessons, quizzes and a price, then publish when you are ready."><Link to="/instructor/courses/new" className="btn-primary">New course</Link></EmptyState>}

      <div className="space-y-4">
        {courses.map((c, i) => (
          <div key={c._id} className="card card-hover flex animate-fade-up flex-col gap-4 p-4 sm:flex-row sm:items-center" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
            <img src={c.thumbnail || placeholderThumb} alt="" onError={(e) => { e.currentTarget.src = placeholderThumb; }} className="h-28 w-full shrink-0 rounded-xl object-cover sm:h-20 sm:w-36" />
            <div className="min-w-0 flex-1">
              <Link to={`/courses/${c._id}`} className="block truncate text-lg font-bold text-slate-900 hover:text-indigo-600">{c.title}</Link>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-slate-500"><Status c={c} /><span className="font-medium text-slate-700">{formatPrice(c.price)}</span><span>{c.studentCount} student{c.studentCount === 1 ? '' : 's'}</span></p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to={`/instructor/courses/${c._id}/edit`} className="btn-secondary !px-4 !py-2">Edit</Link>
              <Link to={`/instructor/courses/${c._id}/students`} className="btn-secondary !px-4 !py-2">Students</Link>
              <button className="btn-secondary !px-4 !py-2" onClick={() => run(() => patch(`/courses/${c._id}/publish`, { isPublished: !c.isPublished }))}>{c.isPublished ? 'Unpublish' : 'Publish'}</button>
              <button className="btn-ghost !px-4 !py-2 !text-rose-600 hover:!bg-rose-50" onClick={() => window.confirm(`Delete "${c.title}" and all its lessons? This cannot be undone.`) && run(() => del(`/courses/${c._id}`))}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
