import React from 'react';

interface PaginationProps {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}

const Pagination: React.FC<PaginationProps> = ({ page, pages, onChange }) => {
  if (pages <= 1) return null;

  return (
    <nav className="mt-8 flex items-center justify-between gap-3" aria-label="Pagination">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className="btn btn-secondary"
      >
        Previous
      </button>
      <span className="font-mono text-xs text-muted">
        Page {page} of {pages}
      </span>
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
        className="btn btn-secondary"
      >
        Next
      </button>
    </nav>
  );
};

export default Pagination;
