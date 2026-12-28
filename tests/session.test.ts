import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newEntry } from '../src/lib/entry';
import { EntrySession, type SessionStore } from '../src/lib/entrySession';
import type { Entry } from '../src/types';

function setup(stored = false) {
  const saved = new Map<string, Entry>();
  const store = {
    put: vi.fn(async (e: Entry) => void saved.set(e.id, e)),
    remove: vi.fn(async (id: string) => void saved.delete(id)),
    stash: vi.fn(),
    clearStash: vi.fn(),
  } satisfies SessionStore;
  const entry = { ...newEntry(), content: stored ? 'Before' : '' };
  if (stored) saved.set(entry.id, entry);
  return { saved, store, session: new EntrySession(entry, stored, store) };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('EntrySession', () => {
  it('stores nothing for a page left blank', async () => {
    const { session, store } = setup();
    session.update({ content: '  \n' });
    expect(await session.finish()).toBe(true);
    expect(store.put).not.toHaveBeenCalled();
  });

  it('saves from the first character, and during unbroken typing', async () => {
    const { session, saved } = setup();
    let text = '';
    for (let i = 0; i < 10; i++) {
      session.update({ content: (text += 'a') });
      await vi.advanceTimersByTimeAsync(100);
    }
    expect(saved.get(session.entry.id)!.content.length).toBeGreaterThanOrEqual(5);
  });

  it('stays deleted when a save was still waiting', async () => {
    const { session, saved } = setup(true);
    session.update({ content: 'After' });
    void session.flush();
    session.update({ content: 'Later' });
    expect((await session.discard()).content).toBe('Later');
    session.secure();
    expect(await session.finish()).toBe(true);
    await vi.advanceTimersByTimeAsync(5000);
    expect(saved.size).toBe(0);
  });

  it('includes typing that happens while a save is under way', async () => {
    const { session, saved, store } = setup();
    let release!: () => void;
    store.put.mockImplementationOnce(async (e) => {
      await new Promise<void>((r) => (release = r));
      saved.set(e.id, e);
    });
    session.update({ content: 'one' });
    const flushed = session.flush();
    session.update({ content: 'one two' });
    release();
    expect(await flushed).toBe(true);
    expect(saved.get(session.entry.id)!.content).toBe('one two');
    expect(session.status).toBe('saved');
  });

  it('keeps the text and refuses to leave when saving fails, then recovers', async () => {
    const { session, saved, store } = setup();
    store.put.mockRejectedValueOnce(new Error('disk'));
    session.update({ content: 'precious' });
    expect(await session.finish()).toBe(false);
    expect(session.status).toBe('error');
    expect(session.entry.content).toBe('precious');
    expect(store.stash).toHaveBeenCalledWith(session.entry);
    expect(await session.flush()).toBe(true);
    expect(saved.get(session.entry.id)!.content).toBe('precious');
    expect(session.status).toBe('saved');
  });

  it('gives up on a save that never answers', async () => {
    const { session, store } = setup();
    store.put.mockImplementationOnce(() => new Promise(() => {}));
    session.update({ content: 'x' });
    const flushed = session.flush();
    await vi.advanceTimersByTimeAsync(5000);
    expect(await flushed).toBe(false);
  });

  it('removes an entry whose text was cleared, only on leaving', async () => {
    const { session, saved } = setup(true);
    session.update({ content: '' });
    await session.flush();
    expect(saved.size).toBe(1);
    await session.finish();
    expect(saved.size).toBe(0);
  });

  it('parks unsaved text at once when the app is hidden', () => {
    const { session, store } = setup();
    session.secure();
    expect(store.stash).not.toHaveBeenCalled();
    session.update({ content: 'mid-thought' });
    session.secure();
    expect(store.stash).toHaveBeenCalledWith(session.entry);
  });
});
