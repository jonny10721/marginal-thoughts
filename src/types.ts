/** All timestamps are Unix milliseconds. */
export type Entry = {
  id: string;
  title: string | null;
  content: string;
  promptId: string | null;
  /** Snapshot, so an old entry keeps its prompt if the library changes. */
  promptText: string | null;
  promptCategoryId: string | null;
  createdAt: number;
  updatedAt: number;
};

export type PromptCategory = { id: string; name: string; description: string };
export type Prompt = { id: string; categoryId: string; text: string };

export type ThemeChoice = 'auto' | 'light' | 'dark';
