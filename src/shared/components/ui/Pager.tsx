import type { Pagination } from '@/api/client';
import { Button } from './Button';

export function Pager({
  pagination,
  noun,
  onPage,
}: {
  pagination: Pagination;
  noun: string;
  onPage: (page: number) => void;
}) {
  const { page, limit, total, totalPages } = pagination;
  if (total === 0) return null;
  return (
    <nav
      aria-label={`${noun} pages`}
      className="flex flex-wrap items-center justify-between gap-3 min-h-[60px] border-t border-hairline px-5 py-2.5 text-sm sm:px-6"
    >
      <p className="text-slate-600">
        {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total} {noun}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </Button>
        <Button
          variant="outline"
          disabled={page >= totalPages}
          onClick={() => onPage(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
