import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import NotificationBell from './NotificationBell.jsx';
import Logo from './Logo.jsx';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';

const linkClass = ({ isActive }) =>
  `rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobile, setMobile] = useState(false);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => { setMobile(false); setMenu(false); }, [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    const close = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenu(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const links = [{ to: '/courses', label: 'Explore' }];
  if (user?.role === 'student') links.push({ to: '/dashboard', label: 'My Learning' }, { to: '/payments', label: 'Payments' });
  if (user?.role === 'instructor') links.push({ to: '/instructor', label: 'My Courses' });
  if (user?.role === 'admin') links.push({ to: '/admin', label: 'Admin' });

  const doLogout = () => { logout(); navigate('/'); };

  return (
    <header className={`sticky top-0 z-40 border-b transition-all duration-300 ${scrolled ? 'border-slate-200 bg-white/80 shadow-sm backdrop-blur-xl' : 'border-transparent bg-white/60 backdrop-blur-md'}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">{links.map((l) => <NavLink key={l.to} to={l.to} className={linkClass}>{l.label}</NavLink>)}</nav>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <NotificationBell />
              <div className="relative" ref={menuRef}>
                <button onClick={() => setMenu(!menu)} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 hover:bg-slate-100 active:scale-[0.98]" aria-expanded={menu} aria-haspopup="menu">
                  <Avatar user={user} />
                  <span className="max-w-28 truncate text-sm font-medium text-slate-700">{user.name.split(' ')[0]}</span>
                  <Icon name="chevronDown" className={`h-4 w-4 text-slate-400 transition-transform ${menu ? 'rotate-180' : ''}`} />
                </button>
                {menu && (
                  <div className="absolute right-0 mt-2 w-60 animate-fade-up overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl" role="menu">
                    <div className="px-3 py-2.5"><p className="truncate text-sm font-semibold text-slate-900">{user.name}</p><p className="truncate text-xs text-slate-500">{user.email}</p></div>
                    <div className="my-1 h-px bg-slate-100" />
                    <Link to="/profile" className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50" role="menuitem">Profile settings</Link>
                    <button onClick={doLogout} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50" role="menuitem">Log out</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">Log in</Link>
              <Link to="/register" className="btn-primary">Get started</Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 md:hidden">
          {user && <NotificationBell />}
          <button className="rounded-lg p-2.5 text-slate-700 hover:bg-slate-100 active:scale-95" onClick={() => setMobile(!mobile)} aria-label="Toggle menu" aria-expanded={mobile}>
            <Icon name={mobile ? 'x' : 'menu'} className="h-6 w-6" />
          </button>
        </div>
      </div>

      {mobile && (
        <div className="animate-fade-in border-t border-slate-100 bg-white px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {links.map((l) => <NavLink key={l.to} to={l.to} className={linkClass}>{l.label}</NavLink>)}
            {user && <NavLink to="/profile" className={linkClass}>Profile settings</NavLink>}
          </nav>
          <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
            {user ? (
              <button className="btn-secondary w-full" onClick={doLogout}>Log out</button>
            ) : (
              <>
                <Link to="/login" className="btn-secondary flex-1">Log in</Link>
                <Link to="/register" className="btn-primary flex-1">Get started</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
