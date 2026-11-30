import { useEffect, useState } from 'react';
import type { EuropeMapTheme } from '@meridiani/components';

import { THEME_KEY } from './themeScript';

const currentTheme = (): EuropeMapTheme =>
  typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

export function useTheme() {
  const [theme, setTheme] = useState<EuropeMapTheme>(currentTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Če igralec teme ni izbral sam, sledimo sistemu
  useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)');
    const follow = (event: MediaQueryListEvent) => {
      if (!localStorage.getItem(THEME_KEY)) setTheme(event.matches ? 'dark' : 'light');
    };
    query.addEventListener('change', follow);
    return () => query.removeEventListener('change', follow);
  }, []);

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Brez shrambe tema velja samo do osvežitve strani
    }
    setTheme(next);
  };

  return { theme, toggle };
}
