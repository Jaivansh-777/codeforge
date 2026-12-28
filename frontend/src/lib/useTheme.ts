'use client';
import { useCallback, useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

const subscribe = (cb: () => void) => {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => mo.disconnect();
};
const read = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

export function useTheme() {
  const theme = useSyncExternalStore<Theme>(subscribe, read, () => 'dark');
  const toggle = useCallback(() => {
    const next: Theme = read() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('cf:mode', next); } catch { /* private mode */ }
  }, []);
  return { theme, toggle };
}
