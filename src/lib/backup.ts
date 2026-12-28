import type { Entry, ThemeChoice } from '../types';
import { isoDay } from './dates';
import { isThemeChoice } from './theme';

const FORMAT = 'marginal-thoughts-backup';
const VERSION = 1;

export type Backup = {
  format: typeof FORMAT;
  version: number;
  exportedAt: number;
  entries: Entry[];
  settings: { theme: ThemeChoice; recentPromptIds: string[] };
};

export class BackupError extends Error {}

export function createBackup(
  entries: Entry[],
  settings: Backup['settings'],
  now = Date.now(),
): Backup {
  return { format: FORMAT, version: VERSION, exportedAt: now, entries, settings };
}

export const backupFilename = (now = Date.now()) => `marginal-thoughts-backup-${isoDay(now)}.json`;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isText = (v: unknown): v is string => typeof v === 'string';
const isTextOrNull = (v: unknown): v is string | null => v === null || isText(v);
const isTime = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 8.64e15;

export function parseEntry(v: unknown): Entry | null {
  if (!isObject(v)) return null;
  const { id, title, content, promptId, promptText, promptCategoryId, createdAt, updatedAt } = v;
  if (!isText(id) || !id || !isText(content) || !isTextOrNull(title)) return null;
  if (!isTextOrNull(promptId) || !isTextOrNull(promptText) || !isTextOrNull(promptCategoryId))
    return null;
  if (!isTime(createdAt) || !isTime(updatedAt)) return null;
  return { id, title, content, promptId, promptText, promptCategoryId, createdAt, updatedAt };
}

/** Checks the whole file before anything is changed. Throws BackupError with a message to show. */
export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BackupError("That file isn't a Marginal Thoughts backup, or it's damaged.");
  }
  if (!isObject(data) || data.format !== FORMAT || typeof data.version !== 'number')
    throw new BackupError("That file isn't a Marginal Thoughts backup.");
  if (data.version > VERSION)
    throw new BackupError(
      'That backup was made by a newer version of the app. Refresh the app and try again.',
    );
  if (!Array.isArray(data.entries) || !isTime(data.exportedAt))
    throw new BackupError('That backup is incomplete, so nothing was restored.');

  const entries = data.entries.map(parseEntry);
  const ids = new Set(entries.map((e) => e?.id));
  if (entries.some((e) => e === null) || ids.size !== entries.length)
    throw new BackupError('Some entries in that backup are damaged, so nothing was restored.');

  const settings = isObject(data.settings) ? data.settings : {};
  return createBackup(
    entries as Entry[],
    {
      theme: isThemeChoice(settings.theme) ? settings.theme : 'auto',
      recentPromptIds: Array.isArray(settings.recentPromptIds)
        ? settings.recentPromptIds.filter(isText)
        : [],
    },
    data.exportedAt,
  );
}

export type MergePlan = {
  add: Entry[];
  added: number;
  /** Newer in the backup than here: the backup's version is added beside the current one. */
  copies: number;
  unchanged: number;
  /** Edited here since the backup: the current version stays. */
  keptNewer: number;
};

const sameWriting = (a: Entry, b: Entry) =>
  a.title === b.title && a.content === b.content && a.promptText === b.promptText;

/** Only ever adds. Restoring the same file twice changes nothing the second time. */
export function planMerge(current: Entry[], incoming: Entry[]): MergePlan {
  const here = new Map(current.map((e) => [e.id, e]));
  const plan: MergePlan = { add: [], added: 0, copies: 0, unchanged: 0, keptNewer: 0 };
  for (const entry of incoming) {
    const existing = here.get(entry.id);
    if (!existing) {
      plan.add.push(entry);
      plan.added++;
    } else if (sameWriting(existing, entry)) {
      plan.unchanged++;
    } else if (existing.updatedAt >= entry.updatedAt) {
      plan.keptNewer++;
    } else {
      const copyId = `${entry.id}-${entry.updatedAt}`;
      if (here.has(copyId)) {
        plan.unchanged++;
      } else {
        plan.add.push({ ...entry, id: copyId });
        plan.copies++;
      }
    }
  }
  return plan;
}

/** 'shared' and 'downloaded' both mean the file was handed over; 'cancelled' means it wasn't. */
export async function deliverBackup(file: File): Promise<'shared' | 'downloaded' | 'cancelled'> {
  // The share sheet is the dependable way to reach Files from an iPhone web app.
  // On a computer an ordinary download is what people expect.
  const touch = window.matchMedia?.('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
      throw error;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'downloaded';
}
