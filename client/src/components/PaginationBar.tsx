import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './ui';

interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems: number;
  onPrev: () => void;
  onNext: () => void;
}

/**
 * Reusable pagination footer for tables and card grids.
 */
export function PaginationBar({ page, totalPages, totalItems, onPrev, onNext }: PaginationBarProps) {
  return (
    <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
      <span>
        Page <strong className="text-slate-900 dark:text-slate-100">{page}</strong> of{' '}
        <strong className="text-slate-900 dark:text-slate-100">{totalPages}</strong> ({totalItems} items)
      </span>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" onClick={onPrev} disabled={page <= 1}>
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </Button>
        <Button size="sm" variant="outline" onClick={onNext} disabled={page >= totalPages}>
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
