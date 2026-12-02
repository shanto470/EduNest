import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { errMsg } from '../services/api.js';
import ErrorBox from '../components/ErrorBox.jsx';
import AuthLayout from '../components/AuthLayout.jsx';

// FR1: register as Student or Instructor.
export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const user = await register(form);
      toast.success('Welcome to EduNest!');
      navigate(user.role === 'instructor' ? '/instructor' : '/courses');
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Join EduNest and start in less than a minute.">
      <form onSubmit={submit} className="space-y-5">
        <ErrorBox message={error} />
        <div>
          <span className="label">I want to</span>
          <div className="grid grid-cols-2 gap-3">
            {[['student', '🎓', 'Learn'], ['instructor', '🧑‍🏫', 'Teach']].map(([v, icon, l]) => (
              <label key={v} className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 p-3 text-sm font-semibold transition-all active:scale-[0.98] ${form.role === v ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600 hover:border-slate-300'}`}>
                <input type="radio" name="role" value={v} checked={form.role === v} onChange={set('role')} className="sr-only" /><span className="text-lg">{icon}</span>{l}
              </label>
            ))}
          </div>
        </div>
        <div><label className="label" htmlFor="name">Full name</label><input id="name" required minLength={2} autoComplete="name" className="input" value={form.name} onChange={set('name')} /></div>
        <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" required autoComplete="email" placeholder="you@example.com" className="input" value={form.email} onChange={set('email')} /></div>
        <div><label className="label" htmlFor="password">Password</label><input id="password" type="password" required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" className="input" value={form.password} onChange={set('password')} /></div>
        <button className="btn-primary w-full !py-3" disabled={busy}>{busy ? 'Creating account...' : 'Create account'}</button>
        <p className="text-center text-sm text-slate-500">Already have an account? <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">Log in</Link></p>
      </form>
    </AuthLayout>
  );
}
