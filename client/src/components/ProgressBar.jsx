export default function ProgressBar({ value = 0, showLabel = true }) {
  return (
    <div>
      {showLabel && (
        <div className="mb-1.5 flex justify-between text-xs font-medium text-slate-500">
          <span>Progress</span><span className="text-slate-700">{value}%</span>
        </div>
      )}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-linear-to-r from-emerald-400 to-teal-500 transition-all duration-700 ease-out" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
