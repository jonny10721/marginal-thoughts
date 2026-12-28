import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { withDb } from '../src/db/database';
import { addEntries, getEntry, latestEntrySince, listEntries, putEntry } from '../src/db/entries';
import { recoverDraft, stashDraft } from '../src/db/recovery';
import { getSetting, setSetting } from '../src/db/settings';
import { BackupError, createBackup, parseBackup, planMerge } from '../src/lib/backup';
import { newEntry } from '../src/lib/entry';
import type { Entry } from '../src/types';

const make = (id: string, at: number, content = id): Entry => ({
  ...newEntry(null, at),
  id,
  content,
});
const settings = { theme: 'auto' as const, recentPromptIds: [] };

beforeEach(() => localStorage.clear());
afterEach(() =>
  withDb(async (db) => {
    await db.clear('entries');
    await db.clear('settings');
  }),
);

describe('database', () => {
  it('lists newest first and leaves out blanks', async () => {
    for (const e of [make('a', 1), make('c', 3), make('b', 2), make('d', 4, ' ')])
      await putEntry(e);
    expect((await listEntries()).map((e) => e.id)).toEqual(['c', 'b', 'a']);
    expect((await latestEntrySince(2))?.id).toBe('c');
    expect(await latestEntrySince(5)).toBeNull();
  });

  it('reconnects after the connection is lost', async () => {
    await putEntry(make('a', 1));
    await withDb(async (db) => db.close());
    expect((await getEntry('a'))?.content).toBe('a');
  });

  it('adds all entries or none', async () => {
    await putEntry(make('a', 1, 'original'));
    await expect(addEntries([make('b', 2), make('a', 3, 'clash')])).rejects.toThrow();
    expect((await listEntries()).map((e) => e.content)).toEqual(['original']);
  });

  it('keeps settings', async () => {
    expect(await getSetting('lastBackupAt')).toBeNull();
    await setSetting('lastBackupAt', 5);
    expect(await getSetting('lastBackupAt')).toBe(5);
  });
});

describe('recovery', () => {
  it('restores newer unsaved text once, and ignores an older copy', async () => {
    await putEntry(make('a', 1, 'old'));
    stashDraft(make('a', 2, 'new'));
    await recoverDraft();
    expect((await getEntry('a'))?.content).toBe('new');
    expect(localStorage.length).toBe(0);
    stashDraft(make('a', 1, 'stale'));
    await recoverDraft();
    expect((await getEntry('a'))?.content).toBe('new');
  });
});

describe('backup', () => {
  it('survives a round trip', () => {
    const backup = createBackup([make('a', 1, 'Line\n“quoted” 🌧')], settings, 9);
    expect(parseBackup(JSON.stringify(backup))).toEqual(backup);
  });

  it.each([
    ['not JSON', '{'],
    ['another file', '{"entries":[]}'],
    ['a newer version', JSON.stringify({ ...createBackup([], settings), version: 2 })],
    ['a damaged entry', JSON.stringify(createBackup([{ id: 'x' } as Entry], settings))],
    ['repeated ids', JSON.stringify(createBackup([make('a', 1), make('a', 2)], settings))],
  ])('refuses %s', (_name, text) => {
    expect(() => parseBackup(text)).toThrow(BackupError);
  });

  it('merges without replacing anything, and is repeatable', () => {
    const current = [make('same', 1), make('edited-here', 5, 'mine'), make('older', 1, 'v1')];
    const incoming = [
      make('same', 1),
      make('edited-here', 2, 'theirs'),
      make('older', 3, 'v2'),
      make('new', 4),
    ];
    const plan = planMerge(current, incoming);
    expect(plan).toMatchObject({ added: 1, copies: 1, unchanged: 1, keptNewer: 1 });
    expect(plan.add.map((e) => e.id)).toEqual(['older-3', 'new']);
    expect(planMerge([...current, ...plan.add], incoming).add).toEqual([]);
  });
});
