import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { get, post, errMsg } from '../services/api.js';
import useFetch from '../utils/useFetch.js';
import { useToast } from '../context/ToastContext.jsx';
import Spinner from '../components/Spinner.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import Icon from '../components/Icon.jsx';

// FR18: answer multiple-choice questions; the server grades and returns the score.
export default function QuizPage() {
  const { courseId, quizId } = useParams();
  const toast = useToast();
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const { data, loading, error, reload } = useFetch(async () => {
    const { quizzes } = await get(`/courses/${courseId}/quizzes`);
    const quiz = quizzes.find((q) => q._id === quizId);
    if (!quiz) throw new Error('Quiz not found.');
    return quiz;
  }, [courseId, quizId]);

  if (loading) return <Spinner />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const quiz = data;
  const answered = Object.keys(answers).length;
  const allAnswered = quiz.questions.every((_, i) => answers[i] !== undefined);

  const submit = async () => {
    setBusy(true);
    try {
      const res = await post(`/quizzes/${quizId}/attempt`, { answers: quiz.questions.map((_, i) => answers[i]) });
      setResult(res.data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const retry = () => { setAnswers({}); setResult(null); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link to={`/learn/${courseId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600"><Icon name="arrowLeft" className="h-4 w-4" /> Back to course</Link>
        <h1 className="mt-3 text-3xl font-extrabold">{quiz.title}</h1>
        <p className="mt-1 text-sm text-slate-500">{quiz.questions.length} questions · pass mark {quiz.passMark}%</p>
      </div>

      {!result && <div className="h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-linear-to-r from-indigo-500 to-violet-500 transition-all duration-500" style={{ width: `${(answered / quiz.questions.length) * 100}%` }} /></div>}

      {result && (
        <div className={`animate-pop rounded-3xl p-8 text-center ${result.passed ? 'bg-linear-to-br from-emerald-50 to-teal-50 ring-1 ring-emerald-200' : 'bg-linear-to-br from-amber-50 to-orange-50 ring-1 ring-amber-200'}`} role="status">
          <div className="text-5xl">{result.passed ? '🎉' : '💪'}</div>
          <p className="mt-3 text-5xl font-extrabold text-slate-900">{result.score}<span className="text-2xl text-slate-400"> / {result.total}</span></p>
          <p className="mt-2 font-semibold text-slate-700">{result.passed ? 'Great job, you passed!' : `Not passed yet. The pass mark is ${result.passMark}%.`}</p>
          <button className="btn-secondary mt-6" onClick={retry}>Try again</button>
        </div>
      )}

      {quiz.questions.map((q, i) => (
        <fieldset key={q._id} className="card animate-fade-up space-y-3 p-6" disabled={!!result} style={{ animationDelay: `${Math.min(i, 6) * 60}ms` }}>
          <legend className="sr-only">Question {i + 1}</legend>
          <p className="flex items-start justify-between gap-3 font-bold text-slate-900"><span>{i + 1}. {q.text}</span>{result && <span className={`badge shrink-0 ${result.results[i] ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{result.results[i] ? 'Correct' : 'Incorrect'}</span>}</p>
          {q.options.map((opt, j) => (
            <label key={j} className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3.5 text-sm transition-all ${answers[i] === j ? 'border-indigo-500 bg-indigo-50 font-medium text-indigo-900' : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'} ${result ? 'cursor-default' : ''}`}>
              <input type="radio" name={`q${i}`} checked={answers[i] === j} onChange={() => setAnswers({ ...answers, [i]: j })} className="h-4 w-4 accent-indigo-600" />
              {opt}
            </label>
          ))}
        </fieldset>
      ))}

      {!result && <button className="btn-primary w-full !py-3.5" disabled={!allAnswered || busy} onClick={submit}>{busy ? 'Grading...' : allAnswered ? 'Submit answers' : `Answer all questions to submit (${answered}/${quiz.questions.length})`}</button>}
    </div>
  );
}
