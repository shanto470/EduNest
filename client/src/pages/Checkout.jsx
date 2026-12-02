import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { get, post, errMsg } from '../services/api.js';
import useFetch from '../utils/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import Icon from '../components/Icon.jsx';
import { formatPrice, placeholderThumb } from '../utils/format.js';

// FR13 / FR14: checkout. No card details are ever collected.
export default function Checkout() {
  const { paymentId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { payment, message } from the confirm call

  const { data, loading, error, reload } = useFetch(() => get('/payments/mine'), [paymentId]);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const loaded = data.payments.find((p) => p._id === paymentId);
  if (!loaded) return <ErrorBox message="We could not find this order." />;

  // The confirm response only has the course ID. Always keep the loaded payment's full
  // course object (title, thumbnail, _id) so links never end up as /learn/undefined.
  const payment = result?.payment ? { ...loaded, ...result.payment, course: loaded.course } : loaded;
  const course = loaded.course;
  const courseId = course?._id;
  const price = formatPrice(payment.amount);

  const confirm = async (outcome) => {
    setBusy(true);
    try {
      const res = await post(`/payments/${paymentId}/confirm`, { outcome });
      setResult({ payment: res.data.payment, message: res.message });
      outcome === 'success' ? toast.success(res.message) : toast.info(res.message);
    } catch (e) {
      toast.error(errMsg(e));
      reload();
    } finally { setBusy(false); }
  };

  const retry = async () => {
    setBusy(true);
    try {
      const res = await post(`/courses/${courseId}/checkout`);
      setResult(null);
      navigate(`/checkout/${res.data.payment._id}`, { replace: true });
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-8 text-3xl font-extrabold">Checkout</h1>
      <div className="grid gap-8 lg:grid-cols-5">
        {/* Order summary */}
        <section className="card overflow-hidden lg:col-span-3">
          <h2 className="border-b border-slate-100 px-6 py-4 text-lg font-bold">Order summary</h2>
          <div className="flex gap-4 p-6">
            <img src={course?.thumbnail || placeholderThumb} alt="" onError={(e) => { e.currentTarget.src = placeholderThumb; }} className="h-24 w-40 shrink-0 rounded-xl object-cover" />
            <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">Course</p><h3 className="mt-1 line-clamp-2 text-lg font-bold text-slate-900">{course?.title}</h3></div>
          </div>
          <dl className="space-y-3 border-t border-slate-100 bg-slate-50/60 px-6 py-5 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd className="font-medium text-slate-800">{price}</dd></div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base"><dt className="font-bold text-slate-900">Total</dt><dd className="text-xl font-extrabold text-slate-900">{price}</dd></div>
          </dl>
        </section>

        {/* Action panel */}
        <section className="card p-6 lg:col-span-2 lg:self-start">
          {payment.status === 'pending' && (
            <div className="space-y-4">
              <div><h2 className="text-lg font-bold">Confirm your order</h2><p className="mt-1 text-sm text-slate-500">Complete your purchase to unlock every lesson right away.</p></div>
              <button className="btn-primary w-full !py-3.5" disabled={busy} onClick={() => confirm('success')}>
                {busy ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Processing...</> : <>Pay {price}</>}
              </button>
              <button className="btn-ghost w-full" disabled={busy} onClick={() => confirm('failure')}>Cancel payment</button>
            </div>
          )}

          {payment.status === 'succeeded' && (
            <div className="animate-fade-up space-y-4 text-center">
              <div className="mx-auto flex h-20 w-20 animate-pop items-center justify-center rounded-full bg-emerald-100 text-emerald-600"><Icon name="check" className="h-10 w-10" strokeWidth={3} /></div>
              <div><h2 className="text-xl font-bold">Payment successful</h2><p className="mt-1 text-sm text-slate-500">You now have full access to this course.</p></div>
              {payment.transactionId && <p className="rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-500">Ref: {payment.transactionId}</p>}
              <Link to={`/learn/${courseId}`} className="btn-primary w-full !py-3.5">Start learning <Icon name="arrowRight" className="h-4 w-4" /></Link>
            </div>
          )}

          {payment.status === 'failed' && (
            <div className="animate-fade-up space-y-4 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-2xl font-bold text-rose-600">!</div>
              <div><h2 className="text-xl font-bold">Payment not completed</h2><p className="mt-1 text-sm text-slate-500">{result?.message || 'This payment was not completed. You were not charged.'}</p></div>
              <button className="btn-primary w-full !py-3.5" disabled={busy} onClick={retry}>Try again</button>
              <Link to={`/courses/${courseId}`} className="block text-sm font-medium text-indigo-600 hover:text-indigo-700">Back to course</Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
