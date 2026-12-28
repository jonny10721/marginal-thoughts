import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

/** Returns a function that switches to a waiting new version, or null if there is none. */
export function useAppUpdate(): (() => void) | null {
  const [update, setUpdate] = useState<(() => void) | null>(null);
  useEffect(() => {
    const apply = registerSW({ onNeedRefresh: () => setUpdate(() => () => void apply(true)) });
  }, []);
  return update;
}
