import { useSyncExternalStore } from 'react';

// Ali zaslon trenutno ustreza poizvedbi, npr. '(max-width: 600px)'
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
