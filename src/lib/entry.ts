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

/** The user's title, or the start of the first line. Never written back to the entry. */
export function displayTitle(entry: Entry): string {
  const title = entry.title?.trim();
  if (title) return title;
  const line = entry.content.trim().split('\n')[0].trim();
  if (line.length <= 60) return line || 'Untitled';
  const cut = line.slice(0, 60);
  const space = cut.lastIndexOf(' ');
  return `${space > 30 ? cut.slice(0, space) : cut}…`;
}

/** Text to show under the title, without repeating a title made from the first line. */
export function preview(entry: Entry): string {
  const text = entry.content.trim();
  const firstLine = text.split('\n')[0].trim();
  const usesFirstLine = !entry.title?.trim() && firstLine.length <= 60;
  return (usesFirstLine ? text.slice(firstLine.length) : text).trim().slice(0, 200);
}

export function matches(entry: Entry, query: string): boolean {
  const q = query.trim().toLocaleLowerCase();
  return !q || `${entry.title ?? ''}\n${entry.content}`.toLocaleLowerCase().includes(q);
}
