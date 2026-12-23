import { useCallback, useState } from 'react';

export function usePagination(initialPage = 1, initialLimit = 20) {
  const [page, setPage] = useState(Math.max(1, initialPage));
  const [limit, setLimit] = useState(Math.max(1, initialLimit));

  const nextPage = useCallback((totalPages: number) => {
    setPage((prev) => (prev < totalPages ? prev + 1 : prev));
  }, []);

  const prevPage = useCallback(() => {
    setPage((prev) => (prev > 1 ? prev - 1 : 1));
  }, []);

  const reset = useCallback(() => {
    setPage(1);
  }, []);

  return { page, limit, setPage, setLimit, nextPage, prevPage, reset };
}
