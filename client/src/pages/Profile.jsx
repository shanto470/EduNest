import { useState } from 'react';
import { put, errMsg } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import Avatar from '../components/Avatar.jsx';

// FR4: view and update name, bio, profile picture URL.
export default function Profile() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: user.name, bio: user.bio || '', profilePicture: user.profilePicture || '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const res = await put('/auth/profile', form);
      setUser(res.data.user);
      toast.success(res.message);
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="card flex items-center gap-5 p-6">
        <Avatar user={{ ...user, profilePicture: form.profilePicture }} size="h-20 w-20" text="text-3xl" />
        <div className="min-w-0"><h1 className="truncate text-2xl font-extrabold">{user.name}</h1><p className="truncate text-sm text-slate-500">{user.email}</p><span className="badge mt-2 bg-indigo-50 capitalize text-indigo-700">{user.role}</span></div>
      </div>
      <form onSubmit={submit} className="card space-y-5 p-6 sm:p-8">
        <h2 className="text-lg font-bold">Profile details</h2>
        <ErrorBox message={error} />
        <div><label className="label" htmlFor="name">Name</label><input id="name" required className="input" value={form.name} onChange={set('name')} /></div>
        <div><label className="label" htmlFor="bio">Bio</label><textarea id="bio" rows={4} maxLength={500} placeholder="Tell others a little about yourself" className="input" value={form.bio} onChange={set('bio')} /><p className="mt-1 text-right text-xs text-slate-400">{form.bio.length}/500</p></div>
        <div><label className="label" htmlFor="pic">Profile picture URL</label><input id="pic" type="url" placeholder="https://..." className="input" value={form.profilePicture} onChange={set('profilePicture')} /></div>
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button>
      </form>
    </div>
  );
}
