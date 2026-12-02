export default function EmptyState({ emoji = '📚', title, text, children }) {
  return (
    <div className="card animate-fade-up px-6 py-14 text-center">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-3xl">{emoji}</div>
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      {text && <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
