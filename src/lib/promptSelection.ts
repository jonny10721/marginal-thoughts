import { PROMPTS } from '../data/prompts';
import type { Prompt } from '../types';

/** Below the smallest category's size, so a category always has something fresh. */
export const RECENT_LIMIT = 40;

/** Random, but skips recently shown prompts while the category has others. */
export function pickPrompt(
  categoryId: string | null,
  recentIds: string[],
  prompts: Prompt[] = PROMPTS,
  random: () => number = Math.random,
): Prompt {
  const inCategory = prompts.filter((p) => p.categoryId === categoryId);
  // An old entry can name a category that has since been removed.
  const pool = inCategory.length ? inCategory : prompts;
  const fresh = pool.filter((p) => !recentIds.includes(p.id));
  // With everything seen recently, only rule out the last one shown.
  const last = recentIds[0];
  const others = pool.filter((p) => p.id !== last);
  const from = fresh.length ? fresh : others.length ? others : pool;
  return from[Math.floor(random() * from.length)];
}

export function rememberPrompt(recentIds: string[], id: string): string[] {
  return [id, ...recentIds.filter((r) => r !== id)].slice(0, RECENT_LIMIT);
}
