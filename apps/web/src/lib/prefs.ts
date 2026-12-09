import { useCallback, useSyncExternalStore } from 'react';

export type View = 'board' | 'list';
interface Prefs { sidebarOpen: boolean; defaultView: View }
const KEY = 'taskflow.prefs';
const DEFAULTS: Prefs = { sidebarOpen: true, defaultView: 'board' };
const listeners = new Set<() => void>();
let cache: Prefs | null = null;

function read(): Prefs {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>;
    cache = { sidebarOpen: typeof raw.sidebarOpen === 'boolean' ? raw.sidebarOpen : DEFAULTS.sidebarOpen, defaultView: raw.defaultView === 'board' ? 'board' : DEFAULTS.defaultView };
  } catch { cache = DEFAULTS; }
  return cache;
}

export function usePrefs(): [Prefs, (p: Partial<Prefs>) => void] {
  const prefs = useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, read, () => DEFAULTS);
  const set = useCallback((p: Partial<Prefs>) => {
    cache = { ...read(), ...p };
    try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* storage unavailable */ }
    listeners.forEach((l) => l());
  }, []);
  return [prefs, set];
}
