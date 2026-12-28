import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../src/data/promptCategories';
import { PROMPTS } from '../src/data/prompts';
import { displayTitle, newEntry, preview } from '../src/lib/entry';
import { pickPrompt, RECENT_LIMIT, rememberPrompt } from '../src/lib/promptSelection';
import { isDark } from '../src/lib/theme';
import { formatRemaining, remaining, startTimer, tick, togglePause } from '../src/lib/timer';

describe('timer', () => {
  it('is right after a long gap with no ticks', () => {
    const timer = startTimer(5, 0);
    expect(remaining(tick(timer, 120_000), 120_000)).toBe(180_000);
    expect(tick(timer, 3_600_000)).toEqual({ status: 'done' });
  });

  it('does not lose time while paused', () => {
    const paused = togglePause(startTimer(1, 0), 20_000);
    expect(remaining(tick(paused, 999_999), 999_999)).toBe(40_000);
    expect(remaining(togglePause(paused, 500_000), 510_000)).toBe(30_000);
  });

  it('formats a countdown', () => {
    expect(formatRemaining(60_000)).toBe('1:00');
    expect(formatRemaining(9_400)).toBe('0:10');
  });
});

describe('theme', () => {
  it('is dark in the evening, at night, or when the device is dark', () => {
    expect(isDark('auto', false, 20)).toBe(true);
    expect(isDark('auto', false, 6)).toBe(true);
    expect(isDark('auto', false, 7)).toBe(false);
    expect(isDark('auto', false, 19)).toBe(false);
    expect(isDark('auto', true, 12)).toBe(true);
  });

  it('obeys an explicit choice', () => {
    expect(isDark('light', true, 23)).toBe(false);
    expect(isDark('dark', false, 12)).toBe(true);
  });
});

describe('titles', () => {
  it('uses the first line when there is no title, and does not repeat it', () => {
    const entry = { ...newEntry(), content: '\nRain on the bus.\nEveryone looked up.' };
    expect(displayTitle(entry)).toBe('Rain on the bus.');
    expect(preview(entry)).toBe('Everyone looked up.');
    expect(displayTitle({ ...entry, title: 'Bus' })).toBe('Bus');
  });

  it('cuts long first lines between words', () => {
    const title = displayTitle({ ...newEntry(), content: 'wandering '.repeat(20) });
    expect(title).toMatch(/wandering…$/);
    expect(title.length).toBeLessThanOrEqual(61);
  });
});

describe('prompts', () => {
  it('has more in every category than it remembers, with no repeats or strays', () => {
    for (const c of CATEGORIES)
      expect(PROMPTS.filter((p) => p.categoryId === c.id).length).toBeGreaterThan(RECENT_LIMIT);
    const known = new Set(CATEGORIES.map((c) => c.id));
    expect(PROMPTS.filter((p) => !known.has(p.categoryId))).toEqual([]);
    expect(new Set(PROMPTS.map((p) => p.text)).size).toBe(PROMPTS.length);
  });

  it('still offers a prompt when the category no longer exists', () => {
    expect(PROMPTS).toContain(pickPrompt('society', []));
  });

  it('never repeats back to back, and stays in the category', () => {
    let recent: string[] = [];
    let last = '';
    for (let i = 0; i < 50; i++) {
      const prompt = pickPrompt('faith', recent);
      expect(prompt.categoryId).toBe('faith');
      expect(prompt.id).not.toBe(last);
      last = prompt.id;
      recent = rememberPrompt(recent, last);
    }
  });
});
