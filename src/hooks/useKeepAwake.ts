import { useEffect } from 'react';

/** Stops the screen from locking while `active`. Where that isn't possible, it does nothing. */
export function useKeepAwake(active: boolean) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | null = null;
    let over = false;
    const request = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (over) void next.release();
        else lock = next;
      } catch {
        // Refused, for example in Low Power Mode. The timer works all the same.
      }
    };
    void request();
    // The browser lets go whenever the app is hidden.
    document.addEventListener('visibilitychange', request);
    return () => {
      over = true;
      document.removeEventListener('visibilitychange', request);
      void lock?.release().catch(() => {});
    };
  }, [active]);
}
