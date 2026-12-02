import { useState } from 'react';
import { get, post, errMsg } from '../services/api.js';
import useFetch from '../utils/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';

const blankQuestion = () => ({ text: '', options: ['', '', '', ''], correctIndex: 0 });

// FR7: build a multiple-choice quiz attached to the course (and optionally one lesson).
export default function QuizBuilder({ courseId }) {
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [passMark, setPassMark] = useState(60);
  const [lesson, setLesson] = useState('');
  const [questions, setQuestions] = useState([blankQuestion()]);
  const [busy, setBusy] = useState(false);

  const { data, reload } = useFetch(async () => {
    const [quizzes, lessons] = await Promise.all([get(`/courses/${courseId}/quizzes`), get(`/courses/${courseId}/lessons`)]);
    return { quizzes: quizzes.quizzes, lessons: lessons.lessons };
  }, [courseId]);

  const setQ = (i, patch) => setQuestions(questions.map((q, k) => (k === i ? { ...q, ...patch } : q)));
  const setOpt = (i, j, v) => setQ(i, { options: questions[i].options.map((o, k) => (k === j ? v : o)) });
  const removeOpt = (i, j) => {
    const q = questions[i];
    const options = q.options.filter((_, k) => k !== j);
    setQ(i, { options, correctIndex: q.correctIndex === j ? 0 : q.correctIndex > j ? q.correctIndex - 1 : q.correctIndex });
  };

  const submit = async (e) => {
    e.preventDefault();
    // Drop empty options, keeping the correct answer pointing at the same text.
    const cleaned = questions.map((q) => {
      const keep = q.options.map((o, idx) => ({ o: o.trim(), idx })).filter((x) => x.o);
      return { text: q.text.trim(), options: keep.map((x) => x.o), correctIndex: Math.max(0, keep.findIndex((x) => x.idx === q.correctIndex)) };
    });
    if (cleaned.some((q) => q.options.length < 2)) return toast.error('Each question needs at least 2 filled options.');
    setBusy(true);
    try {
      const res = await post(`/courses/${courseId}/quizzes`, { title, passMark: Number(passMark), lesson: lesson || undefined, questions: cleaned });
      toast.success(res.message);
      setTitle(''); setLesson(''); setQuestions([blankQuestion()]); reload();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <section className="card space-y-5 p-6 sm:p-8">
      <h2 className="text-lg font-bold">Quizzes</h2>
      {data?.quizzes.length === 0 && <p className="text-sm text-slate-500">No quizzes yet.</p>}
      <ul className="space-y-1 text-sm">
        {data?.quizzes.map((q) => <li key={q._id} className="rounded-xl bg-slate-50 px-4 py-3 font-medium">{q.title} · {q.questions.length} questions · pass mark {q.passMark}%</li>)}
      </ul>

      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
        <h3 className="font-semibold">New quiz</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-3"><label className="label">Quiz title</label><input required minLength={2} className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div><label className="label">Pass mark (%)</label><input type="number" min={0} max={100} className="input" value={passMark} onChange={(e) => setPassMark(e.target.value)} /></div>
          <div className="sm:col-span-2">
            <label className="label">Attach to a lesson (optional)</label>
            <select className="input" value={lesson} onChange={(e) => setLesson(e.target.value)}>
              <option value="">Whole course</option>
              {data?.lessons.map((l) => <option key={l._id} value={l._id}>{l.title}</option>)}
            </select>
          </div>
        </div>

        {questions.map((q, i) => (
          <div key={i} className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between"><span className="text-sm font-semibold">Question {i + 1}</span>{questions.length > 1 && <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => setQuestions(questions.filter((_, k) => k !== i))}>Remove</button>}</div>
            <input required className="input" placeholder="Question text" value={q.text} onChange={(e) => setQ(i, { text: e.target.value })} />
            {q.options.map((o, j) => (
              <div key={j} className="flex items-center gap-2">
                <input type="radio" name={`correct-${i}`} checked={q.correctIndex === j} onChange={() => setQ(i, { correctIndex: j })} aria-label={`Option ${j + 1} is correct`} />
                <input className="input" placeholder={`Option ${j + 1}`} value={o} onChange={(e) => setOpt(i, j, e.target.value)} />
                {q.options.length > 2 && <button type="button" className="text-xs text-red-600" onClick={() => removeOpt(i, j)} aria-label="Remove option">✕</button>}
              </div>
            ))}
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500">Select the radio button next to the correct answer.</p>
              {q.options.length < 6 && <button type="button" className="text-xs font-semibold text-indigo-600" onClick={() => setQ(i, { options: [...q.options, ''] })}>+ Add option</button>}
            </div>
          </div>
        ))}
        <div className="flex gap-2">
          <button type="button" className="btn-secondary" onClick={() => setQuestions([...questions, blankQuestion()])}>+ Add question</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Save quiz'}</button>
        </div>
      </form>
    </section>
  );
}
