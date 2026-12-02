import { useState } from 'react';
import { Link } from 'react-router-dom';
import { get, patch, del, errMsg } from '../services/api.js';
import useFetch from '../utils/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import Spinner from '../components/Spinner.jsx';
import StatCard from '../components/StatCard.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import { formatPrice, formatDate } from '../utils/format.js';

const Tab = ({ active, onClick, children }) => (
  <button onClick={onClick} className={`rounded-lg px-5 py-2 text-sm font-semibold transition-all ${active ? 'bg-white text-indigo-700 shadow' : 'text-slate-500 hover:text-slate-800'}`}>{children}</button>
);

// FR19 / FR20: manage users and courses, see platform statistics.
export default function AdminDashboard() {
  const toast = useToast();
  const [tab, setTab] = useState('stats');
  const stats = useFetch(() => get('/admin/stats'), []);
  const courses = useFetch(() => get('/admin/courses'), []);
  const users = useFetch(() => get('/admin/users'), []);

  const run = async (fn, reloaders) => {
    try { const res = await fn(); toast.success(res.message); reloaders.forEach((r) => r()); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl font-extrabold">Admin dashboard</h1><p className="mt-2 text-slate-500">Manage users, courses and see how the platform is doing.</p></div>
      <div className="inline-flex gap-1 rounded-xl bg-slate-200/70 p-1"><Tab active={tab === 'stats'} onClick={() => setTab('stats')}>Statistics</Tab><Tab active={tab === 'courses'} onClick={() => setTab('courses')}>Courses</Tab><Tab active={tab === 'users'} onClick={() => setTab('users')}>Users</Tab></div>

      {tab === 'stats' && (
        <>
          {stats.loading && <Spinner />}
          <ErrorBox message={stats.error} onRetry={stats.reload} />
          {stats.data && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[['👥', 'Users', stats.data.users], ['📘', 'Courses', stats.data.courses], ['🎓', 'Enrollments', stats.data.enrollments], ['💳', `Payments received (${stats.data.payments.count})`, `${stats.data.payments.currency} ${stats.data.payments.total}`]].map(([emoji, label, value]) => <StatCard key={label} emoji={emoji} label={label} value={value} />)}
            </div>
          )}
        </>
      )}

      {tab === 'courses' && (
        <>
          {courses.loading && <Spinner />}
          <ErrorBox message={courses.error} onRetry={courses.reload} />
          {courses.data && (
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70"><tr>{['Course', 'Instructor', 'Price', 'Status', 'Actions'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {courses.data.courses.map((c) => (
                    <tr key={c._id}>
                      <td className="td font-semibold text-slate-900"><Link className="hover:text-indigo-600" to={`/courses/${c._id}`}>{c.title}</Link></td>
                      <td className="td">{c.instructor?.name}</td>
                      <td className="td">{formatPrice(c.price)}</td>
                      <td className="td space-x-1">
                        <span className={`badge ${c.isPublished ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{c.isPublished ? 'Published' : 'Draft'}</span>
                        <span className={`badge ${c.isApproved ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>{c.isApproved ? 'Approved' : 'Not approved'}</span>
                      </td>
                      <td className="td space-x-2">
                        <button className="btn-secondary !px-3 !py-1.5" onClick={() => run(() => patch(`/admin/courses/${c._id}/approve`, { isApproved: !c.isApproved }), [courses.reload])}>{c.isApproved ? 'Unapprove' : 'Approve'}</button>
                        <button className="btn-ghost !px-3 !py-1.5 !text-rose-600 hover:!bg-rose-50" onClick={() => window.confirm(`Remove "${c.title}" permanently?`) && run(() => del(`/admin/courses/${c._id}`), [courses.reload, stats.reload])}>Remove</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {tab === 'users' && (
        <>
          {users.loading && <Spinner />}
          <ErrorBox message={users.error} onRetry={users.reload} />
          {users.data && (
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70"><tr>{['Name', 'Email', 'Role', 'Joined', 'Status', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {users.data.users.map((u) => (
                    <tr key={u._id}>
                      <td className="td font-semibold text-slate-900">{u.name}</td><td className="td">{u.email}</td><td className="td capitalize">{u.role}</td><td className="td">{formatDate(u.createdAt)}</td>
                      <td className="td"><span className={`badge ${u.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{u.isActive ? 'Active' : 'Deactivated'}</span></td>
                      <td className="td">{u.role !== 'admin' && <button className="btn-secondary !px-3 !py-1.5" onClick={() => run(() => patch(`/admin/users/${u._id}/toggle`), [users.reload])}>{u.isActive ? 'Deactivate' : 'Activate'}</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
