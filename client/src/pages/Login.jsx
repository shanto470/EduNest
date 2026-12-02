import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../services/api.js';
import ErrorBox from '../components/ErrorBox.jsx';
import AuthLayout from '../components/AuthLayout.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const user = await login(form.email, form.password);
      const home = { student: '/dashboard', instructor: '/instructor', admin: '/admin' }[user.role];
      navigate(location.state?.from || home, { replace: true });
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to continue your learning.">
      <form onSubmit={submit} className="space-y-5">
        <ErrorBox message={error} />
        <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" required autoComplete="email" placeholder="you@example.com" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div>
          <div className="mb-1.5 flex items-center justify-between"><label className="text-sm font-medium text-slate-700" htmlFor="password">Password</label><Link to="/forgot-password" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">Forgot password?</Link></div>
          <input id="password" type="password" required autoComplete="current-password" placeholder="••••••••" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button className="btn-primary w-full !py-3" disabled={busy}>{busy ? 'Logging in...' : 'Log in'}</button>
        <p className="text-center text-sm text-slate-500">New to EduNest? <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">Create an account</Link></p>
      </form>
    </AuthLayout>
  );
}
