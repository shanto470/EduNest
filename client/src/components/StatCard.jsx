export default function StatCard({ emoji, label, value, tone = 'indigo' }) {
  const tones = { indigo: 'bg-indigo-50', emerald: 'bg-emerald-50', amber: 'bg-amber-50', violet: 'bg-violet-50', sky: 'bg-sky-50' };
  return (
    <div className="card flex items-center gap-4 p-5 transition-all duration-300 hover:-translate-y-0.5">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl ${tones[tone]}`}>{emoji}</span>
      <div className="min-w-0">
        <p className="truncate text-sm text-slate-500">{label}</p>
        <p className="truncate text-2xl font-extrabold text-slate-900">{value}</p>
      </div>
    </div>
  );
}
