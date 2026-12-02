import { useEffect, useRef, useState, useCallback } from 'react';
import { get, patch } from '../services/api.js';
import { formatDateTime } from '../utils/format.js';
import Icon from './Icon.jsx';

// FR21: bell icon with unread count. Polls every minute while the tab is open.
export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  const load = useCallback(() => {
    get('/notifications').then((d) => { setItems(d.notifications); setUnread(d.unreadCount); }).catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const markRead = async (n) => {
    if (n.isRead) return;
    await patch(`/notifications/${n._id}/read`).catch(() => {});
    setItems((list) => list.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
    setUnread((u) => Math.max(0, u - 1));
  };

  return (
    <div className="relative" ref={box}>
      <button onClick={() => { setOpen(!open); if (!open) load(); }} className="relative rounded-full p-2.5 text-slate-600 hover:bg-slate-100 active:scale-95" aria-label={`Notifications, ${unread} unread`} aria-expanded={open}>
        <Icon name="bell" />
        {unread > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 animate-pop items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[88vw] origin-top-right animate-fade-up overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <span className="font-semibold text-slate-900">Notifications</span>
            {unread > 0 && <span className="badge bg-indigo-50 text-indigo-700">{unread} new</span>}
          </div>
          <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-10 text-center text-sm text-slate-400">You are all caught up.</li>}
            {items.map((n) => (
              <li key={n._id}>
                <button onClick={() => markRead(n)} className={`flex w-full gap-3 px-4 py-3 text-left text-sm hover:bg-slate-50 ${n.isRead ? 'text-slate-500' : 'font-medium text-slate-900'}`}>
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isRead ? 'bg-transparent' : 'bg-indigo-500'}`} />
                  <span>{n.message}<span className="mt-0.5 block text-xs font-normal text-slate-400">{formatDateTime(n.createdAt)}</span></span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
