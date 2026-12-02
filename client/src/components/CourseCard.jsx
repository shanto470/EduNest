import { Link } from 'react-router-dom';
import { formatPrice, placeholderThumb } from '../utils/format.js';

export default function CourseCard({ course }) {
  const free = course.price <= 0;
  return (
    <Link to={`/courses/${course._id}`} className="card card-hover group flex flex-col overflow-hidden">
      <div className="relative aspect-video overflow-hidden bg-slate-100">
        <img
          src={course.thumbnail || placeholderThumb}
          alt=""
          loading="lazy"
          onError={(e) => { e.currentTarget.src = placeholderThumb; }}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <span className={`badge absolute right-3 top-3 shadow-md backdrop-blur ${free ? 'bg-emerald-500 text-white' : 'bg-white/95 text-slate-900'}`}>
          {formatPrice(course.price)}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{course.category}</span>
        <h3 className="line-clamp-2 text-base font-bold leading-snug text-slate-900 transition-colors group-hover:text-indigo-700">{course.title}</h3>
        <div className="mt-auto flex items-center gap-2 pt-3">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">{(course.instructor?.name || '?')[0]}</span>
          <span className="truncate text-sm text-slate-500">{course.instructor?.name}</span>
        </div>
      </div>
    </Link>
  );
}
