import React from 'react';

interface Props {
  query: string;
  onQueryChange: (val: string) => void;
  placeholder: string;
  page: number;
  totalPages: number;
  totalCount: number;
  onPrev: () => void;
  onNext: () => void;
  onRefresh: () => void;
}

export const SearchPaginationBar: React.FC<Props> = ({
  query,
  onQueryChange,
  placeholder,
  page,
  totalPages,
  totalCount,
  onPrev,
  onNext,
  onRefresh,
}) => (
  <div className="flex flex-wrap items-center justify-between gap-3">
    <input
      type="search"
      value={query}
      onChange={(e) => onQueryChange(e.target.value)}
      placeholder={placeholder}
      className="w-full max-w-sm rounded-xl border px-3.5 py-2 text-sm"
      style={{ background: 'var(--jn-surface-lowest)', borderColor: 'var(--jn-outline)' }}
    />
    <div className="flex items-center gap-2 text-xs">
      <button type="button" onClick={onRefresh} className="rounded-xl border px-3 py-2 font-semibold" style={{ borderColor: 'var(--jn-outline)' }}>
        Refresh
      </button>
      <span className="font-mono-num opacity-75">Page {page} of {totalPages} ({totalCount} items)</span>
      <button type="button" disabled={page <= 1} onClick={onPrev} className="rounded-xl border px-3 py-2 font-semibold disabled:opacity-40" style={{ borderColor: 'var(--jn-outline)' }}>
        Previous 20
      </button>
      <button type="button" disabled={page >= totalPages} onClick={onNext} className="rounded-xl border px-3 py-2 font-semibold disabled:opacity-40" style={{ borderColor: 'var(--jn-outline)' }}>
        Next 20
      </button>
    </div>
  </div>
);
