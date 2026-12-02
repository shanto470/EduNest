import { useState } from 'react';
import { Link } from 'react-router-dom';
import { post, errMsg } from '../services/api.js';
import ErrorBox from '../components/ErrorBox.jsx';
import AuthLayout from '../components/AuthLayout.jsx';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { setMessage((await post('/auth/forgot-password', { email })).message); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <AuthLayout title="Forgot your password?" subtitle="Enter your email and we will send you a link to choose a new one. The link works for 30 minutes.">
      <form onSubmit={submit} className="space-y-5">
        <ErrorBox message={error} />
        {message && <div className="animate-fade-up flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800" role="status"><span className="mt-0.5">✓</span>{message}</div>}
        <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" required placeholder="you@example.com" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <button className="btn-primary w-full !py-3" disabled={busy}>{busy ? 'Sending...' : 'Send reset link'}</button>
        <p className="text-center text-sm"><Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">← Back to log in</Link></p>
      </form>
    </AuthLayout>
  );
}
