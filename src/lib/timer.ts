export const DURATIONS = [1, 3, 5, 7, 10, 15] as const;

/**
 * A running timer is only an end time. Remaining time is worked out from the
 * clock, so it is right even after iOS has suspended the app for a while.
 */
export type Timer =
  | { status: 'running'; endsAt: number; total: number }
  | { status: 'paused'; remaining: number; total: number }
  | { status: 'done' };

export const startTimer = (minutes: number, now: number): Timer => ({
  status: 'running',
  endsAt: now + minutes * 60_000,
  total: minutes * 60_000,
});

export function remaining(timer: Timer, now: number): number {
  if (timer.status === 'done') return 0;
  return timer.status === 'paused' ? timer.remaining : Math.max(0, timer.endsAt - now);
}

export function tick(timer: Timer, now: number): Timer {
  return timer.status === 'running' && timer.endsAt <= now ? { status: 'done' } : timer;
}

export function togglePause(timer: Timer, now: number): Timer {
  if (timer.status === 'paused') 
    return { status: 'running', endsAt: now + timer.remaining, total: timer.total };
  if (timer.status === 'running') 
    return { status: 'paused', remaining: remaining(timer, now), total: timer.total };
  return timer;
}

/** How much is left, from 1 down to 0. */
export const fractionLeft = (timer: Timer, now: number) =>
  timer.status === 'done' ? 0 : Math.min(1, remaining(timer, now) / timer.total);

export function formatRemaining(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
