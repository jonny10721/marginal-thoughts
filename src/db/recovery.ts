import { isBlank } from '../lib/entry';
import { parseEntry } from '../lib/backup';
import type { Entry } from '../types';
import { getEntry, putEntry } from './entries';

/**
 * iOS may freeze the app before an IndexedDB write finishes. localStorage
 * writes finish at once, so unsaved text is parked here when the app is hidden
 * or a save fails, and picked up at the next launch.
 */
const KEY = 'mt-recovery';

export function stashDraft(entry: Entry) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entry));
  } catch {
    // Nothing further to fall back on. The text is still on screen.
  }
}

export function clearStash(id: string) {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw && JSON.parse(raw).id === id) localStorage.removeItem(KEY);
  } catch {
    // Harmless: recovery ignores a copy that isn't newer than the saved entry.
  }
}

export async function recoverDraft(): Promise<void> {
  let draft: Entry | null = null;
  try {
    const raw = localStorage.getItem(KEY);
    draft = raw ? parseEntry(JSON.parse(raw)) : null;
  } catch {
    return;
  }
  if (!draft) return;
  const saved = await getEntry(draft.id);
  if (!isBlank(draft) && (!saved || saved.updatedAt < draft.updatedAt)) await putEntry(draft);
  clearStash(draft.id);
}
