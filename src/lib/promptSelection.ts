import { PROMPTS } from '../data/prompts';
import type { Prompt } from '../types';

/**
 * Picks a random prompt that hasn't been shown yet, and returns the updated
 * list of shown ids, newest first. Once a whole category has been shown, only
 * that category starts over.
 */
export function drawPrompt(
  categoryId: string | null,
  shownIds: string[],
  prompts: Prompt[] = PROMPTS,
  random: () => number = Math.random,
): { prompt: Prompt; shownIds: string[] } {
  const inCategory = prompts.filter((p) => p.categoryId === categoryId);
  // An old entry can name a category that has since been removed.
  const pool = inCategory.length ? inCategory : prompts;
  const shown = new Set(shownIds);
  let from = pool.filter((p) => !shown.has(p.id));
  let kept = shownIds;
  if (!from.length) {
    const ids = new Set(pool.map((p) => p.id));
    const last = shownIds.find((id) => ids.has(id));
    kept = shownIds.filter((id) => !ids.has(id));
    from = pool.length > 1 ? pool.filter((p) => p.id !== last) : pool;
  }
  const prompt = from[Math.floor(random() * from.length)];
  return { prompt, shownIds: [prompt.id, ...kept] };
}
