import Logo from './Logo.jsx';

// Split screen used by login, register and password pages.
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="mx-auto grid min-h-[70vh] max-w-5xl animate-fade-up overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 lg:grid-cols-5">
      <div className="relative hidden overflow-hidden bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-10 text-white lg:col-span-2 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-72 w-72 animate-float rounded-full bg-fuchsia-300/20 blur-3xl" />
        <Logo light />
        <div className="relative">
          <h2 className="text-3xl font-extrabold leading-tight !text-white">Learn without limits.</h2>
          <p className="mt-3 text-indigo-100">Video lessons, notes and quizzes in one place. Pick up where you left off, on any device.</p>
          <ul className="mt-8 space-y-3 text-sm text-indigo-50">
            {['Free and paid courses', 'Track your progress', 'Learn at your own pace'].map((t) => (
              <li key={t} className="flex items-center gap-3"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-xs">✓</span>{t}</li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-indigo-200">© {new Date().getFullYear()} EduNest</p>
      </div>
      <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-3">
        <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
        <div className="mt-7">{children}</div>
      </div>
    </div>
  );
}
