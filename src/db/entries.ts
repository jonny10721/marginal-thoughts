import { isBlank } from '../lib/entry';
import type { Entry } from '../types';
import { withDb } from './database';

export const getEntry = (id: string) => withDb((db) => db.get('entries', id));

export const putEntry = (entry: Entry) =>
  withDb(async (db) => {
    await db.put('entries', entry);
  });

export const deleteEntry = (id: string) => withDb((db) => db.delete('entries', id));

/** Newest first. An entry whose text was cleared is left out. */
export const listEntries = () =>
  withDb(async (db) =>
    (await db.getAllFromIndex('entries', 'createdAt')).reverse().filter((e) => !isBlank(e)),
  );

export const latestEntrySince = (since: number) =>
  withDb(async (db) => {
    let cursor = await db
      .transaction('entries')
      .store.index('updatedAt')
      .openCursor(IDBKeyRange.lowerBound(since), 'prev');
    while (cursor && isBlank(cursor.value)) cursor = await cursor.continue();
    return cursor?.value ?? null;
  });

/** All or nothing: one transaction, and it never replaces an existing entry. */
export const addEntries = (entries: Entry[]) =>
  withDb(async (db) => {
    const tx = db.transaction('entries', 'readwrite');
    const added = entries.map((entry) => tx.store.add(entry));
    await Promise.all([...added, tx.done]);
  });
