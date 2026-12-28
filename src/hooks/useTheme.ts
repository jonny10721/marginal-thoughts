import { useEffect, useState } from 'react';
import { applyTheme, readTheme, storeTheme } from '../lib/theme';
import type { ThemeChoice } from '../types';

/** While `writing`, evening doesn't change the colors under someone mid-sentence. */
export function useTheme(writing: boolean) {
  const [choice, setChoice] = useState<ThemeChoice>(readTheme);

  useEffect(() => {
    const apply = () => applyTheme(choice);
    apply();
    // Coming back to the app is a fresh start, so the page may change then.
    const onVisible = () => document.visibilityState === 'visible' && apply();
    document.addEventListener('visibilitychange', onVisible);
    if (writing) return () => document.removeEventListener('visibilitychange', onVisible);
    const system = window.matchMedia?.('(prefers-color-scheme: dark)');
    system?.addEventListener('change', apply);
    const clock = setInterval(apply, 60_000);
    return () => {
      system?.removeEventListener('change', apply);
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(clock);
    };
  }, [choice, writing]);

  return [
    choice,
    (next: ThemeChoice) => {
      storeTheme(next);
      setChoice(next);
    },
  ] as const;
}
