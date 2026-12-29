import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '../src/data/promptCategories';
import { PROMPTS } from '../src/data/prompts';
import { displayTitle, matches, newEntry, preview } from '../src/lib/entry';
import { drawPrompt } from '../src/lib/promptSelection';
import { entriesToBackUp, REMIND_AT } from '../src/lib/backupReminder';
import { readableExport } from '../src/lib/readable';
import { pickOld } from '../src/screens/EntriesScreen';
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

  it('starts the preview where a long first line was cut', () => {
    const long = 'The kettle takes four minutes and I have never once just stood there with it';
    const entry = { ...newEntry(), content: long };
    expect(`${displayTitle(entry).slice(0, -1)} ${preview(entry)}`).toBe(long);
  });

  it('prefers a short opening sentence to a cut line', () => {
    const entry = {
      ...newEntry(),
      content: 'I would defend that soup in court. It isn’t an argument, it’s a loyalty.',
    };
    expect(displayTitle(entry)).toBe('I would defend that soup in court.');
    expect(preview(entry)).toBe('It isn’t an argument, it’s a loyalty.');
  });

  it('finds an entry by its prompt', () => {
    const entry = { ...newEntry({ id: 'x', categoryId: 'y', text: 'Is luck real?' }), content: 'No' };
    expect(matches(entry, 'luck')).toBe(true);
    expect(matches(entry, 'soup')).toBe(false);
  });
});

describe('prompts', () => {
  it('has prompts in every category, with no repeats or strays', () => {
    for (const c of CATEGORIES)
      expect(PROMPTS.filter((p) => p.categoryId === c.id).length).toBeGreaterThan(1);
    const known = new Set(CATEGORIES.map((c) => c.id));
    expect(PROMPTS.filter((p) => !known.has(p.categoryId))).toEqual([]);
    expect(new Set(PROMPTS.map((p) => p.text)).size).toBe(PROMPTS.length);
  });

  it('still offers a prompt when the category no longer exists', () => {
    expect(PROMPTS).toContain(drawPrompt('society', []).prompt);
  });

  it('shows a whole category before repeating, and only then starts it over', () => {
    const size = PROMPTS.filter((p) => p.categoryId === 'faith').length;
    let shown = ['gratitude-1'];
    const seen: string[] = [];
    for (let i = 0; i < size + 1; i++) {
      const drawn = drawPrompt('faith', shown);
      expect(drawn.prompt.categoryId).toBe('faith');
      seen.push(drawn.prompt.id);
      shown = drawn.shownIds;
    }
    expect(new Set(seen.slice(0, size)).size).toBe(size);
    expect(seen[size]).not.toBe(seen[size - 1]);
    expect(shown).toEqual([seen[size], 'gratitude-1']);
  });
});

describe('backup reminder', () => {
  const entries = Array.from({ length: REMIND_AT }, (_, i) => newEntry(null, 100 + i));

  it('waits for several entries, and counts only what the last backup missed', () => {
    expect(entriesToBackUp(entries.slice(1), null, 0, 1000)).toBe(0);
    expect(entriesToBackUp(entries, null, 0, 1000)).toBe(REMIND_AT);
    expect(entriesToBackUp(entries, 100, 0, 1000)).toBe(0);
  });

  it('stays quiet while snoozed', () => {
    expect(entriesToBackUp(entries, null, 1001, 1000)).toBe(0);
    expect(entriesToBackUp(entries, null, 1000, 1000)).toBe(REMIND_AT);
  });
});

it('exports oldest first, with titles and prompts', () => {
  const text = readableExport([
    { ...newEntry(null, Date.UTC(2026, 5, 2, 12)), title: 'Second', content: 'Two' },
    {
      ...newEntry({ id: 'x', categoryId: 'y', text: 'Is luck real?' }, Date.UTC(2025, 5, 2, 12)),
      content: 'One',
    },
  ]);
  expect(text).toMatch(/2025[^]*Prompt: Is luck real\?\n\nOne[^]*2026[^]*Second\n\nTwo\n$/);
});

it('opens an old entry at random, not the same one twice', () => {
  const now = Date.UTC(2026, 5, 20, 12);
  const [today, a, b] = [0, 5, 9].map((d) => newEntry(null, now - d * 86_400_000));
  for (let i = 0; i < 20; i++) expect(pickOld([today, a, b], a.id, now)).toBe(b);
  expect(pickOld([today, a], a.id, now)).toBe(today);
});
