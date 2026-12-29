import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useWritingTimer } from '../src/hooks/useWritingTimer';

it('keeps the screen on only while the timer runs', async () => {
  const release = vi.fn(async () => {});
  const request = vi.fn(async () => ({ release }));
  vi.stubGlobal('navigator', Object.assign(Object.create(navigator), { wakeLock: { request } }));
  const { result } = renderHook(() => useWritingTimer());
  expect(request).not.toHaveBeenCalled();
  await act(async () => result.current.start(1));
  expect(request).toHaveBeenCalledTimes(1);
  await act(async () => result.current.togglePause());
  expect(release).toHaveBeenCalledTimes(1);
  await act(async () => result.current.togglePause());
  expect(request).toHaveBeenCalledTimes(2);
  await act(async () => result.current.clear());
  expect(release).toHaveBeenCalledTimes(2);
  vi.unstubAllGlobals();
});
