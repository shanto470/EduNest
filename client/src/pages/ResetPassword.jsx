import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { post, errMsg } from '../services/api.js';
import ErrorBox from '../components/ErrorBox.jsx';
import AuthLayout from '../components/AuthLayout.jsx';

export default function ResetPassword() {
  const { token } = useParams();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return setError('The two passwords do not match.');
    setBusy(true); setError('');
    try { await post(`/auth/reset-password/${token}`, { password: form.password }); setDone(true); }
    catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  if (done) {
    return (
      <AuthLayout title="Password updated" subtitle="You can now log in with your new password.">
        <div className="space-y-5 text-center">
          <div className="mx-auto flex h-16 w-16 animate-pop items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-600">✓</div>
          <Link to="/login" className="btn-primary w-full !py-3">Go to log in</Link>
        </div>
      </AuthLayout>
    );
  }
  return (
    <AuthLayout title="Choose a new password" subtitle="Pick something strong that you have not used before.">
      <form onSubmit={submit} className="space-y-5">
        <ErrorBox message={error} />
        <div><label className="label" htmlFor="pw">New password</label><input id="pw" type="password" required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
        <div><label className="label" htmlFor="pw2">Confirm password</label><input id="pw2" type="password" required minLength={8} autoComplete="new-password" className="input" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} /></div>
        <button className="btn-primary w-full !py-3" disabled={busy}>{busy ? 'Saving...' : 'Update password'}</button>
        <p className="text-center text-sm"><Link to="/forgot-password" className="font-semibold text-indigo-600 hover:text-indigo-700">Need a new link?</Link></p>
      </form>
    </AuthLayout>
  );
}
