import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { CATEGORIES } from '../utils/constants.js';

const col = 'text-sm text-slate-400 transition-colors hover:text-white';

export default function Footer() {
  const { user } = useAuth();
  return (
    <footer className="mt-20 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo light />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              Learn in-demand skills at your own pace with expert-led video lessons, clear notes and quizzes that help you remember what you learn.
            </p>
          </div>

          <div className="md:col-span-3 md:col-start-7">
            <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Explore</h4>
            <ul className="space-y-2.5">
              <li><Link to="/courses" className={col}>All courses</Link></li>
              {CATEGORIES.slice(0, 4).map((c) => (
                <li key={c}><Link to={`/courses?category=${encodeURIComponent(c)}`} className={col}>{c}</Link></li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Get started</h4>
            <ul className="space-y-2.5">
              {user ? (
                <>
                  <li><Link to={user.role === 'instructor' ? '/instructor' : user.role === 'admin' ? '/admin' : '/dashboard'} className={col}>Dashboard</Link></li>
                  <li><Link to="/profile" className={col}>Profile settings</Link></li>
                </>
              ) : (
                <>
                  <li><Link to="/register" className={col}>Create an account</Link></li>
                  <li><Link to="/register" className={col}>Teach on EduNest</Link></li>
                  <li><Link to="/login" className={col}>Log in</Link></li>
                </>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-sm text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} EduNest. All rights reserved.</p>
          <p>Learn. Practice. Grow.</p>
        </div>
      </div>
    </footer>
  );
}
