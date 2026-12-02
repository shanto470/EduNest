import { Link, useParams } from 'react-router-dom';
import { get } from '../services/api.js';
import useFetch from '../utils/useFetch.js';
import Spinner from '../components/Spinner.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import Icon from '../components/Icon.jsx';
import { formatDate } from '../utils/format.js';

// FR9: who is enrolled in this course.
export default function EnrolledStudents() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => get(`/courses/${id}/students`), [id]);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  return (
    <div className="space-y-6">
      <div>
        <Link to="/instructor" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600"><Icon name="arrowLeft" className="h-4 w-4" /> My courses</Link>
        <h1 className="mt-3 text-3xl font-extrabold">Enrolled students</h1>
        <p className="mt-1 text-slate-500">{data.course.title} · {data.students.length} enrolled</p>
      </div>
      {data.students.length === 0 ? <EmptyState emoji="👥" title="No students yet" text="Students will appear here once they enroll." /> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70"><tr>{['Student', 'Enrolled', 'Progress'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.students.map((s) => (
                <tr key={s._id} className="hover:bg-slate-50/60">
                  <td className="td"><p className="font-semibold text-slate-900">{s.name}</p><p className="text-xs text-slate-500">{s.email}</p></td>
                  <td className="td text-slate-500">{formatDate(s.enrolledAt)}</td>
                  <td className="td w-56"><ProgressBar value={s.percentage} showLabel={false} /><span className="mt-1 block text-xs text-slate-500">{s.percentage}%</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
