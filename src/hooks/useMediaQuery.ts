import { useMemo, useSyncExternalStore } from 'react';

export function useMediaQuery(query: string): boolean {
  const { subscribe, matches } = useMemo(() => {
    const media = globalThis.matchMedia(query);
    return {
      matches: () => media.matches,
      subscribe: (notify: () => void) => {
        media.addEventListener('change', notify);
        return () => media.removeEventListener('change', notify);
      },
    };
  }, [query]);
  return useSyncExternalStore(subscribe, matches);
}
