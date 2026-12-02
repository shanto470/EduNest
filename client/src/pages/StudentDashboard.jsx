import { Link } from 'react-router-dom';
import { get } from '../services/api.js';
import useFetch from '../utils/useFetch.js';
import { useAuth } from '../context/AuthContext.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import StatCard from '../components/StatCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { CourseGridSkeleton } from '../components/Skeleton.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import Icon from '../components/Icon.jsx';
import { placeholderThumb } from '../utils/format.js';

// FR15: My Courses with progress bars.
export default function StudentDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => get('/enrollments/mine'), []);
  const list = data?.enrollments || [];
  const completed = list.filter((e) => e.progress.percentage === 100).length;
  const avg = list.length ? Math.round(list.reduce((s, e) => s + e.progress.percentage, 0) / list.length) : 0;

  return (
    <div className="space-y-8">
      <div><h1 className="text-3xl font-extrabold">Hi, {user.name.split(' ')[0]} 👋</h1><p className="mt-2 text-slate-500">Pick up where you left off.</p></div>

      {data && list.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard emoji="📚" label="Enrolled courses" value={list.length} />
          <StatCard emoji="🏆" label="Completed" value={completed} tone="emerald" />
          <StatCard emoji="⚡" label="Average progress" value={`${avg}%`} tone="violet" />
        </div>
      )}

      {loading && <CourseGridSkeleton count={3} />}
      <ErrorBox message={error} onRetry={reload} />
      {data && list.length === 0 && <EmptyState emoji="🎓" title="Start your first course" text="You have not enrolled in any course yet. Find something you love."><Link to="/courses" className="btn-primary">Browse courses</Link></EmptyState>}
      {data && list.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((e, i) => (
            <div key={e._id} className="card card-hover flex animate-fade-up flex-col overflow-hidden" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
              <Link to={`/learn/${e.course._id}`} className="relative block aspect-video overflow-hidden bg-slate-100">
                <img src={e.course.thumbnail || placeholderThumb} alt="" onError={(ev) => { ev.currentTarget.src = placeholderThumb; }} className="h-full w-full object-cover transition duration-500 hover:scale-105" />
                {e.progress.percentage === 100 && <span className="badge absolute right-3 top-3 bg-emerald-500 text-white shadow-md">✓ Completed</span>}
              </Link>
              <div className="flex flex-1 flex-col gap-4 p-5">
                <div><h3 className="line-clamp-2 font-bold text-slate-900">{e.course.title}</h3><p className="mt-1 text-sm text-slate-500">{e.course.instructor?.name}</p></div>
                <ProgressBar value={e.progress.percentage} />
                <Link to={`/learn/${e.course._id}`} className="btn-primary mt-auto">{e.progress.percentage === 100 ? 'Review course' : e.progress.percentage > 0 ? 'Continue learning' : 'Start learning'} <Icon name="arrowRight" className="h-4 w-4" /></Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
