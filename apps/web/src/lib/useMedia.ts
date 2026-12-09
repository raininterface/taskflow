import { useSyncExternalStore } from 'react';

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia(query); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
    () => window.matchMedia(query).matches, () => false,
  );
}
/** >=1280px: the task detail docks beside the content; below it opens as an overlay. */
export const useIsWide = () => useMedia('(min-width: 1280px)');
export const useIsMobile = () => useMedia('(max-width: 767px)');
