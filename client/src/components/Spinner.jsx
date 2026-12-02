// Waits a moment before showing, so quick loads do not flash a spinner.
export default function Spinner({ label = 'Loading...' }) {
  return (
    <div className="flex animate-fade-in items-center justify-center gap-3 py-20 text-slate-500 [animation-delay:200ms]" role="status">
      <span className="h-6 w-6 animate-spin rounded-full border-[3px] border-indigo-200 border-t-indigo-600" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
