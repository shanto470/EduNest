import { Link } from 'react-router-dom';

export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <span className={`${className} inline-flex items-center justify-center rounded-xl bg-linear-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-600/30`}>
      <svg viewBox="0 0 32 32" className="h-[60%] w-[60%]" fill="#fff" aria-hidden="true">
        <path d="M16 6L3 12l13 6 10.5-4.85V21H29v-9L16 6z" />
        <path d="M8 17.2V22c0 1.9 3.6 4 8 4s8-2.1 8-4v-4.8l-8 3.7-8-3.7z" />
      </svg>
    </span>
  );
}

export default function Logo({ light = false, onClick }) {
  return (
    <Link to="/" onClick={onClick} className="group flex items-center gap-2.5" aria-label="EduNest home">
      <LogoMark />
      <span className={`text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
        Edu<span className={light ? 'text-indigo-300' : 'gradient-text'}>Nest</span>
      </span>
    </Link>
  );
}
