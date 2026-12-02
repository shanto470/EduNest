import { Link } from 'react-router-dom';
import { get } from '../services/api.js';
import useFetch from '../utils/useFetch.js';
import { ListSkeleton } from '../components/Skeleton.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import { formatPrice, formatDateTime } from '../utils/format.js';

const badge = { succeeded: 'bg-emerald-100 text-emerald-700', failed: 'bg-rose-100 text-rose-700', pending: 'bg-amber-100 text-amber-800' };
const label = { succeeded: 'Paid', failed: 'Not completed', pending: 'Pending' };

export default function MyPayments() {
  const { data, loading, error, reload } = useFetch(() => get('/payments/mine'), []);
  return (
    <div>
      <div className="mb-8"><h1 className="text-3xl font-extrabold">Payments</h1><p className="mt-2 text-slate-500">Your purchase history.</p></div>
      {loading && <ListSkeleton rows={3} />}
      <ErrorBox message={error} onRetry={reload} />
      {data && data.payments.length === 0 && <EmptyState emoji="🧾" title="No payments yet" text="When you purchase a course it will appear here."><Link to="/courses" className="btn-primary">Browse courses</Link></EmptyState>}
      {data && data.payments.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70"><tr>{['Course', 'Amount', 'Status', 'Date', 'Reference'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.payments.map((p) => (
                <tr key={p._id} className="transition-colors hover:bg-slate-50/60">
                  <td className="td font-semibold text-slate-900">{p.course ? <Link className="hover:text-indigo-600" to={`/courses/${p.course._id}`}>{p.course.title}</Link> : 'Removed course'}</td>
                  <td className="td font-medium">{formatPrice(p.amount)}</td>
                  <td className="td"><span className={`badge ${badge[p.status]}`}>{label[p.status]}</span>{p.status === 'pending' && <Link to={`/checkout/${p._id}`} className="ml-3 text-xs font-semibold text-indigo-600 hover:underline">Continue</Link>}</td>
                  <td className="td text-slate-500">{formatDateTime(p.paidAt || p.createdAt)}</td>
                  <td className="td font-mono text-xs text-slate-400">{p.transactionId || '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
