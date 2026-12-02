import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { get } from '../services/api.js';
import useFetch from '../utils/useFetch.js';
import CourseCard from '../components/CourseCard.jsx';
import Pagination from '../components/Pagination.jsx';
import { CourseGridSkeleton } from '../components/Skeleton.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import Icon from '../components/Icon.jsx';
import { CATEGORIES } from '../utils/constants.js';

// FR10: search by title / category / instructor, filter by category, paginated.
export default function Catalog() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const category = params.get('category') || '';
  const page = parseInt(params.get('page'), 10) || 1;
  const [text, setText] = useState(search);
  useEffect(() => setText(search), [search]);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next);
  };

  const { data, loading, error, reload } = useFetch(() => {
    const q = new URLSearchParams({ page });
    if (search) q.set('search', search);
    if (category) q.set('category', category);
    return get(`/courses?${q}`);
  }, [search, category, page]);

  const chip = (active) => `shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-all active:scale-95 ${active ? 'border-indigo-600 bg-indigo-600 text-white shadow-md shadow-indigo-600/25' : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700'}`;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold sm:text-4xl">Explore courses</h1>
        <p className="mt-2 text-slate-500">Search by title, category or instructor, or pick a topic below.</p>
      </div>

      <form className="mb-5 flex gap-3" onSubmit={(e) => { e.preventDefault(); update({ search: text.trim(), page: '' }); }}>
        <label className="relative flex-1">
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input className="input !rounded-2xl !py-3.5 pl-12" placeholder="Search courses..." value={text} onChange={(e) => setText(e.target.value)} aria-label="Search courses" />
        </label>
        <button className="btn-primary !rounded-2xl px-7">Search</button>
      </form>

      <div className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
        <button className={chip(!category)} onClick={() => update({ category: '', page: '' })}>All</button>
        {CATEGORIES.map((c) => <button key={c} className={chip(category === c)} onClick={() => update({ category: c, page: '' })}>{c}</button>)}
      </div>

      {loading && <CourseGridSkeleton />}
      <ErrorBox message={error} onRetry={reload} />
      {data && data.courses.length === 0 && (
        <EmptyState emoji="🔎" title="No courses found" text="Try a different search term or choose another category.">
          <button className="btn-secondary" onClick={() => setParams({})}>Clear filters</button>
        </EmptyState>
      )}
      {data && data.courses.length > 0 && (
        <>
          <p className="mb-4 text-sm font-medium text-slate-500">{data.total} course{data.total === 1 ? '' : 's'}{search && <> for “{search}”</>}</p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{data.courses.map((c, i) => <div key={c._id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}><CourseCard course={c} /></div>)}</div>
          <Pagination page={data.page} pages={data.pages} onChange={(p) => { update({ page: String(p) }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
        </>
      )}
    </div>
  );
}
