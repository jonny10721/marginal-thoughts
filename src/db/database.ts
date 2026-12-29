import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Entry } from '../types';

export type SettingsRecord = {
  /** Every prompt shown since its category last started over, newest first. */
  recentPromptIds: string[];
  lastBackupAt: number | null;
  /** Home doesn't mention backups before this time. */
  backupNoteSnoozedUntil: number;
};

interface Schema extends DBSchema {
  entries: { key: string; value: Entry; indexes: { createdAt: number; updatedAt: number } };
  settings: { key: string; value: unknown };
}

export type Database = IDBPDatabase<Schema>;

export const DB_NAME = 'marginal-thoughts';
const DB_VERSION = 1;

let connection: Promise<Database> | null = null;

function open(): Promise<Database> {
  const opening = openDB<Schema>(DB_NAME, DB_VERSION, {
    // Add one `if (oldVersion < n)` step per schema change, and never edit or
    // drop an earlier step: it is what carries existing writing forward.
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        const entries = db.createObjectStore('entries', { keyPath: 'id' });
        entries.createIndex('createdAt', 'createdAt');
        entries.createIndex('updatedAt', 'updatedAt');
        db.createObjectStore('settings');
      }
    },
    // Let a newer version of the app in another tab upgrade the database.
    blocking(_current, _blocked, event) {
      (event.target as IDBDatabase).close();
      connection = null;
    },
    terminated() {
      connection = null;
    },
  });
  opening.catch(() => {
    if (connection === opening) connection = null;
  });
  return opening;
}

/**
 * Runs `work`, and once more on a fresh connection if it fails. iOS can drop
 * the database connection while a web app is in the background.
 */
export async function withDb<T>(work: (db: Database) => Promise<T>): Promise<T> {
  try {
    return await work(await (connection ??= open()));
  } catch {
    const stale = connection;
    connection = null;
    stale?.then((db) => db.close()).catch(() => {});
    return work(await (connection ??= open()));
  }
}
