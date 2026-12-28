import type { Entry } from '../types';
import { isBlank } from './entry';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export type SessionStore = {
  put(entry: Entry): Promise<void>;
  remove(id: string): Promise<void>;
  /** Synchronous last-resort copy. */
  stash(entry: Entry): void;
  clearStash(id: string): void;
};

const SAVE_EVERY = 500;
const GIVE_UP_AFTER = 4000;

function withTimeout<T>(work: Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Saving took too long')), GIVE_UP_AFTER);
    work.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

/** Owns the text being written, and gets it to the database. Knows nothing of React. */
export class EntrySession {
  onChange: () => void = () => {};
  onFirstSave: () => void = () => {};
  status: SaveStatus = 'idle';
  private version = 0;
  private savedVersion = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private saving: Promise<boolean> | null = null;
  private discarded = false;

  constructor(
    public entry: Entry,
    /** False for a new page, which isn't stored until something is written on it. */
    private stored: boolean,
    private store: SessionStore,
  ) {}

  get isStored() {
    return this.stored;
  }

  get dirty() {
    return !this.discarded && this.version !== this.savedVersion && (this.stored || !isBlank(this.entry));
  }

  update(patch: Partial<Entry>) {
    this.entry = { ...this.entry, ...patch, updatedAt: Date.now() };
    this.version++;
    // Not reset by further typing, so a long unbroken burst still gets saved.
    this.timer ??= setTimeout(() => void this.flush(), SAVE_EVERY);
    this.onChange();
  }

  /** Saves everything typed so far. Resolves false if that failed. */
  flush(): Promise<boolean> {
    clearTimeout(this.timer);
    this.timer = undefined;
    return (this.saving ??= this.save().finally(() => (this.saving = null)));
  }

  /** For when the app is being hidden and may not get to finish a normal save. */
  secure() {
    if (this.dirty) {
      this.store.stash(this.entry);
      void this.flush();
    }
  }

  /** Deletes the entry. Returns it so it can be put back. Throws if it's still stored. */
  async discard(): Promise<Entry> {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.discarded = true;
    try {
      // A save already under way would bring the entry back.
      await this.saving;
      await this.store.remove(this.entry.id);
    } catch (error) {
      this.discarded = false;
      throw error;
    }
    this.stored = false;
    this.store.clearStash(this.entry.id);
    return this.entry;
  }

  /** Saves before leaving, and tidies away a page left blank. */
  async finish(): Promise<boolean> {
    if (!(await this.flush())) return false;
    if (this.stored && isBlank(this.entry)) {
      try {
        await this.store.remove(this.entry.id);
        this.stored = false;
      } catch {
        // It is already saved as blank, and blank entries aren't listed.
      }
    }
    return true;
  }

  private async save(): Promise<boolean> {
    while (this.dirty) {
      const version = this.version;
      const first = !this.stored;
      this.setStatus('saving');
      try {
        await withTimeout(this.store.put(this.entry));
      } catch {
        this.store.stash(this.entry);
        this.setStatus('error');
        return false;
      }
      this.stored = true;
      this.savedVersion = version;
      if (first) this.onFirstSave();
    }
    if (this.status === 'saving' || this.status === 'error') {
      this.store.clearStash(this.entry.id);
      this.setStatus('saved');
    }
    return true;
  }

  private setStatus(status: SaveStatus) {
    if (status === this.status) return;
    this.status = status;
    this.onChange();
  }
}
