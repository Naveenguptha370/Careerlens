import { useEffect } from 'react';

/**
 * Update the browser tab title for the active route.
 */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    const previous = document.title;
    document.title = title ? `${title} — CareerLens` : 'CareerLens';
    return () => {
      document.title = previous;
    };
  }, [title]);
}
