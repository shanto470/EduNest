import { createContext, useContext, useState, useCallback, useMemo } from 'react';

const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

const STYLES = {
  success: { bar: 'bg-emerald-500', icon: '✓', iconBg: 'bg-emerald-100 text-emerald-700' },
  error: { bar: 'bg-rose-500', icon: '!', iconBg: 'bg-rose-100 text-rose-700' },
  info: { bar: 'bg-indigo-500', icon: 'i', iconBg: 'bg-indigo-100 text-indigo-700' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const show = useCallback((message, type) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, message, type }]);
    setTimeout(() => dismiss(id), 4500);
  }, [dismiss]);
  // Stable object so effects that depend on `toast` do not re-run on every render.
  const toast = useMemo(
    () => ({ success: (m) => show(m, 'success'), error: (m) => show(m, 'error'), info: (m) => show(m, 'info') }),
    [show]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2.5" aria-live="polite">
        {toasts.map((t) => {
          const s = STYLES[t.type];
          return (
            <div key={t.id} className="pointer-events-auto relative flex animate-slide-in items-start gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 pl-5 shadow-2xl shadow-slate-900/10">
              <span className={`absolute inset-y-0 left-0 w-1.5 ${s.bar}`} />
              <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.iconBg}`}>{s.icon}</span>
              <p className="flex-1 text-sm font-medium text-slate-800">{t.message}</p>
              <button onClick={() => dismiss(t.id)} className="text-slate-400 hover:text-slate-700" aria-label="Dismiss">✕</button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
