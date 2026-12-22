import { useCallback, useSyncExternalStore } from 'react';

/** Phones, in portrait or landscape. styles.css uses the same query. */
export const COMPACT = '(max-width: 800px), (max-height: 500px)';
/** Narrow enough that the graph should run top to bottom. */
export const NARROW = '(max-width: 600px)';

export function useMedia(query: string): boolean {
  const subscribe = useCallback(
    (changed: () => void) => {
      const list = matchMedia(query);
      list.addEventListener('change', changed);
      return () => list.removeEventListener('change', changed);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches);
}
