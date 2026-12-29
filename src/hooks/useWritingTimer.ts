import { useEffect, useState } from 'react';
import { useKeepAwake } from './useKeepAwake';
import { startTimer, tick, togglePause, type Timer } from '../lib/timer';

export type WritingTimer = ReturnType<typeof useWritingTimer>;

export function useWritingTimer() {
  const [timer, setTimer] = useState<Timer | null>(null);
  const [now, setNow] = useState(Date.now);
  const running = timer?.status === 'running';
  useKeepAwake(running);

  useEffect(() => {
    if (!running) return;
    const update = () => {
      const at = Date.now();
      setNow(at);
      setTimer((t) => t && tick(t, at));
    };
    const interval = setInterval(update, 250);
    // Correct at once on return, instead of showing a stale countdown.
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', update);
    };
  }, [running]);

  // One clock reading for both, or a 3-minute timer can open at 3:01.
  const set = (next: (t: Timer | null, at: number) => Timer | null) => {
    const at = Date.now();
    setNow(at);
    setTimer((t) => next(t, at));
  };

  return {
    timer,
    now,
    start: (minutes: number) => set((_, at) => startTimer(minutes, at)),
    togglePause: () => set((t, at) => t && togglePause(t, at)),
    clear: () => set(() => null),
  };
}
