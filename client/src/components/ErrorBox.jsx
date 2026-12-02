export default function ErrorBox({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="animate-fade-in flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="alert">
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 text-xs font-bold text-white">!</span>
      <div>
        <p className="font-medium">{message}</p>
        {onRetry && <button onClick={onRetry} className="mt-1.5 font-semibold underline underline-offset-2 hover:text-rose-950">Try again</button>}
      </div>
    </div>
  );
}
