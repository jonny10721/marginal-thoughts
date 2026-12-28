import { useEffect, useState } from 'react';
import { startTimer, tick, togglePause, type Timer } from '../lib/timer';

export type WritingTimer = ReturnType<typeof useWritingTimer>;

export function useWritingTimer() {
  const [timer, setTimer] = useState<Timer | null>(null);
  const [now, setNow] = useState(Date.now);
  const running = timer?.status === 'running';

  useEffect(() => {
    if (!running) return;
    const update = () => {
      setNow(Date.now());
      setTimer((t) => t && tick(t, Date.now()));
    };
    const interval = setInterval(update, 250);
    // Correct at once on return, instead of showing a stale countdown.
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', update);
    };
  }, [running]);

  const set = (next: (t: Timer | null) => Timer | null) => {
    setNow(Date.now());
    setTimer(next);
  };

  return {
    timer,
    now,
    start: (minutes: number) => set(() => startTimer(minutes, Date.now())),
    togglePause: () => set((t) => t && togglePause(t, Date.now())),
    clear: () => set(() => null),
  };
}
