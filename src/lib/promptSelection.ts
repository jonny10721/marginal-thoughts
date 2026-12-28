import { PROMPTS } from '../data/prompts';
import type { Prompt } from '../types';

export const RECENT_LIMIT = 12;

/** Random, but skips recently shown prompts while the category has others. */
export function pickPrompt(
  categoryId: string | null,
  recentIds: string[],
  prompts: Prompt[] = PROMPTS,
  random: () => number = Math.random,
): Prompt {
  const pool = categoryId ? prompts.filter((p) => p.categoryId === categoryId) : prompts;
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
