import Icon from './Icon.jsx';

export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <nav className="mt-10 flex items-center justify-center gap-4" aria-label="Pagination">
      <button className="btn-secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}><Icon name="arrowLeft" className="h-4 w-4" /> Previous</button>
      <span className="text-sm font-medium text-slate-600">Page {page} of {pages}</span>
      <button className="btn-secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next <Icon name="arrowRight" className="h-4 w-4" /></button>
    </nav>
  );
}
