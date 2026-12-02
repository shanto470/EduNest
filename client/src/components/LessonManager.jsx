import { useState } from 'react';
import { get, post, put, patch, del, errMsg } from '../services/api.js';
import useFetch from '../utils/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import Spinner from './Spinner.jsx';
import ErrorBox from './ErrorBox.jsx';

// Add / edit form shared by "new lesson" and "edit lesson".
function LessonForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState({ title: initial?.title || '', youtubeUrl: initial?.youtubeUrl || '', textContent: initial?.textContent || '', isPreview: !!initial?.isPreview });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const ok = await onSubmit(form);
    setBusy(false);
    if (ok && !initial) setForm({ title: '', youtubeUrl: '', textContent: '', isPreview: false });
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
      <div><label className="label">Lesson title</label><input required minLength={2} className="input" value={form.title} onChange={set('title')} /></div>
      <div>
        <label className="label">YouTube link (optional)</label>
        <input className="input" placeholder="https://www.youtube.com/watch?v=..." value={form.youtubeUrl} onChange={set('youtubeUrl')} />
        <p className="mt-1 text-xs text-slate-500">Upload your video to YouTube as Unlisted, then paste the link here.</p>
      </div>
      <div><label className="label">Text notes (optional)</label><textarea rows={4} className="input" value={form.textContent} onChange={set('textContent')} /></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isPreview} onChange={set('isPreview')} /> Free preview (anyone can watch or read this lesson)</label>
      <p className="text-xs text-slate-500">A lesson needs a video, text notes, or both.</p>
      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : submitLabel}</button>
        {onCancel && <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}

// FR6: add, edit, delete and reorder lessons.
export default function LessonManager({ courseId, onChange }) {
  const toast = useToast();
  const [editing, setEditing] = useState(null);
  const { data, loading, error, reload } = useFetch(() => get(`/courses/${courseId}/lessons`), [courseId]);

  const run = async (fn, okMsg) => {
    try { const res = await fn(); toast.success(okMsg || res.message); reload(); onChange?.(); return true; }
    catch (e) { toast.error(errMsg(e)); return false; }
  };
  const lessons = data?.lessons || [];
  const move = (i, dir) => {
    const ids = lessons.map((l) => l._id);
    [ids[i], ids[i + dir]] = [ids[i + dir], ids[i]];
    run(() => patch(`/courses/${courseId}/lessons/reorder`, { order: ids }), 'Order saved.');
  };

  return (
    <section className="card space-y-5 p-6 sm:p-8">
      <h2 className="text-lg font-bold">Lessons</h2>
      {loading && <Spinner />}
      <ErrorBox message={error} onRetry={reload} />
      {data && lessons.length === 0 && <p className="text-sm text-slate-500">No lessons yet. Add your first one below.</p>}
      <ul className="space-y-2">
        {lessons.map((l, i) => (
          <li key={l._id} className="rounded-2xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-md">
            {editing === l._id ? (
              <LessonForm initial={l} submitLabel="Save lesson" onCancel={() => setEditing(null)} onSubmit={async (f) => { const ok = await run(() => put(`/lessons/${l._id}`, f)); if (ok) setEditing(null); return ok; }} />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{i + 1}. {l.title}</p>
                  <p className="text-xs text-slate-500">{l.videoId ? '▶ Video' : ''}{l.videoId && l.textContent ? ' + ' : ''}{l.textContent ? '📝 Notes' : ''}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <label className="mr-2 flex items-center gap-1 text-xs"><input type="checkbox" checked={l.isPreview} onChange={(e) => run(() => put(`/lessons/${l._id}`, { isPreview: e.target.checked }), 'Preview setting saved.')} /> Preview</label>
                  <button className="btn-secondary !px-3 !py-1.5" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
                  <button className="btn-secondary !px-3 !py-1.5" disabled={i === lessons.length - 1} onClick={() => move(i, 1)} aria-label="Move down">↓</button>
                  <button className="btn-secondary !px-3 !py-1.5" onClick={() => setEditing(l._id)}>Edit</button>
                  <button className="btn-ghost !px-3 !py-1.5 !text-rose-600 hover:!bg-rose-50" onClick={() => window.confirm(`Delete lesson "${l.title}"?`) && run(() => del(`/lessons/${l._id}`))}>Delete</button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
      <div>
        <h3 className="mb-2 font-semibold">Add a lesson</h3>
        <LessonForm submitLabel="Add lesson" onSubmit={(f) => run(() => post(`/courses/${courseId}/lessons`, f))} />
      </div>
    </section>
  );
}
