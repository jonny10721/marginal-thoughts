import { withDb, type SettingsRecord } from './database';

const DEFAULTS: SettingsRecord = {
  recentPromptIds: [],
  lastBackupAt: null,
  backupNoteSnoozedUntil: 0,
};

export const getSetting = <K extends keyof SettingsRecord>(key: K) =>
  withDb(async (db) => ((await db.get('settings', key)) ?? DEFAULTS[key]) as SettingsRecord[K]);

export const setSetting = <K extends keyof SettingsRecord>(key: K, value: SettingsRecord[K]) =>
  withDb(async (db) => {
    await db.put('settings', value, key);
  });
