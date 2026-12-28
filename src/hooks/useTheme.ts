import { useEffect, useState } from 'react';
import { applyTheme, readTheme, storeTheme } from '../lib/theme';
import type { ThemeChoice } from '../types';

export function useTheme() {
  const [choice, setChoice] = useState<ThemeChoice>(readTheme);

  useEffect(() => {
    const apply = () => applyTheme(choice);
    apply();
    const system = window.matchMedia?.('(prefers-color-scheme: dark)');
    system?.addEventListener('change', apply);
    document.addEventListener('visibilitychange', apply);
    const clock = setInterval(apply, 60_000);
    return () => {
      system?.removeEventListener('change', apply);
      document.removeEventListener('visibilitychange', apply);
      clearInterval(clock);
    };
  }, [choice]);

  return [
    choice,
    (next: ThemeChoice) => {
      storeTheme(next);
      setChoice(next);
    },
  ] as const;
}
