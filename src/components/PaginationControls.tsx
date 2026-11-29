import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationControlsProps {
  totalItems: number;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  className?: string;
}

export default function PaginationControls({
  totalItems,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
  className = '',
}: PaginationControlsProps) {
  const PRESETS = [20, 40, 50, 80, 100];
  const isCustomPreset = !PRESETS.includes(pageSize);
  const [isCustomMode, setIsCustomMode] = useState<boolean>(isCustomPreset);
  const [customInput, setCustomInput] = useState<string>(String(pageSize));

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const startItem = totalItems === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1;
  const endItem = Math.min(safeCurrentPage * pageSize, totalItems);

  function handleSelectSize(val: string) {
    if (val === 'custom') {
      setIsCustomMode(true);
    } else {
      setIsCustomMode(false);
      const num = parseInt(val, 10);
      if (!isNaN(num) && num > 0) {
        onPageSizeChange(num);
        onPageChange(1);
      }
    }
  }

  function handleCustomSubmit() {
    const num = parseInt(customInput, 10);
    if (!isNaN(num) && num > 0) {
      onPageSizeChange(num);
      onPageChange(1);
    }
  }

  // Generate page numbers with a window of 5 around current page
  function getPageNumbers() {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (safeCurrentPage > 3) pages.push('...');
      const start = Math.max(2, safeCurrentPage - 1);
      const end = Math.min(totalPages - 1, safeCurrentPage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (safeCurrentPage < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  }

  return (
    <div className={`flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-[var(--bg-card)] border-t border-[var(--border)] text-xs ${className}`}>
      {/* Left: Showing info & Page Size selection */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-[var(--text-muted)] font-mono">
          Showing <span className="text-[var(--text-primary)] font-bold">{startItem}</span> - <span className="text-[var(--text-primary)] font-bold">{endItem}</span> of <span className="text-[var(--text-primary)] font-bold">{totalItems}</span>
        </span>

        <div className="flex items-center gap-1.5 pl-2 border-l border-[var(--border)]">
          <span className="text-[var(--text-muted)] text-[11px]">Rows:</span>
          <select
            className="input-base text-xs py-1 px-2 font-mono h-7"
            value={isCustomMode ? 'custom' : pageSize}
            onChange={e => handleSelectSize(e.target.value)}
          >
            {PRESETS.map(size => (
              <option key={size} value={size}>
                {size} / page
              </option>
            ))}
            <option value="custom">Custom...</option>
          </select>

          {isCustomMode && (
            <div className="flex items-center gap-1">
              <input
                type="number"
                min="1"
                max="5000"
                className="input-mono text-xs py-1 px-2 w-16 h-7 text-center font-bold"
                value={customInput}
                onChange={e => setCustomInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleCustomSubmit();
                  }
                }}
                onBlur={handleCustomSubmit}
                placeholder="Qty"
                title="Type entries per page (e.g. 150 or 200) and press Enter"
              />
              <button
                type="button"
                className="btn-secondary text-[11px] py-1 px-2 h-7"
                onClick={handleCustomSubmit}
              >
                Apply
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right: Page Navigation */}
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="btn-ghost p-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:pointer-events-none"
            onClick={() => onPageChange(safeCurrentPage - 1)}
            disabled={safeCurrentPage <= 1}
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {getPageNumbers().map((p, idx) => {
            if (p === '...') {
              return (
                <span key={`ellipsis-${idx}`} className="px-2 py-1 text-[var(--text-muted)] text-xs">
                  ...
                </span>
              );
            }
            const isCurrent = p === safeCurrentPage;
            return (
              <button
                key={`page-${p}`}
                type="button"
                onClick={() => onPageChange(p as number)}
                className={`min-w-[28px] h-7 px-2 text-xs font-mono font-bold rounded transition-all ${
                  isCurrent
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:bg-[var(--bg-card)] border border-[var(--border)]'
                }`}
              >
                {p}
              </button>
            );
          })}

          <button
            type="button"
            className="btn-ghost p-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-30 disabled:pointer-events-none"
            onClick={() => onPageChange(safeCurrentPage + 1)}
            disabled={safeCurrentPage >= totalPages}
            title="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
