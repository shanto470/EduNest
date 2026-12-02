import { useState } from 'react';
import { get, post, errMsg } from '../services/api.js';
import useFetch from '../utils/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import { MIN_EXTRA_QUESTIONS } from '../utils/constants.js';

const blankQuestion = () => ({ text: '', options: ['', '', '', ''], correctIndex: 0 });

// FR7: build a multiple-choice quiz attached to the course (and optionally one lesson).
// The questions form the bank; the instructor picks how many are shown per attempt.
export default function QuizBuilder({ courseId }) {
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [passMark, setPassMark] = useState(60);
  const [questionsShown, setQuestionsShown] = useState(1);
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

  // --- Validity: Save stays disabled until all of this passes (same rules the server enforces). ---
  const bankSize = questions.length;
  const shownRaw = String(questionsShown).trim();
  const shownNum = Number(shownRaw);
  const shownValid = shownRaw !== '' && Number.isInteger(shownNum) && shownNum >= 1;
  const minimumBank = shownValid ? shownNum + MIN_EXTRA_QUESTIONS : null; // bank must be bigger than shown
  const bankValid = shownValid && bankSize >= minimumBank;
  const contentValid = questions.every(
    (q) => q.text.trim() !== '' && q.options.filter((o) => o.trim()).length >= 2 && (q.options[q.correctIndex] ?? '').trim() !== ''
  );
  const titleValid = title.trim().length >= 2;
  const passMarkNum = Number(passMark);
  const passMarkValid = String(passMark).trim() !== '' && Number.isFinite(passMarkNum) && passMarkNum >= 0 && passMarkNum <= 100;
  const formValid = titleValid && passMarkValid && shownValid && bankValid && contentValid;
  // Non-blocking suggestion: a bank at least twice the shown size gives more variety.
  const wantsBiggerBank = shownValid && bankSize < 2 * shownNum;

  const invalidHint = !shownValid
    ? 'Questions shown per attempt must be a whole number of at least 1.'
    : !titleValid
      ? 'Give the quiz a title of at least 2 characters.'
      : !passMarkValid
        ? 'Pass mark must be a number from 0 to 100.'
        : !bankValid
          ? `Add ${minimumBank - bankSize} more question(s): the bank must be bigger than the ${shownNum} shown per attempt.`
          : 'Every question needs text, at least 2 filled options and a filled correct answer.';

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
      const res = await post(`/courses/${courseId}/quizzes`, { title, passMark: Number(passMark), questionsShown: Number(questionsShown), lesson: lesson || undefined, questions: cleaned });
      toast.success(res.message);
      setTitle(''); setLesson(''); setQuestions([blankQuestion()]); reload();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <section className="card space-y-5 p-6 sm:p-8">
      <h2 className="text-lg font-bold">Quizzes</h2>
      {data?.quizzes.length === 0 && <p className="text-sm text-slate-500">No quizzes yet.</p>}
      <ul className="space-y-1 text-sm">
        {data?.quizzes.map((q) => <li key={q._id} className="rounded-xl bg-slate-50 px-4 py-3 font-medium">{q.title} · bank {q.questionCount} questions · {q.questionsShown} shown per attempt · pass mark {q.passMark}%</li>)}
      </ul>

      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
        <h3 className="font-semibold">New quiz</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label">Quiz title</label><input required minLength={2} className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div><label className="label">Pass mark (%)</label><input type="number" min={0} max={100} className="input" value={passMark} onChange={(e) => setPassMark(e.target.value)} /></div>
          <div>
            <label className="label">Questions shown per attempt</label>
            <input type="number" min={1} step={1} className="input" value={questionsShown} onChange={(e) => setQuestionsShown(e.target.value)} aria-describedby="bank-status" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Attach to a lesson (optional)</label>
            <select className="input" value={lesson} onChange={(e) => setLesson(e.target.value)}>
              <option value="">Whole course</option>
              {data?.lessons.map((l) => <option key={l._id} value={l._id}>{l.title}</option>)}
            </select>
          </div>
        </div>

        <div id="bank-status" className="space-y-1 rounded-xl border border-slate-200 bg-white p-3 text-xs">
          <p className={`font-semibold ${bankValid ? 'text-slate-700' : 'text-rose-600'}`}>
            Bank: {bankSize} questions, shown: {shownValid ? shownNum : '—'}, minimum required: {shownValid ? minimumBank : '—'}
          </p>
          {!formValid && <p className="text-rose-600">{invalidHint}</p>}
          {wantsBiggerBank && (
            <p className="text-sky-700">Tip: a bank of at least {2 * shownNum} questions (twice the number shown) gives each attempt a different selection.</p>
          )}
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
          <button className="btn-primary" disabled={busy || !formValid}>{busy ? 'Saving...' : 'Save quiz'}</button>
        </div>
      </form>
    </section>
  );
}
