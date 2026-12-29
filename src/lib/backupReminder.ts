import type { Entry } from '../types';

/** Few enough to matter, and enough that the note isn't there after every entry. */
export const REMIND_AT = 5;
export const SNOOZE_FOR = 7 * 24 * 60 * 60 * 1000;

/** How many entries to mention on Home, or 0 to say nothing. */
export function entriesToBackUp(
  entries: Entry[],
  lastBackupAt: number | null,
  snoozedUntil: number,
  now = Date.now(),
): number {
  if (now < snoozedUntil) return 0;
  const count = entries.filter((e) => e.updatedAt > (lastBackupAt ?? 0)).length;
  return count >= REMIND_AT ? count : 0;
}
