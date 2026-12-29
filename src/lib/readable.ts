import type { Entry } from '../types';
import { fullDate, isoDay } from './dates';

/** One entry as plain text, for sending or pasting elsewhere. */
export const entryText = ({ title, content }: Entry) =>
  [title?.trim(), content.trim()].filter(Boolean).join('\n\n');

/** Everything in one file, oldest first, so it reads like a notebook. */
export function readableExport(entries: Entry[]): string {
  const pages = [...entries]
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((entry) =>
      [fullDate(entry.createdAt), entry.promptText && `Prompt: ${entry.promptText}`, entryText(entry)]
        .filter(Boolean)
        .join('\n\n'),
    );
  return `Marginal Thoughts\n\n\n${pages.join('\n\n\n* * *\n\n\n')}\n`;
}

export const readableFilename = (now = Date.now()) => `marginal-thoughts-${isoDay(now)}.txt`;
