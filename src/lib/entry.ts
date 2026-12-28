import type { Entry, Prompt } from '../types';

function newId(): string {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function newEntry(prompt: Prompt | null = null, now = Date.now()): Entry {
  return {
    id: newId(),
    title: null,
    content: '',
    ...promptFields(prompt),
    createdAt: now,
    updatedAt: now,
  };
}

export function promptFields(prompt: Prompt | null) {
  return {
    promptId: prompt?.id ?? null,
    promptText: prompt?.text ?? null,
    promptCategoryId: prompt?.categoryId ?? null,
  };
}

export function isBlank(entry: Entry): boolean {
  return !entry.content.trim() && !entry.title?.trim();
}

/** Splits text into a title and what follows it, so a list never shows the same words twice. */
function splitTitle(content: string): { title: string; rest: string } {
  const text = content.trim();
  const line = text.split('\n')[0].trim();
  if (line.length <= 60) return { title: line, rest: text.slice(line.length).trim() };
  // A short opening sentence makes a better title than a cut one.
  const sentence = /^.{8,59}?[.!?]["”’)]?(?=\s)/.exec(line)?.[0];
  if (sentence) return { title: sentence, rest: text.slice(sentence.length).trim() };
  const cut = line.slice(0, 60);
  const space = cut.lastIndexOf(' ');
  const title = space > 30 ? cut.slice(0, space) : cut;
  return { title: `${title}…`, rest: text.slice(title.length).trim() };
}

/** The user's title, or the start of the first line. Never written back to the entry. */
export function displayTitle(entry: Entry): string {
  return entry.title?.trim() || splitTitle(entry.content).title || 'Untitled';
}

/** How the entry begins, for the link back to it. */
export const opening = (entry: Entry) =>
  (entry.title?.trim() || entry.content.trim()).slice(0, 160);

/** Text to show under the title, starting where a title made from the text stops. */
export function preview(entry: Entry): string {
  const text = entry.title?.trim() ? entry.content.trim() : splitTitle(entry.content).rest;
  return text.slice(0, 200);
}

export function matches(entry: Entry, query: string): boolean {
  const q = query.trim().toLocaleLowerCase();
  return !q || [entry.title, entry.promptText, entry.content].join('\n').toLocaleLowerCase().includes(q);
}
