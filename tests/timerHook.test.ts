import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useWritingTimer } from '../src/hooks/useWritingTimer';
import { remaining } from '../src/lib/timer';

afterEach(() => vi.restoreAllMocks());

it('starts at exactly the chosen time, even if the clock moves while starting', () => {
  let clock = 1_000_000;
  vi.spyOn(Date, 'now').mockImplementation(() => clock++);
  const { result } = renderHook(() => useWritingTimer());
  act(() => result.current.start(3));
  expect(remaining(result.current.timer!, result.current.now)).toBe(180_000);
});
